# Lider S Ansamblı

Node 24. Run npm ci --legacy-peer-deps. Configure .env from .env.example. Set DATABASE_URL to the Neon connection string with TLS. Generate AUTH_SECRET once with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))". Retain the key and VAPID pair across restarts. APP_ORIGIN must match the browser origin exactly. Use HTTPS outside loopback.

Run npm run migrate before startup. setup.ts uses the original Drizzle baseline for empty databases, then auth.sql. Existing booking references are retained. Users flagged is_test_identity are archived or removed if unreferenced. Existing non-test musicians without an access_role require manual review before activation. Do not use drizzle-kit push for the SQL-managed authentication tables.

Run npm run dev to build and serve the PWA. Run npm run admin -- "Full Name" once in a private terminal. Personal codes work on multiple devices for 365 days. Use /#admin with ENABLE_ADMIN_PANEL=true for administrators. Replace compromised codes and revoke active sessions. Vercel uses DATABASE_URL or DATABASE_URL_DATABASE_URL and runs migrations on build. HTTPS clients refresh every 15 seconds. Codes cannot be recovered. Musicians may edit or cancel their own bookings. The admin may manage all bookings.

npm test runs calendar and booking tests. npm run lint checks types. npm run build creates dist. npm start serves the last build. The local preview database is separate from Neon.

