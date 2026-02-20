# Stage 1: Build React frontend
# This layer is cached unless package.json or src changes
FROM node:20-alpine AS frontend-build
WORKDIR /frontend

# ── Cache npm install separately from source copy ──────────────────────────
COPY frontend/package*.json ./
RUN npm install

# Copy source and build
COPY frontend/ ./
RUN npm run build

# Stage 2: System dependencies (LaTeX + Nginx + git)
# This layer changes rarely — good for caching
FROM python:3.11-slim AS system-base

RUN apt-get update && apt-get install -y --no-install-recommends \
    texlive-latex-base \
    texlive-fonts-recommended \
    texlive-fonts-extra \
    texlive-latex-extra \
    nginx \
    supervisor \
    git \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Stage 3: Python dependencies
# Cached unless requirements.txt changes
FROM system-base AS python-deps

WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Stage 4: Final image
FROM python-deps AS final

WORKDIR /app

# Copy Python packages from previous stage (already cached above)
# Copy backend source — this is the most frequently changing layer, keep it last
COPY backend/ .

# Remove default nginx content and deploy React build
RUN rm -rf /usr/share/nginx/html/*
COPY --from=frontend-build /frontend/dist /usr/share/nginx/html

# Nginx config
COPY nginx-single.conf /etc/nginx/sites-available/default
RUN ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default

# Supervisord config
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Data directories
RUN mkdir -p /app/data /app/generated

EXPOSE 80 8000

CMD ["supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
