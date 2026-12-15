# XADIK Delivery Worker (Cloudflare Workers)

Handles server-to-server PayVerify session creation (`POST /create-session`), paid webhook auto-delivery (`POST /webhook`), and health checks (`GET /health`) so `PAYVERIFY_STORE_KEY` and `WEBHOOK_SECRET` never touch the browser or Firestore.

## Deploy & Connect (Step by Step)

1. **Create the Worker**: In the Cloudflare Dashboard → *Workers & Pages* → *Create Worker*, name it `xadik-delivery-worker` (or use `wrangler init` / `wrangler deploy`) and paste `worker/xadik-delivery-worker.js`.
2. **Set the 6 Secrets / Environment Variables** (under *Settings → Variables and Secrets*, or via `wrangler secret put`):
   - `PAYVERIFY_BASE_URL` — `https://pay-verify.sadikulislam45974.workers.dev`
   - `PAYVERIFY_STORE_KEY` *(Secret)* — your PayVerify store key for XADIK
   - `WEBHOOK_SECRET` *(Secret)* — a strong random secret shared with PayVerify
   - `FIREBASE_PROJECT_ID` — your Firebase / Google Cloud project ID
   - `FIREBASE_SERVICE_ACCOUNT` *(Secret)* — full JSON string of a Firebase service account with Firestore read/write access
   - `ALLOWED_ORIGIN` — your exact XADIK site origin (e.g. `https://xadik.web.app`, no trailing slash)
   - *(Optional)* `FIREBASE_DATABASE_ID` — set this only if your Firestore database is a named database (defaults to `(default)`)
3. **Deploy & Verify**: Deploy the Worker and open `https://<your-worker-url>/health` — it should return `{"ok":true}`.
4. **Save the Worker URL in Firestore**: In `settings/payverify`, set `deliveryWorkerUrl` to `https://<your-worker-url>` (no trailing slash).
5. **Configure PayVerify Webhook**: Inside your PayVerify dashboard for the **XADIK** store, set the webhook URL to `https://<your-worker-url>/webhook` and enter the exact same `WEBHOOK_SECRET`.
6. **Turn Online Checkout On**: In Firestore `settings/payverify` (or from the XADIK Admin panel), set `enabled` to `true`.
7. **Enable Automated `/status` Health Checks (Cron Trigger)**: In Cloudflare Dashboard → your Worker → *Settings → Triggers → Cron Triggers*, add a schedule (e.g. `*/5 * * * *` every 5 minutes). The Worker automatically pings every HTTPS `healthUrl` configured under Admin → **স্ট্যাটাস** and saves real uptime + latency results to Firestore `serviceStatus`. Admins can also trigger a manual check via `POST /health-check` (authenticated with Firebase Admin ID token).

