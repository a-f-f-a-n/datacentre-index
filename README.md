# Datacentre Index
Canadian development intelligence • Phase 1 research API

## Run locally with Python 3.11 on Windows
```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
Set-Location backend
..\.venv\Scripts\python -m alembic upgrade head
..\.venv\Scripts\python -m app.seed
..\.venv\Scripts\python -m pytest -q
..\.venv\Scripts\python -m uvicorn app.main:app
```
Default storage is backend/index.db (SQLite). For PostgreSQL with PostGIS, copy .env.example to .env at the root, replace the placeholder with a random hex password and run `docker compose up --build` from the root. Compose migrates and seeds on startup.

Open [API explorer](http://127.0.0.1:8000/docs), [Ontario projects](http://127.0.0.1:8000/projects?region=Ontario) or [TOR4 in 2022](http://127.0.0.1:8000/projects/TOR4?as_of=2022-12-31). Dates filter publications. Status is the last report in a limited historical sample.

See [progress](docs/PROGRESS.md), [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [sources](docs/DATA_SOURCES.md), [methodology](docs/DATA_METHODOLOGY.md) and [roadmap](docs/DEVELOPMENT.md).
