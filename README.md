# ResumeAI — ATS-Friendly Resume Builder

A fully self-hosted, AI-powered resume builder that generates ATS-safe PDFs using LaTeX. Runs as a single Docker container — no external services except OpenAI.

---

## Features

| Feature | Details |
|---|---|
| **AI Bullet Optimization** | Rewrites bullets via OpenAI (strong verbs, measurable impact, ≤22 words) |
| **ATS-Safe PDF** | LaTeX-rendered, no tables/columns/icons |
| **Encrypted API Key** | Fernet symmetric encryption, stored locally — never hardcoded |
| **Unlimited Bullets** | No artificial bullet-per-job limit — all bullets rewritten |
| **OTA Updates** | Pull latest code from git without rebuilding the image |
| **Single Docker Image** | Frontend (React + Nginx) + Backend (FastAPI + LaTeX) in one container |
| **Optimized Builds** | Multi-stage Dockerfile — only changed layers rebuild |
| **Dark Modern UI** | Glassmorphism design, Inter font, gradient accents |

---

## Quick Start

### Prerequisites
- Docker Desktop running
- OpenAI API key (get one at [platform.openai.com/api-keys](https://platform.openai.com/api-keys))

### 1. Generate Fernet encryption key
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

### 2. Create `.env` file
```bash
# resume-builder/.env
FERNET_SECRET=your_generated_fernet_key_here
DATABASE_URL=sqlite:///./data/resume.db
```

### 3. Build and run
```bash
docker-compose up --build
```

### 4. Access the app
| Service | URL |
|---|---|
| Frontend (Resume Editor) | http://localhost:3000 |
| Backend API docs | http://localhost:8000/docs |

---

## Usage

1. Go to **Settings** → enter your OpenAI API key → **Save Key**
2. Go to **Editor** → fill in your details
3. Click **Save Draft**
4. Click **✦ AI Optimize** to rewrite all bullets with AI
5. Click **↓ Generate PDF** to download your resume

---

## OTA Updates (for deployed containers)

Update the running app without a full rebuild:

1. **From the Settings page** → click **"Check & Pull Update"**
2. This runs `git pull` inside the container
3. **Restart the container** to apply backend changes:

```powershell
docker-compose restart
```

> For frontend changes, a full rebuild is required: `docker-compose up --build`

---

## Architecture

```
resume-builder/
├── Dockerfile            # Multi-stage: Node build → Python + Nginx + LaTeX
├── docker-compose.yml    # Single service: 'app'
├── nginx-single.conf     # Nginx config (serves React on :80)
├── supervisord.conf      # Process manager (nginx + uvicorn)
├── .env                  # FERNET_SECRET (do not commit)
│
├── backend/
│   ├── main.py           # FastAPI endpoints
│   ├── models.py         # Pydantic + SQLAlchemy models
│   ├── database.py       # SQLite connection
│   ├── services/
│   │   ├── openai_service.py   # AI bullet rewriting
│   │   ├── pdf_service.py      # LaTeX → PDF
│   │   ├── security.py         # Fernet encryption
│   │   └── ota_service.py      # Git pull / version info
│   ├── templates/
│   │   └── resume.tex    # Jinja2 LaTeX template
│   └── generated/        # Output PDFs (volume-mounted)
│
└── frontend/
    └── src/
        ├── App.jsx
        ├── components/
        │   ├── ResumeForm.jsx  # Dynamic resume editor
        │   └── Settings.jsx    # API key + OTA panel
        └── api.js
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/resume` | Save resume |
| `GET` | `/resume/{id}` | Get resume by ID |
| `POST` | `/resume/{id}/optimize` | AI-optimize all bullets |
| `POST` | `/resume/{id}/compile` | Generate PDF |
| `GET` | `/download/{filename}` | Download PDF |
| `POST` | `/settings/api-key` | Save/update OpenAI key |
| `GET` | `/settings/api-key` | Check if key is set |
| `DELETE` | `/settings/api-key` | Remove key |
| `GET` | `/system/version` | Current git commit info |
| `POST` | `/system/update` | Pull latest code (OTA) |

---

## Docker Build Optimization

The Dockerfile uses 4 stages for maximum cache efficiency:

```
Stage 1: frontend-build   → Node.js, npm install, vite build
Stage 2: system-base      → apt-get (LaTeX + Nginx + git) — rarely changes
Stage 3: python-deps      → pip install — only changes when requirements.txt changes  
Stage 4: final            → your source code — fastest to rebuild
```

Only the changed stages are rerun on subsequent `docker-compose up --build`.

---

## Security Notes

- OpenAI API key is **Fernet-encrypted** before storing in SQLite
- Key **never appears** in API responses
- Set `FERNET_SECRET` in `.env` — never commit this file
- CORS is open (`*`) for self-hosted use; restrict for network deployments

---

## Tech Stack

**Backend:** Python 3.11, FastAPI, SQLAlchemy, SQLite, Jinja2, pdflatex, OpenAI SDK, cryptography  
**Frontend:** React 18, Vite, Tailwind CSS, Axios  
**Infrastructure:** Docker, Nginx, Supervisor, LaTeX (texlive)
