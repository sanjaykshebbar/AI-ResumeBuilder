# ATS-Friendly Resume Builder

A self-hosted, AI-powered resume builder that generates ATS-friendly PDFs using LaTeX.

## Features

-   **Structured Input**: Clean interface to input resume data (Basics, Experience, Projects, Education, Skills).
-   **AI Optimization**: Uses OpenAI to rewrite bullet points for impact and ATS-friendliness.
-   **Page Compression**: Automatically limits bullets to fit 1-2 pages (max 4 bullets per job).
-   **ATS-Safe PDF**: Generates standard LaTeX resumes without tables or columns.
-   **Secure**: API Keys are encrypted using Fernet and stored locally.
-   **Dockerized**: Easy deployment with `docker-compose`.

## Prerequisites

-   Docker and Docker Compose
-   OpenAI API Key

## Setup & Running

1.  **Generate a Fernet Key**:
    You need a Fernet key for encryption. You can assume the one below for testing, or generate a new one using:
    ```bash
    python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    ```

2.  **Configure Environment**:
    The `docker-compose.yml` already has a default `FERNET_SECRET` variable. For production security, create a `.env` file in `backend/` or update the `docker-compose.yml`.

3.  **Run the Application**:
    ```bash
    cd resume-builder
    docker-compose up --build
    ```

4.  **Access the Application**:
    -   Frontend: [http://localhost:3000](http://localhost:3000)
    -   Backend API: [http://localhost:8000/docs](http://localhost:8000/docs)

## Usage

1.  Go to **Settings** and enter your OpenAI API Key.
2.  Go to **Editor** and fill in your details.
3.  Click **Save Draft**.
4.  Click **AI Optimize** to improve your content (requires API Key).
5.  Click **Generate PDF** to download the resume.

## Project Structure

-   `backend/`: FastAPI application, SQLite DB, LaTeX templates.
-   `frontend/`: React + Vite application.
-   `docker-compose.yml`: Orchestration.

## technologies

-   **Backend**: Python 3.11, FastAPI, SQLAlchemy, SQLite, Jinja2, pdflatex.
-   **Frontend**: React, Tailwind CSS, Axios.
-   **bEncryption**: Fernet (symmetric encryption).
