# Local Database Setup

Since Docker and Homebrew aren't installed, use **Postgres.app** (simplest):

## 1. Install Postgres.app

1. Go to [postgresapp.com](https://postgresapp.com/)
2. Download and open the app
3. Click **Initialize** to create a new server
4. Postgres runs on port 5432

## 2. Create the database

Open Terminal and run:

```bash
/Applications/Postgres.app/Contents/Versions/latest/bin/createdb agenticmarketing
```

Your connection string must include your Mac username (run `whoami` to get it):
`postgresql://YOUR_USERNAME@localhost:5432/agenticmarketing`

**Optional:** Add Postgres.app to your PATH (add to `~/.zshrc`):
```bash
export PATH="/Applications/Postgres.app/Contents/Versions/latest/bin:$PATH"
```

## 3. Run migrations and seed

```bash
pnpm db:setup
```

## 4. Start the app

```bash
pnpm dev
```

---

**Alternative:** Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) or [Homebrew](https://brew.sh/), then use `docker compose up -d` or `brew services start postgresql@16`.
