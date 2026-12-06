-- Active: 1795763693130@@127.0.0.1@3306@cbsua_supply_office
# CBSUA Supply Office Inventory Management System

## Database setup

MySQL Workbench is a client; make sure its configured MySQL Server is running. In your screenshot, Workbench connects to the MySQL Server running on this same computer. The app connects to that server over IPv4 loopback at `127.0.0.1:3306` and uses the existing `cbsua_supply_office` database. Using the loopback address avoids the server rejecting the computer-name connection. The API creates any missing tables and preserves existing tables and rows; it does not import browser-local records or accounts.

For the easiest local setup, install dependencies once, then run the launcher from the repository root:

```text
npm install
npm start
```

`npm start` runs the Windows terminal launcher (`npm run start:local` is also available). The launcher builds the frontend, prompts for the MySQL username and password without saving them to project files, tests the database login, and starts the API only after the database is ready. If the existing database has no initialized admin or staff password, it securely prompts you to set one. The application and REST API are served from the same origin at `http://127.0.0.1:3001/`. Press Enter at the MySQL password prompt only if that account has no password.

New account registration and password changes verify ownership of an `@cbsua.edu.ph` email address with a six-digit, expiring code. Before starting the app, copy `.env.example` to `.env` and set your email provider's SMTP host, port, username, password, and sender address. Set `EMAIL_OTP_SECRET` to a random secret of at least 32 characters (for example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). The API loads these values from `.env`; do not commit `.env` or share its secrets. The verification table is created automatically when the API starts.

The API also supports manual configuration with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. For an intentionally blank MySQL password, set `DB_PASSWORD_CONFIGURED=1` as well. When setting up a new database without existing admin or staff accounts, configure `ADMIN_PASSWORD` and `STAFF_PASSWORD` as strong, unique 12-64 character passwords containing at least one letter and number. Existing hashed account passwords are left unchanged. The API hashes passwords and stores only hashed, expiring session tokens. The browser does not keep business records, account credentials, or sessions in local storage.

## Run the application

For normal use, run `npm run start:local`; it builds the TypeScript Express API and frontend, then serves the UI from the API. To run the API manually, build both projects first and then start the API from the repository root after setting the database environment variables.

```powershell
npm run build
npm run api
```

For frontend development with hot reload, run the API and Vite in separate terminals. Vite proxies same-origin `/api` requests to the API:

```powershell
cd vite-cbsua_supply_office
npm run dev -- --host 0.0.0.0 --port 5173
```

To open the app on another device on the same trusted Wi-Fi/LAN, use the LAN URL printed by the launcher (for example, `http://192.168.1.20:3001/`). Sign in separately on each device; inventory and transactions are read from the same MySQL database through the REST API. If Windows Firewall prompts, allow access on a private network. Do not expose the development server or an unencrypted HTTP deployment to the public internet.

The REST API uses relative `/api` URLs, so the browser talks to the same host serving the UI; no device needs to connect to `localhost` on another device. Build the full app from the repository root with `npm run build`; the API serves the built files from `vite-cbsua_supply_office/dist`.

If login reports that the web server returned an error instead of a REST API response, make sure the API is running and open the URL printed by `npm run start:local` (normally `http://127.0.0.1:3001/`). Opening the UI directly through XAMPP/Apache or Vite without a running API does not connect it to the database. For Vite development, start `npm run api` from the repository root in a separate terminal with the database environment variables configured.

The database stores users, inventory items, categories, suppliers, requests, receipts, issuances, stock movements, request status history, password reset requests, annual item request budgets, and office item allocations. Administrators and staff can set a campus-wide annual budget for an item and assign part of it to each office—for example, a 700-box campus budget can include a 40-box annual allocation for Auxiliary, split into 10 boxes per quarter. Staff can also review stock requests and password reset requests. Requests are checked against both the office's quarterly and annual allocation. Pending, approved, and issued requests count; rejected and cancelled requests do not. Office dashboards show allocation and usage.

Inventory is marked low stock when its on-hand quantity is at or below 25% of its starting quantity. Existing items are migrated using their earliest recorded opening movement when available; otherwise, their current quantity becomes the baseline. If an item has no starting quantity, its first receipt initializes the baseline. Later receipts do not change it.

Run `npm run seed:sample-allocations` from the repository root to add one-time sample allocations from current inventory. It distributes eligible items evenly across all configured offices, only seeds items with enough stock for at least one unit per office per quarter, and skips items with existing budgets, allocations, or active requests. These are real request limits for the current year, not display-only examples.

End-users can edit the item, classification, quantity, and remarks on their own pending requests for their office; reviewed requests cannot be edited. Receipt and issuance stock changes, request edits, approvals/cancellations, and generated references are handled by database transactions. Fund Cluster, P.O. No., and IAR No. sequences continue across months and restart each year.

Administrators, staff, and end users can update their own name and username in Settings after confirming their current password. They can change their own password after verifying both their current password and registered institutional email. If they cannot sign in, password reset requests require administrator or staff approval and verification through the registered institutional email before the new password can be set. Delivery attachments are not uploaded; only the selected filename is stored.

The Stock Requests page exports its currently filtered rows as CSV. Issue Supplies can print official forms and export one printable QR label for a selected issued Semi-expendable (ICS) or Fixed Asset (PAR) through the browser's print dialog; choose **Save as PDF** to create a PDF. Status messages appear as floating notifications.

The dashboard includes a 30-day item demand/supply line graph and an **Export Daily Report** action on the stock movement chart. The report opens a print-ready daily movement summary with the supplied CBSUA form header; choose **Save as PDF** in the print dialog to save a copy.

The dashboard can request a mobile scanner link from the API. When the app is opened on this computer through `localhost`, the API uses the computer's LAN IPv4 address in the scanner link; connect the phone to the same Wi-Fi and allow the app's port through Windows Firewall. To scan over a different network, deploy the app at a publicly reachable HTTPS address and set `PUBLIC_APP_URL` in `.env` to that base URL; the phone must be able to reach that host. QR labels contain a self-contained snapshot of eligible asset details, not holder or employee information; anyone with a QR link can view that snapshot. The scanner can read a label from another host without redirecting to that host once the scanner page is open. Regenerate labels after item details, network addresses, or `PUBLIC_APP_URL` change. Camera scanning requires a secure HTTPS origin on mobile devices.

Tailwind CSS, Poppins, React, ReactDOM, and Chart.js are bundled locally. The mobile QR scanner and QR label generator are also bundled with the app and do not depend on a third-party CDN.

## Deploy to Vercel

The repository includes a Vercel configuration for the static multi-page frontend and a single catch-all Node.js API function. Set the Vercel project **Root Directory** to the repository root and use the committed build/install configuration. Deployments require a managed MySQL database reachable from Vercel; the local XAMPP database at `127.0.0.1` cannot be used by a hosted deployment.

### Prepare the production database

1. Provision a managed MySQL database with TLS enabled and network access from Vercel. Use the provider's integration or network rules rather than exposing an unrestricted database port.
2. Before deploying, create the application schema and initial admin/staff accounts once. For this one-time step, put the provider host, database name, and a database account with schema privileges in the ignored local `.env`, along with strong unique `ADMIN_PASSWORD` and `STAFF_PASSWORD` values. Set `DB_SSL=1` and the provider CA in `DB_SSL_CA` if it requires a custom CA certificate.
3. Run this from the repository root:

   ```powershell
   npm install
   npm run db:bootstrap
   ```

   Bootstrap creates any missing schema objects and initial accounts, and preserves existing account passwords. Afterward, use a separate least-privilege database account for Vercel with access to the application database but without schema-alteration privileges. Never add production credentials to Git or commit `.env`.

### Configure Vercel

1. Import the repository into Vercel with the repository root as the project root. The root npm workspace installs both dependency sets from the root lockfile, including the frontend build tools even when `NODE_ENV=production`. The checked-in `vercel.json` runs the server and frontend builds, publishes `vite-cbsua_supply_office/dist`, and routes `/api/*` to the shared API function.
2. Add these environment variables to **Production**, and add them to Preview only if previews should access a separate test database:
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for the Vercel runtime database account.
   - `DB_SSL=1` (and `DB_SSL_CA` only when the database provider requires a custom CA).
   - `DB_CONNECTION_LIMIT=2` as a starting per-function connection-pool limit; tune this with the database provider's connection limits.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and a random `EMAIL_OTP_SECRET` of at least 32 characters so email verification and password reset work.
   - `PUBLIC_APP_URL` set to the canonical HTTPS deployment/custom-domain URL for QR scanner links.
3. Do not set `ADMIN_PASSWORD` or `STAFF_PASSWORD` in Vercel after the one-time bootstrap. The serverless handler does not create databases, alter tables, or seed accounts during cold starts.
4. Deploy, then verify the login page and `/api/health`, and test login, email verification, and a read-only inventory page. Use Vercel function logs and the managed database's logs for failures. Attach a custom domain and set the matching `PUBLIC_APP_URL` before issuing QR links.

The API is same-origin, rejects cross-origin state-changing requests, and does not enable cross-origin access. Session cookies remain `HttpOnly`, use `SameSite=Lax`, and are marked `Secure` on HTTPS requests. Helmet security headers, request-size limits, and authentication/password-reset rate limits are enabled. Authentication rate limits apply to state-changing `/api/auth` requests; read-only session checks used during workspace navigation do not consume that limit. Vercel database connections use TLS by default; set `DB_SSL=1` explicitly and provide `DB_SSL_CA` when required by the provider. Each warm API instance reuses a small MySQL connection pool and bounds its waiting-query queue; when saturated, it returns a retryable `503` instead of allowing an unbounded queue to grow. Keep `DB_CONNECTION_LIMIT` low enough that the database can handle that many connections per concurrently active function instance. For higher traffic, monitor Vercel concurrency and the database connection limit, and use a database connection proxy/pooler if the provider supports one. Fingerprinted static assets are cached for one year; API responses are not cached. The in-memory rate limiter is per serverless instance; use a shared rate-limit store or an edge/WAF rule if a globally consistent quota is required at higher traffic.
