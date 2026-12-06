# Deploying HOUSEDESIGN

This describes the server layout used for HOUSEDESIGN: Ubuntu, PostgreSQL, Nginx, and two systemd services (backend on port 3000, frontend on port 3001, both listening on 127.0.0.1 only; Nginx is the only public entry).

## 1. One-time server setup (done by hand)

1. Install: `sudo apt install postgresql nginx nodejs npm git`
2. Create the database and tables with `database/create-database.sql` and `database/schema.sql` (see the README).
3. Clone the repo to `/var/www/housedesign`, create `backend/.env` (see `backend/.env.example`; set `HOST=127.0.0.1`) and `frontend/.env.production.local` (`NEXT_PUBLIC_API_URL=...`).
4. Create the `housedesign` system user and the two systemd services, and put Nginx in front (proxy `/api/` and `/uploads/` to port 3000, everything else to port 3001).
5. Create the first admin: `ADMIN_DEFAULT_EMAIL=... ADMIN_DEFAULT_PASSWORD=... npm run seed` in `backend/`.

## 2. Turn on automatic deployment (once)

On the VPS, as a user with sudo:

```bash
cd /var/www/housedesign && git pull --ff-only
sudo NPM="npx -y npm@YOUR_LAPTOP_NPM_VERSION" bash deploy/setup.sh
```

Use your laptop's `npm -v` so that `npm ci` reads the lock files the same way. If plain `npm ci` works on your server, leave `NPM=...` out.

The setup moves the app to `/srv/housedesign` (`releases/`, `shared/` and a `current` link), keeps your `.env` files and uploads in `shared/`, switches the two services to `current/`, builds the first release and, if that works, starts a timer. The old `/var/www/housedesign` folder is not touched; delete it once everything works.

## 3. What happens on each check (every 5 minutes)

1. Ask GitHub for the newest commit of `main`. Nothing new: stop.
2. Clone it into a new folder under `releases/` and build backend and frontend there. The running site is not touched. A build error leaves the site as it is.
3. Apply new files from `database/migrations/` (each only once).
4. Switch `current` to the new folder and restart both services.
5. Check that the API and the website answer. If not, go back to the previous version.
6. Keep the last three releases on disk.

A commit that failed is not retried until a newer one arrives.

## 4. Everyday commands

```bash
journalctl -u housedesign-deploy -n 50 --no-pager   # what the last runs did
systemctl list-timers housedesign-deploy.timer       # when the next check is
sudo housedesign-deploy                              # check now
sudo housedesign-deploy --force                      # rebuild and deploy the newest commit, even if it failed before
systemctl is-active housedesign-backend housedesign-frontend
ls -l /srv/housedesign/current                       # which version is live
```

To go back by hand: point `current` at an older folder in `releases/` (`sudo ln -sfn /srv/housedesign/releases/OLD /srv/housedesign/current && sudo systemctl restart housedesign-backend housedesign-frontend`). Be aware that the next check deploys `main` again, so also fix or revert `main`.

## 5. Changing settings

Edit `/srv/housedesign/shared/backend.env` (keep it `root:housedesign`, mode 640) and restart the backend. `NEXT_PUBLIC_API_URL` lives in `shared/frontend.env.production.local` and needs a rebuild: `sudo housedesign-deploy --force`.

## 6. Limits to know about

- Whoever can push to `main` can run code on the server (builds run as the deploy user, migrations as the database user). Use two-factor authentication and require pull requests.
- The deploy script itself is installed in `/usr/local/sbin/housedesign-deploy`, outside the repository, so a commit cannot change what runs as root. After changing `deploy/deploy.sh` in the repo, install it again with `sudo bash deploy/setup.sh` or `sudo install -m 755 deploy/deploy.sh /usr/local/sbin/housedesign-deploy`.
- If the repository becomes private, the server needs credentials to clone it.
- A migration that removes or renames something breaks the previous version if a rollback happens. Prefer additive changes.
- Backups of the database and `shared/uploads/` are not part of this. Set them up separately.
