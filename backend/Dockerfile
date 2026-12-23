# Whole site in one image: the built React app, the API and the starter content.
# Build from the repository root:  docker build -f backend/Dockerfile .
FROM node:22-alpine AS web
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig*.json vite.config.ts ./
COPY public ./public
COPY content ./content
COPY src ./src
RUN npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 SERVE_STATIC_DIST=true
WORKDIR /app/backend
COPY backend/pyproject.toml ./
COPY backend/app ./app
RUN pip install --no-cache-dir -e ".[compute]"
COPY backend/alembic.ini backend/start.sh ./
COPY backend/alembic ./alembic
COPY backend/seed_data ./seed_data
COPY content /app/content
COPY --from=web /site/dist /app/dist
RUN useradd --system site && mkdir -p uploads && chown site uploads
USER site
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
  CMD python -c "import os,urllib.request as u; u.urlopen(f'http://127.0.0.1:{os.getenv(\"PORT\",\"4000\")}/api/health')"
CMD ["sh", "start.sh"]
