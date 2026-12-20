FROM python:3.13-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY backend/pyproject.toml ./backend/pyproject.toml
COPY backend/app ./backend/app
COPY worker/app ./worker/app

RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -e ./backend

ENV PYTHONPATH=/app/backend:/app/worker

CMD ["python", "-m", "worker.app.main"]
