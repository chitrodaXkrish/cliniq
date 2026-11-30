#!/usr/bin/env bash
# Creates the CLINIQ database roles/database and writes .env on first run.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  echo ".env already exists — leaving it alone"
  exit 0
fi

APP_PASS="$(openssl rand -hex 16)"
OWNER_PASS="$(openssl rand -hex 16)"

sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
do \$\$
begin
  if not exists (select 1 from pg_roles where rolname = 'cliniq_owner') then
    create role cliniq_owner login password '${OWNER_PASS}';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'cliniq_app') then
    create role cliniq_app login password '${APP_PASS}' nosuperuser nobypassrls;
  end if;
end
\$\$;
SQL

sudo -u postgres psql -tAc "select 1 from pg_database where datname='cliniq'" | grep -q 1 \
  || sudo -u postgres createdb -O cliniq_owner cliniq

# Required inside the migration: grant clauses run as cliniq_app's grantor (owner).
cat > .env <<ENV
DATABASE_URL=postgres://cliniq_app:${APP_PASS}@127.0.0.1:5432/cliniq
MIGRATE_DATABASE_URL=postgres://cliniq_owner:${OWNER_PASS}@127.0.0.1:5432/cliniq
SESSION_SECRET=$(openssl rand -hex 32)
ENV

echo "created .env and database"
