FROM python:3.11-slim
WORKDIR /api
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
COPY migrations migrations
COPY alembic.ini .
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser:appuser /api
USER appuser
CMD ["sh","-c","python -m alembic upgrade head && python -m app.seed && exec uvicorn app.main:app --host 0.0.0.0"]
