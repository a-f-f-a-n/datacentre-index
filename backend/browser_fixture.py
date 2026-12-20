"""Create a disposable PostgreSQL test catalogue for Playwright, never a real catalogue."""
import os
import sqlalchemy as sa
from alembic.config import Config
from alembic import command

url = sa.engine.make_url(os.environ["BENCHMARK_DATABASE_URL"])
if (url.host != "127.0.0.1" or not url.database.startswith("browser_fixture_")
        or url.get_backend_name()!="postgresql"):
    raise ValueError("Requires a dedicated loopback browser_fixture_ database")
os.environ["DATABASE_URL"] = str(url)
from app.db import engine
if sa.inspect(engine).get_table_names():
    raise ValueError("Requires a fresh empty database")
command.upgrade(Config("alembic.ini"),"head")
with engine.begin() as connection:
    sql=connection.exec_driver_sql
    sql("INSERT INTO countries VALUES ('XX','Fixture')")
    sql("INSERT INTO regions SELECT i::text,'XX','Region '||i FROM generate_series(0,9) i")
    sql("""INSERT INTO locations(id,region,metro,accuracy,longitude,latitude)
        SELECT i::text,mod(i,10)::text,'Market '||i,'Synthetic',
        -126+mod(i,100)*0.60,43+(i/100)*0.31 FROM generate_series(0,4999) i""")
    sql("UPDATE locations SET point=ST_SetSRID(ST_MakePoint(longitude,latitude),4326)")
    sql("INSERT INTO sources(id,publisher,title,url,known_by,retrieved,kind) SELECT i::text,'Fixture','Test','https://example.invalid/'||i,'2020-01-01','2020-01-01','Fixture' FROM generate_series(1,2) i")
    sql("INSERT INTO company_roles VALUES ('Contractor','Contractor')")
    tables=[
        ("projects","(id,name,location)","'P'||i,'Fixture '||i,mod(i,5000)::text",50000),
        ("companies","","'C'||i,'Firm '||i",100000),
        ("claims","(id,project,summary,verification)","'E'||i,'P'||(mod(i-1,50000)+1),'Test','Confirmed'",1000000),
        ("project_companies","","'R'||i,'E'||i,'C'||i,'Contractor'",100000),
        ("milestones","","'M'||i,'E'||i,'Fixture'",1000000),
        ("status_history","","'S'||i,'E'||i,'Unknown'",50000),
        ("claim_sources","(id,claim,source)","'L'||i,'E'||(mod(i-1,1000000)+1),(1+(i-1)/1000000)::text",2000000)]
    for table,cols,fields,n in tables:
        sql(f"INSERT INTO {table}{cols} SELECT {fields} FROM generate_series(1,{n}) i")
        sql(f"ANALYZE {table}")
        print(table,n,flush=True)
