import os
import sqlalchemy as sa
from sqlalchemy.orm import Session

engine = sa.create_engine(os.getenv("DATABASE_URL", "sqlite:///index.db"))

if engine.dialect.name == "sqlite":
    @sa.event.listens_for(engine, "connect")
    def foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")


def session():
    with Session(engine) as db:
        yield db
