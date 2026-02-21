import io
from pdfminer.high_level import extract_text as extract_pdf_text
from docx import Document

def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    """Extract text from PDF or DOCX file."""
    if filename.lower().endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif filename.lower().endswith(".docx"):
        return extract_text_from_docx(file_bytes)
    else:
        # For plain text files or unknown formats, try decoding
        try:
            return file_bytes.decode("utf-8")
        except:
            raise ValueError(f"Unsupported file format for {filename}")

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF using pdfminer.six."""
    fp = io.BytesIO(file_bytes)
    text = extract_pdf_text(fp)
    return text

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX using python-docx."""
    fp = io.BytesIO(file_bytes)
    doc = Document(fp)
    full_text = []
    for para in doc.paragraphs:
        full_text.append(para.text)
    return "\n".join(full_text)
