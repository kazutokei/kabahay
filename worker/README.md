# KaBahay My Circle Relay (Cloudflare Worker + D1)

Free-tier, zero-knowledge relay for KaBahay's **My Circle** feature.

## Security & Rate Limiting Built In
- **End-to-end encrypted:** Clients encrypt with `AES-GCM-256` using a secret key kept in the invite link `#hash`. The Worker never sees names, statuses, or coordinates.
- **Per-IP rate limiting**, done by Cloudflare (`[[ratelimits]]` in `wrangler.toml`, needs Wrangler 4.36 or newer). No IP address is stored.
  - `GET` (circle fetch): about 120 requests / minute per IP
  - `PUT` and `DELETE`: about 30 requests / minute per IP, and 30s between updates of one member
  - These are wide on purpose: everyone in an evacuation center may share one IP.
- **Per-member write auth:** Each device generates a random `X-Member-Token` (stored as SHA-256 hash) so nobody else can spoof or delete your pin.
- **Abuse caps & auto-expiry:** Max 2 KB payload, max 15 active members per circle, max 72-hour TTL, and a 6-hour cron job that purges expired rows.

## Free Deployment (4 commands)

```bash
cd worker
npx wrangler login
npx wrangler d1 create silong-circle
```

1. Copy the `database_id` printed by `wrangler d1 create` into `worker/wrangler.toml`.
2. Initialize the database tables and deploy:

```bash
npx wrangler d1 execute silong-circle --remote --file=./schema.sql
npx wrangler deploy
```

3. Set `NEXT_PUBLIC_CIRCLE_API=https://kabahay-circle-relay.<your-subdomain>.workers.dev` when building KaBahay (and tighten `ALLOWED_ORIGINS` in `wrangler.toml` to your production domain + `tauri://localhost`).

## Storm signal timer

Every 15 minutes the Worker also starts the `publish.yml` workflow on GitHub, which reads PAGASA's page again. It needs a GitHub fine-grained token:

- **Repository access:** only `kabahay`
- **Permissions:** Actions, read and write. Nothing else.

```bash
npx wrangler secret put GITHUB_TOKEN
```

When the token expires, updates stop and the app shows "could not verify". Make a new token and run the command again.
