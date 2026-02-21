import subprocess
import shutil
import os
from datetime import datetime

GIT_REPO_URL = os.getenv("GIT_REPO_URL", "")
BACKEND_SRC = "/tmp/ota_update/backend"
APP_DIR = "/app"


def pull_latest() -> dict:
    """
    Clone latest code from GIT_REPO_URL, copy backend files to /app,
    then hot-reload uvicorn via supervisorctl.
    """
    if not GIT_REPO_URL:
        return {
            "success": False,
            "message": "GIT_REPO_URL is not set. Add it to your .env or docker-compose environment.",
            "log": []
        }

    log = []
    clone_dir = "/tmp/ota_update"

    try:
        # Clean previous clone
        if os.path.exists(clone_dir):
            shutil.rmtree(clone_dir)

        # Clone (shallow, latest only)
        log.append(f"Cloning from {GIT_REPO_URL} ...")
        result = subprocess.run(
            ["git", "clone", "--depth=1", GIT_REPO_URL, clone_dir],
            capture_output=True, text=True, timeout=60
        )
        log.append(result.stdout.strip())
        if result.stderr.strip():
            log.append(result.stderr.strip())

        if result.returncode != 0:
            return {"success": False, "message": "Git clone failed.", "log": log}

        # Check backend dir exists in the cloned repo
        backend_dir = os.path.join(clone_dir, "resume-builder", "backend")
        if not os.path.isdir(backend_dir):
            # Try alternate structure (repo root IS resume-builder)
            backend_dir = os.path.join(clone_dir, "backend")

        if not os.path.isdir(backend_dir):
            return {"success": False, "message": "Could not find backend/ in cloned repo.", "log": log}

        # Copy updated backend files to /app (skip data/ and generated/)
        log.append("Copying updated backend files ...")
        for item in os.listdir(backend_dir):
            if item in ("data", "generated", "__pycache__", ".env"):
                continue
            src = os.path.join(backend_dir, item)
            dst = os.path.join(APP_DIR, item)
            if os.path.isdir(src):
                if os.path.exists(dst):
                    shutil.rmtree(dst)
                shutil.copytree(src, dst)
            else:
                shutil.copy2(src, dst)
        log.append("Files updated.")

        # Restart uvicorn via supervisorctl
        log.append("Restarting uvicorn ...")
        restart = subprocess.run(
            ["supervisorctl", "restart", "uvicorn"],
            capture_output=True, text=True, timeout=15
        )
        log.append(restart.stdout.strip() or "uvicorn restarted.")

        # Clean up
        shutil.rmtree(clone_dir, ignore_errors=True)

        return {
            "success": True,
            "message": "Update applied. Backend reloaded automatically.",
            "log": log
        }

    except subprocess.TimeoutExpired:
        return {"success": False, "message": "Operation timed out.", "log": log}
    except Exception as e:
        return {"success": False, "message": str(e), "log": log}


def get_current_version() -> dict:
    """
    Return version info from a VERSION file if present,
    otherwise return a fallback.
    """
    version_file = os.path.join(APP_DIR, "VERSION")
    try:
        if os.path.exists(version_file):
            with open(version_file) as f:
                content = f.read().strip()
            return {"version": content, "checked_at": datetime.utcnow().isoformat()}
    except Exception:
        pass

    # Try git if somehow available
    try:
        result = subprocess.run(
            ["git", "log", "-1", "--format=%H|%s|%ci"],
            capture_output=True, text=True, cwd=APP_DIR, timeout=5
        )
        if result.returncode == 0:
            parts = result.stdout.strip().split("|", 2)
            return {
                "commit": parts[0][:12] if parts else "unknown",
                "message": parts[1] if len(parts) > 1 else "",
                "date": parts[2] if len(parts) > 2 else "",
                "checked_at": datetime.utcnow().isoformat()
            }
    except Exception:
        pass

    return {
        "commit": "baked-image",
        "message": "Version info not available. Set GIT_REPO_URL for OTA updates.",
        "date": "",
        "checked_at": datetime.utcnow().isoformat()
    }
