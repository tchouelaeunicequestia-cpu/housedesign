#!/usr/bin/env bash
# HOUSEDESIGN auto-deploy. Installed by deploy/setup.sh and run by a systemd timer.
#
# Takes the newest commit of the branch from GitHub, builds it in a fresh folder,
# applies new database migrations, switches the "current" link and restarts the
# services. If the new version does not answer afterwards, the previous one is
# put back. A commit that failed is not retried until a newer one arrives
# (or until you run:  sudo housedesign-deploy --force).
set -Eeuo pipefail

CONF="${CONF:-/etc/housedesign-deploy.conf}"
if [ -f "$CONF" ]; then . "$CONF"; fi

ROOT="${ROOT:-/srv/housedesign}"
REPO_URL="${REPO_URL:?REPO_URL is not set}"
BRANCH="${BRANCH:-main}"
DEPLOY_USER="${DEPLOY_USER:-}"          # user that clones and builds (not root)
NPM="${NPM:-npm}"                       # e.g. "npx -y npm@10.9.2" to match your laptop
SERVICES="${SERVICES:-housedesign-backend housedesign-frontend}"
BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:3000/api/asset}"
FRONTEND_URL="${FRONTEND_URL:-http://127.0.0.1:3001/}"
KEEP="${KEEP:-3}"                       # releases to keep on disk
HEALTH_TRIES="${HEALTH_TRIES:-30}"
HEALTH_SLEEP="${HEALTH_SLEEP:-2}"
FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

log() { echo "[deploy $(date -u +%FT%TZ)] $*"; }

mkdir -p "$ROOT/releases" "$ROOT/shared"
exec 9>"$ROOT/.deploy.lock"
if ! flock -n 9; then log "Another deploy is running, skipping."; exit 0; fi

as_user() {
  if [ "$(id -u)" = 0 ] && [ -n "$DEPLOY_USER" ]; then
    runuser -u "$DEPLOY_USER" -- env HOME="$(getent passwd "$DEPLOY_USER" | cut -d: -f6)" "$@"
  else
    "$@"
  fi
}

sha=""
rel=""
fail() {
  log "FAILED: $1"
  if [ -n "$sha" ]; then echo "$sha" > "$ROOT/shared/failed-sha"; fi
  if [ -n "$rel" ]; then rm -rf "$rel"; fi
  exit 1
}

healthy() {
  local i
  for i in $(seq 1 "$HEALTH_TRIES"); do
    if curl -fsS -m 5 -o /dev/null "$BACKEND_URL" && curl -fsS -m 5 -o /dev/null "$FRONTEND_URL"; then
      return 0
    fi
    sleep "$HEALTH_SLEEP"
  done
  return 1
}

# Applies database/migrations/*.sql that were not applied before, in name order.
# Migrations must be safe to run twice (IF NOT EXISTS ...) and only add things.
migrate() {
  local dir="$1/database/migrations" url f name seen
  [ -d "$dir" ] || return 0
  url="$(grep -m1 '^DATABASE_URL=' "$ROOT/shared/backend.env" | cut -d= -f2-)"
  [ -n "$url" ] || { log "DATABASE_URL not found in shared/backend.env"; return 1; }
  # Connection settings go in environment variables, so the password is not in a command line
  eval "$(DB_URL="$url" node -e '
    const u = new URL(process.env.DB_URL);
    const q = (s) => "\x27" + String(s).replace(/\x27/g, "\x27\\\x27\x27") + "\x27";
    const ssl = u.searchParams.get("sslmode");
    console.log("export PGHOST=" + q(u.hostname) + " PGPORT=" + q(u.port || 5432) +
      " PGUSER=" + q(decodeURIComponent(u.username)) + " PGPASSWORD=" + q(decodeURIComponent(u.password)) +
      " PGDATABASE=" + q(u.pathname.slice(1)) + (ssl ? " PGSSLMODE=" + q(ssl) : ""));
  ')"
  # psql runs as the deploy user, never as root, because SQL files can run shell commands
  as_user psql -X -v ON_ERROR_STOP=1 -q <<< "CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
  for f in "$dir"/*.sql; do
    [ -e "$f" ] || continue
    name="$(basename "$f")"
    seen="$(as_user psql -X -tA -v n="$name" <<< "SELECT 1 FROM schema_migrations WHERE filename = :'n'")"
    [ "$seen" = "1" ] && continue
    log "Applying migration $name"
    as_user psql -X -v ON_ERROR_STOP=1 -q -f "$f"
    as_user psql -X -v ON_ERROR_STOP=1 -q -v n="$name" <<< "INSERT INTO schema_migrations (filename) VALUES (:'n')"
  done
}

remote="$(as_user git ls-remote "$REPO_URL" "refs/heads/$BRANCH" | cut -f1)"
[ -n "$remote" ] || { log "Cannot reach GitHub."; exit 1; }

deployed="$(cat "$ROOT/shared/deployed-sha" 2>/dev/null || true)"
failed="$(cat "$ROOT/shared/failed-sha" 2>/dev/null || true)"
if [ "$FORCE" = 0 ]; then
  [ "$remote" = "$deployed" ] && exit 0
  if [ "$remote" = "$failed" ]; then log "Commit ${remote:0:7} failed before, waiting for a newer one."; exit 0; fi
fi

rel="$ROOT/releases/$(date -u +%Y%m%d-%H%M%S)-${remote:0:7}"
log "Deploying ${remote:0:7} ..."
as_user git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$rel" || fail "git clone"
sha="$(as_user git -C "$rel" rev-parse HEAD)" || fail "git rev-parse"

# Files that must survive between versions live in shared/
as_user ln -s "$ROOT/shared/backend.env" "$rel/backend/.env"
as_user rm -rf "$rel/backend/uploads"
as_user ln -s "$ROOT/shared/uploads" "$rel/backend/uploads"
as_user ln -s "$ROOT/shared/frontend.env.production.local" "$rel/frontend/.env.production.local"

( cd "$rel/backend" && as_user $NPM ci --no-audit --no-fund && as_user $NPM run build ) || fail "backend build"
( cd "$rel/frontend" && as_user $NPM ci --no-audit --no-fund && as_user $NPM run build ) || fail "frontend build"
migrate "$rel" || fail "database migration"

prev="$(readlink -f "$ROOT/current" 2>/dev/null || true)"
ln -sfn "$rel" "$ROOT/current.new"
mv -Tf "$ROOT/current.new" "$ROOT/current"
systemctl restart $SERVICES || true

if healthy; then
  echo "$sha" > "$ROOT/shared/deployed-sha"
  rm -f "$ROOT/shared/failed-sha"
  log "Deployed ${sha:0:7}."
else
  echo "$sha" > "$ROOT/shared/failed-sha"
  if [ -n "$prev" ] && [ -d "$prev" ]; then
    ln -sfn "$prev" "$ROOT/current.new"
    mv -Tf "$ROOT/current.new" "$ROOT/current"
    systemctl restart $SERVICES || true
    log "FAILED: ${sha:0:7} did not answer. Went back to $(basename "$prev")."
  else
    log "FAILED: ${sha:0:7} did not answer and there is no earlier version."
  fi
  exit 1
fi

# Remove old releases, always keeping the current and the previous one
current_dir="$(readlink -f "$ROOT/current")"
ls -1d "$ROOT"/releases/* | sort -r | tail -n +$((KEEP + 1)) | while read -r d; do
  if [ "$d" != "$current_dir" ] && [ "$d" != "$prev" ]; then rm -rf "$d"; fi
done
exit 0
