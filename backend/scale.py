"""PostgreSQL-only isolated benchmark. Always roll back the run schema."""
import os
from time import perf_counter
from uuid import uuid4
import sqlalchemy as sa
from app.current import metadata
from app.main import listing, detail
from sqlalchemy.orm import Session

engine = sa.create_engine(os.environ["BENCHMARK_DATABASE_URL"])
assert engine.dialect.name == "postgresql"
schema = "bench_" + uuid4().hex
with engine.connect() as conn:
    sql = conn.exec_driver_sql
    sql("CREATE SCHEMA " + schema)
    sql("SET LOCAL search_path TO " + schema)
    sql("SET LOCAL statement_timeout='300s'")
    metadata.create_all(conn, checkfirst=False)
    sql("INSERT INTO countries VALUES ('XX','Test')")
    sql("INSERT INTO regions VALUES ('R','XX','Test')")
    sql("INSERT INTO locations(id,region,metro,accuracy) VALUES ('L','R','Test','Metro')")
    sql("INSERT INTO sources(id,publisher,title,url,known_by,retrieved,kind) SELECT i::text,'Fixture','Test','https://example.invalid/'||i,current_date,current_date,'Fixture' FROM generate_series(1,2) i")
    data = {
        "projects": ("(id,name,location)", "'P'||i,'Fixture '||i,'L'", 50000),
        "companies": ("", "'C'||i,'Firm '||i", 100000),
        "claims": ("(id,project,summary,verification)", "'E'||i,'P'||(mod(i,50000)+1),'Test','Confirmed'", 1000000),
        "milestones": ("", "'M'||i,'E'||i,'Fixture'", 1000000),
        "status_history": ("", "'S'||i,'E'||i,'Unknown'", 50000),
        "claim_sources": ("(id,claim,source)", "'L'||i,'E'||(mod(i-1,1000000)+1),(1+(i-1)/1000000)::text", 2000000)
    }
    for table,(cols,values,n) in data.items():
        sql(f"INSERT INTO {table}{cols} SELECT {values} FROM generate_series(1,{n}) i")
        sql("ANALYZE " + table)
        print(table, sql("SELECT count(*) FROM " + table).scalar(), flush=True)
    with Session(bind=conn) as db:
        for name,call in [("cursor",lambda:listing(after="",limit=25,offset=0,db=db)),("list",lambda:listing(limit=25,offset=0,db=db)),
                          ("detail",lambda:detail("P5000",db=db))]:
            times=[]
            for _ in range(5):
                start=perf_counter()
                call()
                times.append(round((perf_counter()-start)*1000,1))
            print(name,times,flush=True)
    conn.rollback()
