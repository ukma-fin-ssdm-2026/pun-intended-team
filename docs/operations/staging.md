# Staging

Staging runs the `staging` branch on one Linux server: the API at `https://api.nearbystaging.app` and the web app at `https://nearbystaging.app` ([ADR-005](../architecture/decisions/ADR-005.md)). After every green push to `staging`, CI publishes two images to GHCR, `ghcr.io/ukma-fin-ssdm-2026/nearby-api` and `ghcr.io/ukma-fin-ssdm-2026/nearby-web`, each tagged with the commit and with `staging`, and the **Deploy staging** job deploys them over SSH. The server builds nothing: it pulls the image and runs everything in Docker Compose ([`docker-compose.staging.yml`](../../docker-compose.staging.yml)). Besides Docker it only has the checkout, its `.env`, the keys and the backups.

| Service | Runs | Reachable from |
|---|---|---|
| `caddy` | Reverse proxy for both domains: TLS with a Let's Encrypt certificate for each that it renews itself, HTTP → HTTPS ([`deploy/Caddyfile`](../../deploy/Caddyfile)) | The internet, ports 80 and 443 |
| `api` | The API, `NODE_ENV=production`, as the `nearby_main` role | `caddy` only |
| `web` | The web app: the static export of `app/`, served by its own Caddy ([`app/Caddyfile`](../../app/Caddyfile)) | `caddy` only |
| `db` | PostgreSQL 18, data in the `nearby-staging-db` volume | The server itself (`127.0.0.1:5432`) |
| `migrate` | Before every API start, from the same image: `prisma migrate deploy` as the owner, then the passwords of `nearby_main`, `nearby_import` and `nearby_backup`; then exits | — |
| `backup` | Nightly `pg_dump` at 01:00 UTC, 7 daily and 4 weekly copies ([`deploy/backup-db.sh`](../../deploy/backup-db.sh)), as the read-only role `nearby_backup`; starts after `migrate` | — |
| `import` | The event import as the `nearby_import` role: runs every provider daily at 02:00 UTC through the `import.run` jobs; starts after `migrate` | — |

## Settings and Secrets

The server's `.env` is rendered on every deploy from [`deploy/staging.env`](../../deploy/staging.env): the template holds the staging values, and its `${…}` placeholders are filled from the GitHub environment **`staging`** (Settings → Environments). Change a value there, not on the server: the next deploy overwrites the file.

| In the `staging` environment | Kind | Value |
|---|---|---|
| `SSH_HOST`, `SSH_USER` | variable | The server's IP and the `deploy` user |
| `SSH_KNOWN_HOSTS` | variable | The server's host key: `ssh-keyscan <SSH_HOST>` |
| `SSH_KEY` | secret | The private half of the deploy key |
| `POSTGRES_PASSWORD`, `NEARBY_MAIN_PASSWORD`, `NEARBY_IMPORT_PASSWORD`, `NEARBY_BACKUP_PASSWORD` | secret | Each from `openssl rand -hex 24` |
| `GOOGLE_CLIENT_IDS` | variable | As in the local `.env` |
| `TURBOSMS_SENDER` | variable | `Nearby`, the sender name activated in TurboSMS |
| `TURBOSMS_TOKEN` | secret | The TurboSMS API token ([external services](external-services.md#phone-codes)) |
| `ARTWIZARD_API_KEY` | secret | Optional. The key for ArtWizard's events API, passed to the import container only ([ADR-006](../architecture/decisions/ADR-006.md)). Without it the deploy still succeeds; the import's ArtWizard run fails with "ARTWIZARD_API_KEY is not set" and Karabas is still imported |

The `staging` environment only releases its secrets to jobs running from the `staging` branch: under Deployment branches and tags it allows the branch `staging` alone, and administrators cannot bypass that. Create it this way before the first deploy; a job that names a missing environment creates it without any rules.

The repository variable `EXPO_PUBLIC_GOOGLE_CLIENT_ID` holds the id of the Google web client, which the publish job builds into the web app; without it the job fails. The key files are not in GitHub: they are created on the server.

The jobs run on GitHub-hosted runners (`ubuntu-latest`), like the rest of CI; the workflows mark this as temporary, in place of the course's self-hosted runners. On a self-hosted runner its administrators can see the secrets of the jobs, and the deploy needs outbound SSH (port 22) from it. The publish job removes its images from the runner after pushing them.

The image is private. The server keeps no registry credentials: every deploy job passes its own token, valid only while the job runs, and the script logs out of `ghcr.io` when it ends.

## First Setup

1. An x86 server (CI builds the image for `linux/amd64` only; on Hetzner a CX or CPX, not an ARM CAX) with Ubuntu, a fixed public IP and a firewall that opens only ports 22, 80 and 443.
2. At name.com, `A` records from `nearbystaging.app` and `api.nearbystaging.app` to the server's IP. Caddy can only get a certificate once a name resolves: `dig +short nearbystaging.app api.nearbystaging.app`.
3. On the server, Docker, a `deploy` user for CI and the checkout:
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo useradd --create-home --groups docker deploy
   sudo git clone https://github.com/ukma-fin-ssdm-2026/pun-intended-team.git /opt/nearby
   sudo mkdir -p /var/backups/nearby
   sudo chown -R deploy:deploy /opt/nearby /var/backups/nearby
   ```
   Membership of the `docker` group is as good as root, so the deploy key below is as powerful as the root password.
4. A deploy key on your machine: `ssh-keygen -t ed25519 -N '' -C nearby-staging-deploy -f deploy-key`. Append `deploy-key.pub` to `/home/deploy/.ssh/authorized_keys` on the server; put `deploy-key` in the `SSH_KEY` secret and in the team vault, then delete the local copy.
5. In the Google Cloud console, add `https://nearbystaging.app` to the authorized JavaScript origins of the web client.
6. Fill in the `staging` environment (table above) and the repository variable `EXPO_PUBLIC_GOOGLE_CLIENT_ID`, then deploy `main` as below.
7. Save `keys/contact-hmac.key` and `keys/data-encryption.key` from `/opt/nearby/keys/` (readable with `sudo`) in the team vault. The database backups cannot be read without them, and they cannot be created again.

### Making an Account Admin

Register through the app, then on the server:

```bash
cd /opt/nearby && docker compose -f docker-compose.staging.yml exec db psql -U nearby -d nearby
```

```sql
SELECT id, created_at FROM accounts ORDER BY created_at DESC LIMIT 5;
UPDATE accounts SET role = 'admin' WHERE id = '<account id>';
```

## Deploying and Rolling Back

A merge to `main` does not deploy. To deploy, move `staging` to the latest `main`:

```bash
git fetch origin && git push origin origin/main:staging
```

The push runs **Publish images**, then **Deploy staging**. [`deploy/deploy-staging.sh`](../../deploy/deploy-staging.sh) checks out that commit, so the compose file and scripts always match the images, pulls the images, backs up the database to `/var/backups/nearby/manual/` and restarts the services; `migrate` runs before the API starts. Only commits on `staging` are accepted. If the API is not healthy within 2 minutes (its `/health` answers `503` while the database does not answer), or the web app is not, the script goes back to the commit and image that ran before, and the job fails. Each deploy and rollback is a line in `/opt/nearby/deploy.log`.

To deploy an earlier commit, run Actions → **Deploy staging** → **Run workflow** on `staging` with its full SHA; leave it empty for the latest `staging`. The run shows who deployed what. Its API image must still be in GHCR: after every green run on `main`, **Publish API image** keeps the image tagged `staging` and the 3 newest others, and deletes the rest.

If GitHub Actions is down, deploy on the server as `deploy`, logged in with your own token (`read:packages`):

```bash
docker login ghcr.io -u <your GitHub user>
/opt/nearby/deploy/deploy-staging.sh <commit>
docker logout ghcr.io
```

A rollback does not undo migrations: the earlier code runs on the newer schema, which is better than no API but may fail where the schema changed. When that happens, the job fails with an error naming the migrations, and `deploy.log` says so; deploying an earlier commit by hand gives a warning instead. See [A version runs on a newer schema](#a-version-runs-on-a-newer-schema). A deploy that changes the `db` service in the compose file restarts the database for a few seconds. Deploy only through the script. A `docker compose` command that starts a container by hand needs the deployed image: prefix it with `API_VERSION=$(git rev-parse HEAD)`, since the checkout always matches the running version.

## A Migration Failed

Migrations run before anything is replaced, so the version that was running keeps serving. The job fails with `Error: P3018` and `Migration name: …` in its log, and every deploy stops at the same point until the migration is resolved. On the server, in `/opt/nearby`:

1. Undo what the migration changed before it failed: compare its `migration.sql` with the database (`docker compose -f docker-compose.staging.yml exec db psql -U nearby -d nearby`). Prisma does not run a migration in a transaction, so the statements before the failing one stay applied.
2. Mark it as rolled back:
   ```bash
   API_VERSION=$(git rev-parse HEAD) docker compose -f docker-compose.staging.yml run --rm migrate \
     node_modules/.bin/prisma migrate resolve --rolled-back <migration name>
   ```
3. Fix the migration in a new commit on `main` and push it to `staging`; its deploy applies it again.

## A Version Runs on a Newer Schema

After a rollback, or a deploy of an earlier commit, the job names the migrations the running version does not know (REL-10). Prisma has no down migrations, so the schema stays as it is. On the server, in `/opt/nearby`:

1. Check what fails: `docker compose -f docker-compose.staging.yml logs api`. Migrations that only add tables or nullable columns usually leave the earlier code working.
2. If it works, fix the failed version and deploy the fix; its deploy finds the migrations already applied.
3. If it does not, restore the copy taken just before the failed deploy, the newest in `/var/backups/nearby/manual/` ([Backups and restore](#backups-and-restore)): its schema is the one the running version knows. This loses what was written since that copy.

## Logs

```bash
cd /opt/nearby
docker compose -f docker-compose.staging.yml logs -f api      # or web, caddy, migrate, backup, import
docker compose -f docker-compose.staging.yml ps               # state and health of every service
cat deploy.log                                                # what was deployed and when
```

Each container keeps at most 3 log files of 10 MB; older lines are dropped. After a successful deploy, the script removes the images no container uses that were built more than a week ago; a rollback to one of them pulls it again.

## Uptime Monitor

[UptimeRobot](https://uptimerobot.com/), on the team's account, requests `https://api.nearbystaging.app/health` and `https://nearbystaging.app` every 5 minutes and emails the team when either fails (REL-001). `/health` answers `503` when the database is down, so a dead database also raises an alert. The uptime of the last 30 days is on the account's dashboard.

## Backups and Restore

Backups are in `/var/backups/nearby/`: `daily/`, `weekly/` and `manual/` (before each deploy, last 5). A copy is kept only if `pg_restore --list` can read it, and `pg_dump` gives up after 15 minutes. A failed nightly backup is tried 3 times, 10 minutes apart; after that the night is recorded as failed and the next try is the following night. A failed backup before a deploy stops the deploy.

Each night is a row in `backup_runs`, shown on the **Резервні копії** page of the admin panel with its result, attempts, duration, size and, for a failed night, a reason code. When the last one failed or is older than 26 hours, the `backup` service turns unhealthy, the next deploy job shows a warning, and the overview of the admin panel shows a warning. The error message, with hosts and users, is only in the log (`logs backup`). To make up a missed night by hand:

```bash
docker compose -f docker-compose.staging.yml exec backup sh /backup-db.sh nightly
```

A restore replaces the current data. The `backup` service only reads, so the owner does it, from the `db` container: its local socket needs no password, so the owner's password is never typed or passed. The dump is piped in from the host:

```bash
docker compose -f docker-compose.staging.yml stop api
docker compose -f docker-compose.staging.yml exec -T db pg_restore -U nearby --clean --if-exists -d nearby < /var/backups/nearby/daily/<file>.dump
docker compose -f docker-compose.staging.yml start api
```

`pg_restore` may print three `cannot drop inherited constraint` errors for the `pgboss` partitions and end with `errors ignored on restore: 3`; the data is restored.

`docker compose down -v` does not delete the data: both volumes are external. Only `docker volume rm nearby-staging-db` does.

## Event Import

The `import` service runs all the time and imports each provider once a day at 02:00 UTC ([ADR-006](../architecture/decisions/ADR-006.md), decision 11). It needs only `IMPORT_DATABASE_URL` and, for ArtWizard, `ARTWIZARD_API_KEY`; `nearby_import` gets its grants on the job queue from the `import_job_queue` migration. Every deploy starts it with the other services, so there is nothing to set up beyond the secrets above. After the first deploy with it, check that it is up and has stored both schedules:

```bash
docker compose -f docker-compose.staging.yml ps import
docker compose -f docker-compose.staging.yml logs import | grep 'Waiting for import.run'
docker compose -f docker-compose.staging.yml exec db psql -U nearby -d nearby -c "SELECT key, cron FROM pgboss.schedule WHERE name = 'import.run'"
```

Each run is a row in `import_runs`; the log of a night shows each provider's counts, or why its run failed or was not started:

```bash
docker compose -f docker-compose.staging.yml exec db psql -U nearby -d nearby -c "SELECT provider, status, started_at, finished_at FROM import_runs ORDER BY started_at DESC LIMIT 6"
docker compose -f docker-compose.staging.yml logs --since 24h import
```

A provider whose run started less than 20 hours ago is not started again, whether by its job or by hand: ArtWizard allows one update a day. A failed run is not retried; the next one is the following night's. To run the providers once by hand, e.g. after the first deploy, while no run has started in the last 20 hours:

```bash
API_VERSION=$(git rev-parse HEAD) docker compose -f docker-compose.staging.yml run --rm import node dist/import/main.js --once
```

`--force` is refused here (`NODE_ENV=production`). To stop the scheduled runs, e.g. if ArtWizard's permission ends before the adapter is unbound: `docker compose -f docker-compose.staging.yml stop import`; the next deploy starts it again.

## Connecting Clients

- App: `EXPO_PUBLIC_API_URL=https://api.nearbystaging.app`.
- MCP server: `API_BASE_URL=https://api.nearbystaging.app node tools/mcp-start.mjs`.
- Web app: built for staging by CI, at `https://nearbystaging.app`. Its origin is the only entry of `CORS_ORIGINS` in [`deploy/staging.env`](../../deploy/staging.env); another web client needs its origin there and in the authorized JavaScript origins of the Google web client.

## AI Usage Note

Drafted with Claude Code; the steps were checked by running the staging stack locally. Reviewed by Viktoriia Baran.
