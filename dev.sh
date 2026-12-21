#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
python="$root/.venv/Scripts/python.exe"
if [[ ! -x "$python" ]]; then python="$root/.venv/bin/python"; fi
if [[ ! -x "$python" || ! -d frontend/node_modules ]]; then
  echo "Install backend/requirements.txt in .venv and run npm ci in frontend first." >&2
  exit 1
fi
export API_PORT="${API_PORT:-8000}"
"$python" -c 'import os,socket; s=socket.socket(); s.bind(("127.0.0.1",int(os.environ["API_PORT"]))); s.close()'
cd backend
"$python" -m alembic upgrade head
"$python" -m app.seed
"$python" -m uvicorn app.main:app --host 127.0.0.1 --port "$API_PORT" &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
cd "$root/frontend"
for i in {1..60}; do
  kill -0 "$api" || exit 1
  if curl --max-time 2 --noproxy "*" -fsS "http://127.0.0.1:$API_PORT/health" -o /dev/null 2>/dev/null; then
    node node_modules/vite/bin/vite.js --host 127.0.0.1 --port "${WEB_PORT:-5173}" --strictPort
    exit
  fi
  sleep 1
done
echo "API startup timed out" >&2
exit 1
