# CBSUA Supply Office Inventory Management System

## Run locally (Windows)

Install Node.js 20.19+ (or 22.12+) and start the MySQL/MariaDB service on `127.0.0.1:3306`. Then open PowerShell in the repository root and run:

```powershell
npm install
npm start
```

The launcher builds the app, prompts for the database username and password, checks the connection, starts the API, and opens the website at `http://127.0.0.1:3001/`. Press Enter at the password prompt only if the database account has no password. On a first setup, it also prompts you to set the initial admin and staff login passwords. Keep the launcher/API console open while using the app; closing it stops the API.

## Database setup

MariaDB Server is the database server; MySQL Workbench is only a client for managing and connecting to it. Start MariaDB Server and confirm that Workbench can connect. The app connects directly to MariaDB over IPv4 loopback at `127.0.0.1:3306` and uses the existing `cbsua_supply_office` database. The API creates missing tables and preserves existing tables and rows; it does not import browser-local records or accounts.

New account registration and password changes verify ownership of an `@cbsua.edu.ph` email address with a six-digit, expiring code. To enable email verification, copy `.env.example` to `.env` and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. Set `EMAIL_OTP_SECRET` to a random secret of at least 32 characters (for example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). Do not commit `.env` or share its secrets. The verification table is created automatically when the API starts.

The API also supports manual MariaDB configuration with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. For an intentionally blank database password, set `DB_PASSWORD_CONFIGURED=1` as well. When setting up a new database without existing admin or staff accounts, configure `ADMIN_PASSWORD` and `STAFF_PASSWORD` as strong, unique 12-64 character passwords containing at least one letter and number. Existing hashed account passwords are left unchanged. The API hashes passwords and stores only hashed, expiring session tokens. The browser does not keep business records, account credentials, or sessions in local storage.

## Run the application

For normal use, `npm start` (or `npm run start:local`) builds the TypeScript Express API and frontend, then serves the UI and API together. To run the API manually, set the database environment variables, then run these commands from the repository root:

```powershell
npm run build
npm run api
```

For frontend development with hot reload, run the API and Vite in separate PowerShell terminals. In the first terminal, from the repository root:

```powershell
npm run api
```

In the second terminal, also from the repository root:

```powershell
npm --prefix vite-cbsua_supply_office run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/`. Vite proxies `/api` requests to the API on port `3001`. Stop both processes with Ctrl+C when finished.

To open the app on another device on the same trusted Wi-Fi/LAN, use the LAN URL printed by the launcher (for example, `http://192.168.1.20:3001/`). Sign in separately on each device; inventory and transactions are read from the same MariaDB database through the REST API. If Windows Firewall prompts, allow access on a private network. Do not expose the development server or an unencrypted HTTP deployment to the public internet.

The REST API uses relative `/api` URLs, so the browser talks to the same host serving the UI; no device needs to connect to `localhost` on another device. Build the full app from the repository root with `npm run build`; the API serves the built files from `vite-cbsua_supply_office/dist`.

The page markup is consolidated in [page-markup.tsx](./vite-cbsua_supply_office/src/page-markup.tsx) and rendered by [App.tsx](./vite-cbsua_supply_office/src/App.tsx). Existing `/src/html/*.html` page URLs remain supported.

If an old server returns `Cannot GET /src/html/...` after an update, run `npm start` again from the repository root. If port 3001 is occupied, the launcher asks before stopping its listener; confirm only if it is the old Supply Office API. Node does not reload after a build. Open the URL printed by the launcher and refresh any `/src/html/*.html` page to verify it stays available.

The login page includes Privacy Policy and Terms pages, a cookie notice, and a custom 404 page. The notice explains that essential session cookies are used and analytics are not currently active. The app does not load analytics trackers. Keep database, SMTP, and OTP secrets in server-side environment variables; never prefix secrets with `VITE_`. The Vite build rejects sensitive `VITE_` variable names, and server-side rate limits and a registration honeypot reduce automated sign-in, email-code, and account-creation spam.

If login reports that the web server returned an error instead of a REST API response, make sure the API is running and open the URL printed by `npm run start:local` (normally `http://127.0.0.1:3001/`). Opening the UI directly through Apache or Vite without a running API does not connect it to the database. For Vite development, start `npm run api` from the repository root in a separate terminal with the database environment variables configured.

The database stores users, inventory items, categories, suppliers, requests, receipts, issuances, stock movements, request status history, password reset requests, campus PPMP item quantities, and office item allocations. Administrators and staff can set an item's campus PPMP quantity (Project Procurement Management Plan) and assign portions to offices—for example, a 700-box campus PPMP can include a 40-box annual allocation for Auxiliary, split into 10 boxes per quarter. Staff can also review stock requests and password reset requests. Requests are checked against both the office's quarterly and annual allocation. Pending, approved, and issued requests count; rejected and cancelled requests do not. Office dashboards show allocation and usage.

Inventory is marked low stock when its on-hand quantity is at or below 25% of its starting quantity. Existing items are migrated using their earliest recorded opening movement when available; otherwise, their current quantity becomes the baseline. If an item has no starting quantity, its first receipt initializes the baseline. Later receipts do not change it.

Run `npm run seed:sample-allocations` from the repository root to add one-time sample allocations from current inventory. It distributes eligible items evenly across all configured offices, only seeds items with enough stock for at least one unit per office per quarter, and skips items with existing PPMP quantities, allocations, or active requests. These are real request limits for the current year, not display-only examples.

End-users can edit the item, classification, quantity, and remarks on their own pending requests for their office; reviewed requests cannot be edited. Receipt and issuance stock changes, request edits, approvals/cancellations, and generated references are handled by database transactions. Fund Cluster, P.O. No., and IAR No. sequences continue across months and restart each year.

Administrators, staff, and end users can update their name, username, and employee ID in Profile > Account Information; administrators and staff can also update their position. Role and office assignments are managed by the Supply Office. Users can change their password by entering their current password and a valid new password; other active sessions are signed out while the current session stays active. If they cannot sign in, password reset requests require administrator or staff approval and verification through the registered institutional email before the new password can be set. Delivery attachments are not uploaded; only the selected filename is stored.

The Stock Requests page exports its currently filtered rows as CSV. Issue Supplies can print official forms and export one printable QR label for a selected issued Semi-expendable (ICS) or Fixed Asset (PAR) through the browser's print dialog; choose **Save as PDF** to create a PDF. Status messages appear as floating notifications.

The dashboard includes a 30-day item demand/supply line graph and an **Export Daily Report** action on the stock movement chart. The report opens a print-ready daily movement summary with the supplied CBSUA form header; choose **Save as PDF** in the print dialog to save a copy.

The dashboard can request a mobile scanner link from the API. When the app is opened on this computer through `localhost`, the API uses the computer's LAN IPv4 address in the scanner link; connect the phone to the same Wi-Fi and allow the app's port through Windows Firewall. To scan over a different network, deploy the app at a publicly reachable HTTPS address and set `PUBLIC_APP_URL` in `.env` to that base URL; the app, including its scanner page and API, must be reachable at that address. A QR code generated on a local address cannot be opened over mobile data. QR labels contain a self-contained snapshot of eligible asset details, the material requisition reference, and the requesting employee name; anyone with a QR link can view that information. The scanner can read a label from another host without redirecting to that host once the scanner page is open. Regenerate labels after item details, network addresses, or `PUBLIC_APP_URL` change. Camera scanning requires a secure HTTPS origin on mobile devices.

Tailwind CSS, Poppins, React, ReactDOM, and Chart.js are bundled locally. The mobile QR scanner and QR label generator are also bundled with the app and do not depend on a third-party CDN.

## Deploy to AWS

The application runs as a Node.js/Express server that serves both the built frontend and the REST API from the same origin. Deploy it on an AWS service that supports a long-running Node.js process and HTTPS, with a managed MariaDB database such as Amazon RDS for MariaDB. Configure the AWS service to build with `npm ci --include=dev` and `npm run build`, then start with `npm run api`. The service must pass its assigned port through the `PORT` environment variable and route frontend and `/api/*` requests to the same process.

Set the database connection values (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) in the AWS service's secret/environment configuration. Enable database TLS with `DB_SSL=1` and set `DB_SSL_CA` when the database provider requires a custom CA. Set the SMTP values (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) and a random `EMAIL_OTP_SECRET` of at least 32 characters so email verification and password reset work. Set `PUBLIC_APP_URL` to the public HTTPS URL for QR scanner links. Keep production credentials in AWS Secrets Manager or another secure secret store, not in Git.

Before starting the service against a new database, run `npm run db:bootstrap` once with `ADMIN_PASSWORD` and `STAFF_PASSWORD` set to strong, unique values. The API initializes schema objects during startup, so its database account must have the schema permissions required by that initialization. For an existing production database that was bootstrapped before quarterly limits became editable, run [20261206_office_quarterly_limits.sql](./database/migrations/20261206_office_quarterly_limits.sql) once before deploying.

The API is same-origin, rejects cross-origin state-changing requests, and does not enable cross-origin access. Session cookies remain `HttpOnly`, use `SameSite=Lax`, and are marked `Secure` on HTTPS requests. Helmet security headers, request-size limits, and authentication/password-reset rate limits are enabled. Set `DB_CONNECTION_LIMIT` to fit the selected AWS service's instance count and the database connection limit. The in-memory rate limiter is per app process; use an AWS WAF rule or a shared rate-limit store if requests can be handled by multiple instances and need a globally consistent quota.

## Deploy to Vercel

Set the Vercel project's **Root Directory** to the repository root (`.`), not `vite-cbsua_supply_office`. Vercel detects the root Express application in `index.ts`; the build writes the Vite frontend to the root `public` directory so Vercel can serve it as static assets. Use `npm run build` as the build command. Requests to `/api/*` are handled by the same Express API used locally.

Vercel functions cannot connect to a MariaDB instance running on your computer. Provision a managed MariaDB database that accepts connections from the Vercel deployment, initialize it once with `npm run db:bootstrap`, and configure these values as Vercel environment variables: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=1` (and `DB_SSL_CA` if required by the provider), `DB_CONNECTION_LIMIT=1`, `EMAIL_OTP_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `PUBLIC_APP_URL` set to the deployed HTTPS URL. Keep all credentials in Vercel's encrypted environment settings, not in Git.

The Vercel handler connects to the existing database without running schema creation or account bootstrapping on requests. Complete the one-time database bootstrap before deploying, and apply any required database migrations. If the Vercel function still returns a server error after deployment, check its Runtime Logs and confirm the database host is reachable and the environment variables are set for the deployment environment.
