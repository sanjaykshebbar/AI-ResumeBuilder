import os
import subprocess
import re
from jinja2 import Environment, FileSystemLoader
from models import Resume
from fastapi import HTTPException

TEMPLATE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "templates")
GENERATED_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated")

os.makedirs(GENERATED_DIR, exist_ok=True)

# LaTeX special characters that must be escaped
_LATEX_ESCAPE = [
    ('\\', r'\textbackslash{}'),
    ('&',  r'\&'),
    ('%',  r'\%'),
    ('$',  r'\$'),
    ('#',  r'\#'),
    ('_',  r'\_'),
    ('{',  r'\{'),
    ('}',  r'\}'),
    ('~',  r'\textasciitilde{}'),
    ('^',  r'\textasciicircum{}'),
]

def latex_escape(value: str) -> str:
    """Escape special LaTeX characters in a user-supplied string."""
    if not isinstance(value, str):
        return str(value)
    # Must replace backslash first to avoid double-escaping
    result = value.replace('\\', r'\textbackslash{}')
    for char, replacement in _LATEX_ESCAPE[1:]:
        result = result.replace(char, replacement)
    return result


env = Environment(
    loader=FileSystemLoader(TEMPLATE_DIR),
    block_start_string='{%',
    block_end_string='%}',
    variable_start_string='{{',
    variable_end_string='}}',
    comment_start_string='{#',
    comment_end_string='#}',
    autoescape=False,  # We do manual escaping via the 'e' filter
)
env.filters['e'] = latex_escape   # {{ value | e }}  →  latex_escape(value)


def generate_pdf(resume: Resume, filename: str = "resume") -> str:
    """Render LaTeX template and compile to PDF. Raises HTTPException on failure."""
    template = env.get_template("resume.tex")
    resume_data = resume.model_dump()
    latex_content = template.render(**resume_data)

    tex_path = os.path.join(GENERATED_DIR, f"{filename}.tex")
    pdf_path = os.path.join(GENERATED_DIR, f"{filename}.pdf")

    with open(tex_path, "w", encoding="utf-8") as f:
        f.write(latex_content)

    try:
        result = subprocess.run(
            [
                "pdflatex",
                "-output-directory", GENERATED_DIR,
                "-interaction=nonstopmode",
                "-halt-on-error",
                tex_path,
            ],
            capture_output=True,
            text=True,
            timeout=60,
        )

        if result.returncode != 0:
            # Extract the useful part of the LaTeX error log
            log = result.stdout or result.stderr or "Unknown pdflatex error"
            # Grab the last error line for a concise message
            error_lines = [l for l in log.splitlines() if l.startswith("!")]
            short_error = error_lines[-1] if error_lines else log[-500:]
            print(f"[pdf] pdflatex error:\n{log}")
            raise HTTPException(
                status_code=500,
                detail=f"PDF compilation failed: {short_error}"
            )

    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=500, detail="PDF compilation timed out.")

    if not os.path.exists(pdf_path):
        raise HTTPException(status_code=500, detail="PDF was not created.")

    return pdf_path
