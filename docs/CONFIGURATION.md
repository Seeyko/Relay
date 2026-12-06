# Configuration and deployment

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `RELAY_API_TOKEN` | required | Bearer token for the REST API and `/mcp` (16+ chars) |
| `RELAY_ENCRYPTION_KEY` | required | Encrypts stored credentials (AES-256-GCM). Never change it once accounts exist. |
| `RELAY_BASE_URL` | | Public URL of this instance. Required for Instagram and Threads, which download media from Relay. |
| `RELAY_ADDR` | `:8080` | Listen address |
| `RELAY_DATA_DIR` | `./data` (`/data` in Docker) | SQLite database and media files |
| `RELAY_TICK` | `30s` | How often due posts are checked |
| `RELAY_COLLECT_INTERVAL` | `1h` | Collector tick. Posts are refreshed hourly for 48h, every 6h until 7 days, then daily (`0s` disables) |
| `RELAY_TIMEZONE` | `UTC` | Timezone used to group analytics by day and hour |
| `RELAY_S3_ENDPOINT`, `RELAY_S3_BUCKET`, `RELAY_S3_ACCESS_KEY_ID`, `RELAY_S3_SECRET_ACCESS_KEY` | | Store media in an S3-compatible bucket (Cloudflare R2, S3, MinIO...) instead of `/data/media` |
| `RELAY_S3_REGION` | `auto` | Bucket region (`auto` for R2) |
| `RELAY_S3_PUBLIC_URL` | | Public base URL of the bucket (custom domain or r2.dev). Empty: the bucket stays private and Relay serves media at `/media/` |
| `RELAY_UI` | `on` | `off` disables the read-only dashboard at `/ui/` |
| `RELAY_PASSKEY_REGISTRATION` | `on` | `off` refuses new passkeys, even with the API token (existing ones keep working) |
| `RELAY_DEFAULT_ORG` | `Default` | Name of the first [organization](DASHBOARD.md#organizations), created on first start (existing accounts go there). Rename it later with `update_organization` |
| `RELAY_OWNER_EMAIL` | | Email of the first owner (see [Team](DASHBOARD.md#team)). Fills an empty owner email; never replaces one |
| `RELAY_RESEND_API_KEY`, `RELAY_EMAIL_FROM` | | Send invitations, sign-in links and approval codes with [Resend](https://resend.com), from e.g. `RideMyPark <no-reply@ridemypark.com>`. Both or neither. Without them, email features are off |
| `RELAY_OAUTH` | `on` | `off` disables OAuth for agents (see [Connect an agent with OAuth](MCP.md#connect-an-agent-with-oauth)). It is also off when the dashboard is off |
| `RELAY_DRAFT_TOKEN` | | Optional second key that can only create and edit drafts |
| `RELAY_WEBHOOK_URL` / `RELAY_WEBHOOK_SECRET` | | Webhook target and HMAC secret |
| `RELAY_AGENT_INSTRUCTIONS` | | Extra instructions sent to MCP clients (timezone, tone, languages...) |
| `X_CONSUMER_KEY`, `X_CONSUMER_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET` | | Optional X bootstrap |
| `RELAY_THREADS_APP_ID`/`_SECRET`, `RELAY_META_APP_ID`/`_SECRET`, `RELAY_INSTAGRAM_APP_ID`/`_SECRET`, `RELAY_LINKEDIN_CLIENT_ID`/`_SECRET`, `RELAY_YOUTUBE_CLIENT_ID`/`_SECRET`, `RELAY_TIKTOK_CLIENT_KEY`/`_SECRET`, `RELAY_X_CONSUMER_KEY`/`_SECRET` | | App credentials for "Connect with ..." sign-ins (see [Connect accounts](CONNECT_ACCOUNTS.md)) |

## Deploy

Any Docker host works (Dokploy, Coolify, Portainer, plain Compose):

1. Build from the `Dockerfile` (or use `docker-compose.yml`).
2. Set the environment variables above.
3. Mount a persistent volume on `/data`.
4. Expose port `8080` behind HTTPS and set `RELAY_BASE_URL` to that URL.

Back up `/data/relay.db` and `/data/media` (or your bucket). Media uploaded before a bucket was configured stay on disk
and keep working.

---

[Back to the README](../README.md)
