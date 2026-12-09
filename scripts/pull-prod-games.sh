#!/bin/sh
# Replaces the game tables of the dev database (docker-compose `db`) with the production ones: `pnpm db:pull-prod-games`.
# Read-only on production. Accounts, sessions, libraries, plays and popularity events are personal or usage data and
# are never copied. One transaction: if the dev schema differs (run `pnpm db:push` first), nothing changes.
# Needs docker and, unless PROD_DATABASE_URL is set, gcloud signed in with access to the DATABASE_URL secret.
set -eu
cd "$(dirname "$0")/.."

TABLES="games games_translations games_relations games_tags games_mechanics games_categories games_families tags mechanics categories families"

DEV_URL=$(grep '^DOCKER_DATABASE_URL=' .env | cut -d= -f2-)
[ -n "$DEV_URL" ] || { echo "Set DOCKER_DATABASE_URL in .env (see .env.example)" >&2; exit 1; }
PROD_URL=${PROD_DATABASE_URL:-$(gcloud secrets versions access latest --secret DATABASE_URL --project ultimate-boardgame-companion)}

db=$(docker compose ps -q db)
[ -n "$db" ] || { echo "Start the dev database first: pnpm db:up" >&2; exit 1; }
network=$(docker inspect "$db" -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')

dump_args=""
for t in $TABLES; do dump_args="$dump_args -t public.$t"; done
truncate=$(echo "$TABLES" | tr ' ' ',')

# pg_dump must not be older than the production server (PostgreSQL 18); the URLs go through the environment only
export PROD_URL DEV_URL
docker run --rm -i --network "$network" -e PROD_URL -e DEV_URL postgres:18-alpine sh -ec "
  { echo 'TRUNCATE $truncate;'; pg_dump \"\$PROD_URL\" --data-only --no-owner --no-privileges $dump_args; } |
    psql \"\$DEV_URL\" --quiet --single-transaction -v ON_ERROR_STOP=1 > /dev/null
  psql \"\$DEV_URL\" -Atc 'select count(*) from games' | xargs printf 'Dev database: %s games copied from production\n'
"
echo 'Restart the dev API (its game lists are cached).'
