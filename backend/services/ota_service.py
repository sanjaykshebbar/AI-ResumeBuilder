import subprocess
import os
import sys
from datetime import datetime

# ── OTA: pull latest code & hot-reload uvicorn ─────────────────────────────

GIT_REPO = os.getenv("GIT_REPO_URL", "")  # Set this in .env or docker-compose

def pull_latest() -> dict:
    """
    Pull latest code from git origin.
    Returns status and log output.
    """
    log = []

    if not GIT_REPO:
        # Check if we're already in a git repo
        check = subprocess.run(["git", "remote", "get-url", "origin"], 
                               capture_output=True, text=True, cwd="/app")
        if check.returncode != 0:
            return {"success": False, "message": "No GIT_REPO_URL configured and no git remote found.", "log": []}

    try:
        result = subprocess.run(
            ["git", "pull", "--rebase", "origin", "main"],
            capture_output=True, text=True, cwd="/app", timeout=60
        )
        log.append(result.stdout.strip())
        if result.stderr.strip():
            log.append(result.stderr.strip())

        if result.returncode != 0:
            return {"success": False, "message": "Git pull failed.", "log": log}

        return {"success": True, "message": "Code updated. Restart container to apply.", "log": log}

    except subprocess.TimeoutExpired:
        return {"success": False, "message": "Git pull timed out.", "log": log}
    except Exception as e:
        return {"success": False, "message": str(e), "log": log}


def get_current_version() -> dict:
    """Return current git commit hash and timestamp."""
    try:
        commit = subprocess.run(
            ["git", "log", "-1", "--format=%H|%s|%ci"],
            capture_output=True, text=True, cwd="/app"
        )
        if commit.returncode == 0:
            parts = commit.stdout.strip().split("|", 2)
            return {
                "commit": parts[0][:12] if parts else "unknown",
                "message": parts[1] if len(parts) > 1 else "",
                "date": parts[2] if len(parts) > 2 else "",
                "checked_at": datetime.utcnow().isoformat()
            }
    except Exception:
        pass
    return {"commit": "unknown", "message": "", "date": "", "checked_at": datetime.utcnow().isoformat()}
