from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from database import Base
from pydantic import BaseModel
from typing import List, Optional

# SQLAlchemy Models
class Settings(Base):
    __tablename__ = "settings"
    id = Column(Integer, primary_key=True, index=True)
    encrypted_api_key = Column(String, nullable=True)

class ResumeModel(Base):
    __tablename__ = "resumes"
    id = Column(Integer, primary_key=True, index=True)
    json_content = Column(Text, nullable=False) # Stores the full JSON
    created_at = Column(DateTime(timezone=True), server_default=func.now())

# Pydantic Models
class Location(BaseModel):
    address: Optional[str] = None
    postalCode: Optional[str] = None
    city: Optional[str] = None
    countryCode: Optional[str] = None
    region: Optional[str] = None

class Profile(BaseModel):
    network: Optional[str] = None
    username: Optional[str] = None
    url: Optional[str] = None

class Basics(BaseModel):
    name: str
    label: Optional[str] = None
    image: Optional[str] = None
    email: str
    phone: Optional[str] = None
    url: Optional[str] = None
    summary: Optional[str] = None
    location: Optional[Location] = None
    profiles: List[Profile] = []

class Experience(BaseModel):
    name: str
    position: str
    url: Optional[str] = None
    startDate: Optional[str] = None
    endDate: Optional[str] = None
    summary: Optional[str] = None
    highlights: List[str] = []

class Project(BaseModel):
    name: str
    description: Optional[str] = None
    highlights: List[str] = []
    keywords: List[str] = []
    startDate: Optional[str] = None
    endDate: Optional[str] = None
    url: Optional[str] = None
    roles: List[str] = []
    entity: Optional[str] = None
    type: Optional[str] = None

class Education(BaseModel):
    institution: str
    url: Optional[str] = None
    area: str
    studyType: str
    startDate: Optional[str] = None
    endDate: Optional[str] = None
    score: Optional[str] = None
    courses: List[str] = []

class Resume(BaseModel):
    basics: Basics
    skills: List[str] = []
    experience: List[Experience] = []
    projects: List[Project] = []
    education: List[Education] = []
    certifications: List[str] = []
