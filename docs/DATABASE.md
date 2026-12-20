# Database
See [baseline](../backend/app/schema_v1.py) for all 29 tables and constraints. Revision 0001 adds a WGS84 point, GiST index and project name GIN index on PostgreSQL only. Search currently uses substring matches. Reference points are null.

Back up from the repository root with Compose running. Restore to a fresh database for inspection.
```
docker compose exec db pg_dump -U postgres -Fc -f /tmp/index.dump datacentre
docker compose cp db:/tmp/index.dump ./index.dump
docker compose cp ./index.dump db:/tmp/restore.dump
docker compose exec db createdb -U postgres restored
docker compose exec db pg_restore -U postgres -d restored --exit-on-error /tmp/restore.dump
```
Protect dumps outside version control. Verify counts and migrations before switching databases.
