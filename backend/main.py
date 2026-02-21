from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from database import get_db, engine, Base
from models import Settings, ResumeModel, Resume
from services import security, openai_service
from services.pdf_service import generate_pdf
from services.parser_service import extract_text_from_file
from services import ota_service
import json
import os
from fastapi import UploadFile, File

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Resume Builder API is running", "docs": "/docs"}

# Settings Endpoints
@app.post("/settings/api-key")
def save_api_key(api_key: str, db: Session = Depends(get_db)):
    # Validate key format (basic check)
    if not api_key.startswith("sk-"):
        raise HTTPException(status_code=400, detail="Invalid API key format")
    
    settings = db.query(Settings).first()
    encrypted_key = security.encrypt_key(api_key)
    
    if settings:
        settings.encrypted_api_key = encrypted_key
    else:
        new_settings = Settings(encrypted_api_key=encrypted_key)
        db.add(new_settings)
    
    db.commit()
    return {"message": "API key saved successfully"}

@app.get("/settings/api-key")
def check_api_key(db: Session = Depends(get_db)):
    settings = db.query(Settings).first()
    if settings and settings.encrypted_api_key:
        return {"configured": True}
    return {"configured": False}

@app.delete("/settings/api-key")
def remove_api_key(db: Session = Depends(get_db)):
    settings = db.query(Settings).first()
    if settings:
        db.delete(settings)
        db.commit()
    return {"message": "API key removed"}

# Resume Endpoints
@app.post("/resume", response_model=dict)
def create_resume(resume: Resume, db: Session = Depends(get_db)):
    # Store resume
    resume_json = resume.model_dump_json()
    new_resume = ResumeModel(json_content=resume_json)
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    return {"id": new_resume.id, "message": "Resume saved"}

@app.get("/resume/{id}", response_model=Resume)
def get_resume(id: int, db: Session = Depends(get_db)):
    resume_entry = db.query(ResumeModel).filter(ResumeModel.id == id).first()
    if not resume_entry:
        raise HTTPException(status_code=404, detail="Resume not found")
    return json.loads(resume_entry.json_content)

@app.post("/resume/{id}/optimize", response_model=Resume)
def optimize_resume_endpoint(id: int, db: Session = Depends(get_db)):
    # Get API Key
    settings = db.query(Settings).first()
    if not settings or not settings.encrypted_api_key:
        raise HTTPException(status_code=400, detail="OpenAI API key not configured")
    
    api_key = security.decrypt_key(settings.encrypted_api_key)
    
    # Get Resume
    resume_entry = db.query(ResumeModel).filter(ResumeModel.id == id).first()
    if not resume_entry:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    resume_data = json.loads(resume_entry.json_content)
    
    # Optimize
    optimized_data = openai_service.optimize_resume(resume_data, api_key)
    
    # Update DB
    resume_entry.json_content = json.dumps(optimized_data)
    db.commit()
    
    return optimized_data

@app.post("/resume/parse")
async def parse_resume_upload(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Get API Key
    settings = db.query(Settings).first()
    if not settings or not settings.encrypted_api_key:
        raise HTTPException(status_code=400, detail="OpenAI API key not configured")
    
    api_key = security.decrypt_key(settings.encrypted_api_key)
    
    # Read file
    try:
        content = await file.read()
        raw_text = extract_text_from_file(content, file.filename)
        
        # Parse with AI
        parsed_data = openai_service.parse_resume_text(raw_text, api_key)
        
        return parsed_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse resume: {str(e)}")

@app.post("/resume/{id}/compile")
def compile_resume(id: int, db: Session = Depends(get_db)):
    resume_entry = db.query(ResumeModel).filter(ResumeModel.id == id).first()
    if not resume_entry:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    resume_data = json.loads(resume_entry.json_content)
    resume = Resume(**resume_data) # Validate with Pydantic
    
    try:
        # Use a safe filename
        filename = f"resume_{id}"
        pdf_path = generate_pdf(resume, filename)
        return {"filename": f"{filename}.pdf", "url": f"/download/{filename}.pdf"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/download/{filename}")
def download_pdf(filename: str):
    file_path = os.path.join("generated", filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, media_type="application/pdf", filename=filename)


# ── System / OTA Endpoints ─────────────────────────────────────────────────

@app.get("/system/version")
def get_version():
    """Return current deployed git commit info."""
    return ota_service.get_current_version()

@app.post("/system/update")
def trigger_update():
    """
    Pull latest code from git.
    After this, restart the container (or use /system/reload) to apply changes.
    """
    result = ota_service.pull_latest()
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result)
    return result
