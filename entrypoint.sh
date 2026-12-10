#!/usr/bin/env bash
set -e

HOST="${MARIADB_HOST:-mariadb}"
PORT="${MARIADB_PORT:-3306}"
FASTAPI_PORT="${FASTAPI_PORT:-8000}"

echo "Waiting for MariaDB at ${HOST}:${PORT}..."

until nc -z "$HOST" "$PORT"; do
    sleep 1
done

echo "MariaDB is available."
echo "Running database migrations..."

alembic upgrade head

echo "Starting FastAPI..."

exec uvicorn app.main:app --host 0.0.0.0 --port "$FASTAPI_PORT"
