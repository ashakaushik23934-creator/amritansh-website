"""Entry point for production servers:  gunicorn wsgi:app   (or: waitress-serve wsgi:app)"""
from app import BASE, create_app, load_dotenv

load_dotenv(BASE / ".env")
app = create_app()
