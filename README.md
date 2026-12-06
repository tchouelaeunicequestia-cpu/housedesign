# HOUSEDESIGN

Website and project portfolio for HOUSEDESIGN: an engineer's public profile, portfolio, appointment booking and a marketplace for house designs, land, materials and tools.

- `backend/` - NestJS API (TypeORM, PostgreSQL, JWT login for the engineer/admin)
- `frontend/` - Next.js website
- `database/` - SQL to create the database and tables, plus `migrations/`
- `deploy/` - scripts that update the VPS automatically from GitHub
- `docs/DEPLOY.md` - how to install and operate it on a server

## Run it on your computer

You need Node.js 22 and PostgreSQL.

```bash
# 1. Database (asks you to choose a password for the app user)
sudo -u postgres psql -f database/create-database.sql
psql -h 127.0.0.1 -U housedesign_app -d housedesign -v ON_ERROR_STOP=1 -f database/schema.sql

# 2. Backend (http://localhost:3000, API docs at /api/docs)
cd backend
cp .env.example .env        # then edit it: DATABASE_URL, JWT_SECRET (see below)
npm ci
ADMIN_DEFAULT_EMAIL=you@example.com ADMIN_DEFAULT_PASSWORD='a-long-password' npm run seed
npm run start:dev

# 3. Frontend (http://localhost:3001)
cd ../frontend
echo 'NEXT_PUBLIC_API_URL=http://localhost:3000' > .env.local
npm ci
npm run dev
```

`JWT_SECRET` must be a random string of at least 32 characters: `openssl rand -hex 32`. The backend refuses to start without it.

## Settings (backend/.env)

`backend/.env.example` lists every setting with comments. The important ones:

| Setting | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `JWT_SECRET` | Signs admin logins - keep it secret |
| `CORS_ORIGINS` | Website addresses allowed to call the API |
| `ALLOW_REGISTRATION` | Keep `false`; admin accounts are created with the seed script or in the database |
| `SMTP_*`, `ENGINEER_NOTIFY_EMAIL` | Email for appointments |
| `ANTHROPIC_API_KEY` | Optional. Switches on the AI agent, which publishes content **without approval** |

Never commit `.env` files. The frontend needs `NEXT_PUBLIC_API_URL` **when it is built**.

## Changing the database

`database/schema.sql` creates a new database. For an existing one, add an idempotent file to `database/migrations/` (name it `002-...sql`, `003-...sql`, and so on). The deploy script applies new files automatically, once each, and records them in a `schema_migrations` table. Migrations should only add things, so the previous version keeps working if a deploy has to be rolled back.

## Deploying

See [docs/DEPLOY.md](docs/DEPLOY.md). Short version: after the one-time setup, merging into `main` updates the server within about 5 minutes, and a version that does not start is rolled back automatically.

## Security notes

- Anyone who can push to `main` can run code on the server. Turn on two-factor authentication for every GitHub account with access and protect the `main` branch (require a pull request).
- The repository is public: never put keys, passwords, client data or private files in it.
- Without HTTPS, passwords travel unencrypted. Use a domain and HTTPS before real use.
