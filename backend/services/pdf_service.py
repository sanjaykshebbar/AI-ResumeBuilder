import os
import subprocess
from jinja2 import Environment, FileSystemLoader
from models import Resume

TEMPLATE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "templates")
GENERATED_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "generated")

env = Environment(
    loader=FileSystemLoader(TEMPLATE_DIR),
    block_start_string='{%',
    block_end_string='%}',
    variable_start_string='{{',
    variable_end_string='}}',
    comment_start_string='{#',
    comment_end_string='#}',
)

def generate_pdf(resume: Resume, filename: str = "resume.pdf") -> str:
    template = env.get_template("resume.tex")
    
    # Convert Pydantic model to dict
    resume_data = resume.model_dump()
    
    latex_content = template.render(**resume_data)
    
    tex_file_path = os.path.join(GENERATED_DIR, f"{filename}.tex")
    
    with open(tex_file_path, "w") as f:
        f.write(latex_content)
        
    # Compile PDF
    # Run twice for layout calculation if needed (usually once is fine for this simple template but twice is safer)
    try:
        subprocess.run(
            ["pdflatex", "-output-directory", GENERATED_DIR, "-interaction=nonstopmode", tex_file_path],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
    except subprocess.CalledProcessError as e:
        print(f"Error compiling PDF: {e.stdout.decode()} {e.stderr.decode()}")
        raise e
        
    return os.path.join(GENERATED_DIR, f"{filename}.pdf")
