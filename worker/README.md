# Silong Family Circle Relay (Cloudflare Worker + D1)

Free-tier, zero-knowledge relay for Silong's **Family Circle** feature.

## Security & Rate Limiting Built In
- **End-to-end encrypted:** Clients encrypt with `AES-GCM-256` using a secret key kept in the invite link `#hash`. The Worker never sees names, statuses, or coordinates.
- **Per-IP rate limiting:**
  - `PUT` (location update): max 10 requests / 10 min per IP + 30s per-member cooldown
  - `GET` (circle fetch): max 30 requests / 5 min per IP
  - `DELETE` (stop sharing): max 10 requests / 10 min per IP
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

3. Set `NEXT_PUBLIC_CIRCLE_API=https://silong-circle-relay.<your-subdomain>.workers.dev` when building Silong (and tighten `ALLOWED_ORIGINS` in `wrangler.toml` to your production domain + `tauri://localhost`).
