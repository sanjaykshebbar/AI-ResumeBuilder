#!/bin/bash
set -e

# Start nginx in background
nginx -g "daemon off;" &

# Start FastAPI backend
cd /app
exec uvicorn main:app --host 0.0.0.0 --port 8000
