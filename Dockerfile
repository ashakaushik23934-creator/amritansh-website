# For Google Cloud Run (or any Docker host).
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 TRUST_PROXY=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn
COPY . .
# One worker on purpose: the spam limits are kept in memory. Threads handle many visitors.
CMD exec gunicorn --bind 0.0.0.0:${PORT:-8080} --workers 1 --threads 8 wsgi:app
