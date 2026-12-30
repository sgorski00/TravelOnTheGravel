#!/usr/bin/env bash
# Kopia bazy do ~/backups, starsze niż 7 dni są usuwane
set -euo pipefail

cd "$(dirname "$0")/.."
umask 077
mkdir -p ~/backups
file=~/backups/db-$(date +%F-%H%M).sql.gz

docker compose -f docker-compose.prod.yml exec -T db \
    sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$file.tmp"
mv "$file.tmp" "$file"
find ~/backups -name 'db-*.sql.gz' -mtime +7 -delete
