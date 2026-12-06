#!/usr/bin/env bash
# One-time setup of automatic deployment on the VPS. Run from a checkout of the repo:
#   sudo bash /var/www/housedesign/deploy/setup.sh
# It moves the app to a releases layout under /srv/housedesign and starts a timer that
# checks GitHub every 5 minutes. The old folder is left untouched as a backup.
set -Eeuo pipefail

[ "$(id -u)" = 0 ] || { echo "Run this with sudo."; exit 1; }

OLD="${OLD:-/var/www/housedesign}"                 # current manual install
ROOT="${ROOT:-/srv/housedesign}"
REPO_URL="${REPO_URL:-https://github.com/tchouelaeunicequestia-cpu/housedesign.git}"
BRANCH="${BRANCH:-main}"
NPM="${NPM:-npm}"                                  # e.g. NPM="npx -y npm@10.9.2"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_USER="${DEPLOY_USER:-$(stat -c %U "$OLD")}"

for f in "$OLD/backend/.env" "$OLD/frontend/.env.production.local"; do
  [ -f "$f" ] || { echo "Missing $f - finish the manual setup first."; exit 1; }
done
id housedesign >/dev/null 2>&1 || { echo "User 'housedesign' not found - finish the manual setup first."; exit 1; }
[ "$DEPLOY_USER" != root ] || { echo "DEPLOY_USER must not be root (set DEPLOY_USER=...)."; exit 1; }

echo "Deploy user: $DEPLOY_USER"
mkdir -p "$ROOT/releases" "$ROOT/shared/uploads"

# Settings and uploads that must survive between versions
install -o root -g housedesign -m 640 "$OLD/backend/.env" "$ROOT/shared/backend.env"
install -o root -g root -m 644 "$OLD/frontend/.env.production.local" "$ROOT/shared/frontend.env.production.local"
if [ -d "$OLD/backend/uploads" ]; then cp -a "$OLD/backend/uploads/." "$ROOT/shared/uploads/"; fi
chown -R housedesign:housedesign "$ROOT/shared/uploads"
chown "$DEPLOY_USER": "$ROOT/releases"
chmod 755 "$ROOT"

# Deploy script lives outside the repo, so a new commit cannot change what runs as root
install -m 755 "$SRC/deploy.sh" /usr/local/sbin/housedesign-deploy
umask 077
cat > /etc/housedesign-deploy.conf <<CONF
ROOT=$ROOT
REPO_URL=$REPO_URL
BRANCH=$BRANCH
DEPLOY_USER=$DEPLOY_USER
NPM="$NPM"
CONF
umask 022

for unit in housedesign-backend housedesign-frontend; do
  [ -f "/etc/systemd/system/$unit.service" ] && cp -n "/etc/systemd/system/$unit.service" "/etc/systemd/system/$unit.service.bak"
done

cat > /etc/systemd/system/housedesign-backend.service <<UNIT
[Unit]
Description=HOUSEDESIGN backend
After=network.target postgresql.service

[Service]
User=housedesign
Group=housedesign
WorkingDirectory=$ROOT/current/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/systemd/system/housedesign-frontend.service <<UNIT
[Unit]
Description=HOUSEDESIGN frontend
After=network.target

[Service]
User=housedesign
Group=housedesign
WorkingDirectory=$ROOT/current/frontend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3001 -H 127.0.0.1
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/systemd/system/housedesign-deploy.service <<UNIT
[Unit]
Description=HOUSEDESIGN deploy from GitHub
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/housedesign-deploy
TimeoutStartSec=30min
Nice=10
UNIT

cat > /etc/systemd/system/housedesign-deploy.timer <<UNIT
[Unit]
Description=Check GitHub for a new HOUSEDESIGN version

[Timer]
OnBootSec=3min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable housedesign-backend housedesign-frontend >/dev/null

echo "Building the first release (this takes a few minutes)..."
if /usr/local/sbin/housedesign-deploy --force; then
  systemctl enable --now housedesign-deploy.timer
  echo
  echo "Done. GitHub is checked every 5 minutes. Follow it with:"
  echo "  journalctl -u housedesign-deploy -f"
else
  echo
  echo "The first deploy failed, so the timer was NOT enabled. Your old install in $OLD is unchanged."
  echo "To go back to it: copy the .bak unit files in /etc/systemd/system over the new ones,"
  echo "then: sudo systemctl daemon-reload && sudo systemctl restart housedesign-backend housedesign-frontend"
  exit 1
fi
