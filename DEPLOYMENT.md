# SmartVeg production deployment

This guide deploys the frontend to Vercel, the FastAPI backend to Render, and
the database to a managed MySQL 8 service. The same requirements apply if you
choose equivalent providers.

> The repository's Docker Compose file is intended for local development: it
> includes development credentials, publishes the database port, mounts source
> code into the backend, and runs demo seeding at startup. Do not expose that
> configuration as-is to the internet.

## 1. Prepare production settings

Before deploying, choose the final frontend and API hostnames, for example
`https://app.example.com` and `https://api.example.com`. Use HTTPS for both.

Generate a unique JWT key and store it in your hosting provider's secret manager,
not in the repository:

```powershell
python -c "import secrets; print(secrets.token_hex(64))"
```

Do not use the example `.env` values in production. Configure any credentials
that have previously been committed to the repository as new secrets and rotate
them with their providers.

## 2. Create the production MySQL database

1. Provision a managed **MySQL 8.0+** database. Do not use SQLite for production.
2. Create a dedicated database and application user. Grant that user access only
   to the SmartVeg database; do not use the database administrator account for
   the application.
3. Restrict database network access to the backend service (private networking
   where available, otherwise the provider's IP allowlist). Do not expose port
   `3306` publicly.
4. Record the database host, port, database name, username, and password. Add
   the connection string to the backend as `DATABASE_URL`:

   ```text
   mysql+pymysql://<user>:<password>@<host>:<port>/<database>
   ```

   URL-encode special characters in the username or password. Follow the
   database provider's instructions if its connection requires TLS or a
   provider-specific connection string.
5. Enable automated backups and confirm the provider's retention and restore
   process before going live.

## 3. Deploy the FastAPI backend

Create a web service from the repository in Render (or an equivalent Python
host):

1. Select the repository and production branch. Set the **Root Directory** to
   `backend` and use Python 3.11 or a version supported by the project.
2. Set the build command to:

   ```text
   pip install -r requirements.txt
   ```

3. Set the pre-deploy/release command to run database migrations:

   ```text
   alembic upgrade head
   ```

   Run migrations once per release, after taking a database backup. Do not run
   them independently on every application worker.
4. Set the start command to:

   ```text
   uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```

   Configure the platform's health-check path as `/health`.
5. Add these backend environment variables in the host's dashboard. Use the
   actual production values; do not commit them to `.env` or source control.

   | Variable | Production value |
   | --- | --- |
   | `ENVIRONMENT` | `production` |
   | `DEBUG` | `false` |
   | `API_V1_PREFIX` | `/api` |
   | `DATABASE_URL` | Managed MySQL connection string from step 2 |
   | `JWT_SECRET_KEY` | Newly generated secret from step 1 |
   | `JWT_ALGORITHM` | `HS256` |
   | `CORS_ORIGINS` | Exact frontend origin, e.g. `https://app.example.com` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` | Credentials for a production email service; required for email OTP outside development |
   | `SMTP_STARTTLS` | `true` when required by the email provider |
   | `STORAGE_BACKEND` | `cloudinary` for hosted uploads |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Values from your Cloudinary account |
   | `AI_DEMO_MODE` | `true` unless you have deployed a trained model |
   | `OSRM_BASE_URL` | Optional routing service URL; configure only if needed |

   If using local file storage instead of Cloudinary, attach persistent storage
   to the backend and configure `LOCAL_STORAGE_DIR` and
   `PUBLIC_STORAGE_BASE_URL` to match the mounted directory and public API
   hostname. Ephemeral application filesystems are not suitable for uploads.
6. Deploy the service and confirm its `/health` endpoint responds over HTTPS.
   Check backend logs for database connection, migration, and startup errors
   before proceeding.

Do **not** run `python -m app.seed` in production. It creates demonstration
accounts and records with publicly documented demo passwords. Create real
administrative accounts through the application's supported account flow.

## 4. Deploy the Next.js frontend

1. Import the repository into Vercel (or an equivalent Next.js host).
2. Set the project **Root Directory** to `frontend` and use the Next.js build
   preset. Install and build with the repository's npm scripts
   (`npm install` and `npm run build`).
3. Set the frontend environment variable:

   ```text
   NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api
   ```

   Replace the example hostname with the deployed backend URL. This value is
   bundled into the frontend at build time, so redeploy after changing it.
4. Deploy and verify the site loads over HTTPS and can reach the API.

If OAuth providers are enabled, configure their production client credentials
as backend secrets and update their authorized callback/redirect URLs to the
production frontend URL. Do not reuse development OAuth credentials.

## 5. Connect domains and verify the deployment

1. Configure DNS and TLS certificates for the frontend and backend hostnames.
2. Set `CORS_ORIGINS` on the backend to the exact frontend origin, with no
   trailing slash. If you have preview deployments, add only the specific
   trusted origins they need.
3. Redeploy the backend after changing its environment. Then redeploy the
   frontend if its API URL changed.
4. Verify:
   - `https://api.example.com/health` returns a healthy response.
   - `https://api.example.com/docs` is reachable if API documentation is
     intentionally enabled for your deployment.
   - The frontend loads, authentication works, and browser network requests go
     to the HTTPS API hostname (not `localhost`).
   - Uploads remain available after a backend restart if uploads are enabled.
   - Email OTP delivery works if that flow is enabled.
5. Create or verify a real administrator account, then test one representative
   workflow with non-demo data.

## 6. Ongoing operations

- Keep database backups and test a restore procedure. Back up uploaded files
  separately if using local persistent storage.
- Apply Alembic migrations during releases, after a backup; review migration
  compatibility before rolling back application code.
- Rotate secrets through provider dashboards and redeploy affected services.
- Monitor backend logs, health checks, database capacity, and storage usage.
- Never run `docker compose down -v` against a deployment whose Docker volumes
  contain data; that command removes the volumes.
