# CBSUA Supply Office Inventory Management System

## Run locally (Windows)

Install Node.js 20.19+ (or 22.12+). For a local database, start MySQL/MariaDB on `127.0.0.1:3306`. Then open PowerShell in the repository root and run:

```powershell
npm install
npm start
```

The launcher builds the app, checks the connection, starts the API, and opens the website at `http://127.0.0.1:3001/`. If `DATABASE_URL` is configured in `.env` or the environment, it connects to that hosted database; otherwise it prompts for local database credentials. On a first setup, it also prompts you to set the initial admin and staff login passwords. Keep the launcher/API console open while using the app; closing it stops the API.

## Database setup

Layerbase hosts the application's MySQL-compatible cloud database. Set `DATABASE_URL` in `.env` to the connection URL supplied by Layerbase, including the database name and credentials. Add `?ssl-mode=REQUIRED` if required by the Layerbase connection settings. The database must already exist and its user needs permission to create and update tables. The API initializes missing tables and preserves existing rows; it does not import browser-local records or accounts. For local development without `DATABASE_URL`, the app connects to MySQL/MariaDB at `127.0.0.1:3306` and uses `cbsua_supply_office`.

New account registration and password changes verify ownership of an `@cbsua.edu.ph` email address with a six-digit, expiring code. To enable email verification, copy `.env.example` to `.env` and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. Set `EMAIL_OTP_SECRET` to a random secret of at least 32 characters (for example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). Do not commit `.env` or share its secrets. The verification table is created automatically when the API starts.

Without `DATABASE_URL`, the API supports manual configuration with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. For an intentionally blank database password, set `DB_PASSWORD_CONFIGURED=1` as well. When setting up a new database without existing admin or staff accounts, configure `ADMIN_PASSWORD` and `STAFF_PASSWORD` as strong, unique 12-64 character passwords containing at least one letter and number. Existing hashed account passwords are left unchanged. The API hashes passwords and stores only hashed, expiring session tokens. The browser does not keep business records, account credentials, or sessions in local storage.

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

If login reports that the web server returned an error instead of a REST API response, make sure the API is running and open the URL printed by `npm run start:local` (normally `http://127.0.0.1:3001/`). Opening the UI directly through Apache or Vite without a running API does not connect it to the database. For Vite development, start `npm run api` from the repository root in a separate terminal with the database environment variables configured.

The database stores users, inventory items, categories, suppliers, requests, receipts, issuances, stock movements, request status history, password reset requests, campus PPMP item quantities, and office item allocations. Administrators set an item's campus PPMP quantity (Project Procurement Management Plan) and assign portions to offices—for example, a 700-box campus PPMP can include a 40-box annual allocation for Auxiliary, split into 10 boxes per quarter. Administrators approve or reject stock requests and password reset requests; staff receive and issue approved supplies and manage inventory operations. Requests are checked against both the office's quarterly and annual allocation. Pending, approved, and issued requests count; rejected and cancelled requests do not. Office dashboards show allocation and usage.

Inventory is marked low stock when its on-hand quantity is at or below 25% of its starting quantity. Existing items are migrated using their earliest recorded opening movement when available; otherwise, their current quantity becomes the baseline. If an item has no starting quantity, its first receipt initializes the baseline. Later receipts do not change it.

Run `npm run seed:sample-allocations` from the repository root to add one-time sample allocations from current inventory. It distributes eligible items evenly across all configured offices, only seeds items with enough stock for at least one unit per office per quarter, and skips items with existing PPMP quantities, allocations, or active requests. These are real request limits for the current year, not display-only examples.

End-users can edit the item, classification, quantity, and remarks on their own pending requests for their office; reviewed requests cannot be edited. Receipt and issuance stock changes, request edits, approvals/cancellations, and generated references are handled by database transactions. Fund Cluster, P.O. No., and IAR No. sequences continue across months and restart each year.

Administrators, staff, and end users can update their name, username, and employee ID in Profile > Account Information; administrators and staff can also update their position. Role and office assignments are managed by the Supply Office. Users can change their password by entering their current password and a valid new password; other active sessions are signed out while the current session stays active. If they cannot sign in, password reset requests require administrator or staff approval and verification through the registered institutional email before the new password can be set. Delivery attachments are not uploaded; only the selected filename is stored.

The Stock Requests page exports its currently filtered rows as CSV. Issue Supplies can print official forms and export one printable QR label for a selected issued Semi-expendable (ICS) or Fixed Asset (PAR) through the browser's print dialog; choose **Save as PDF** to create a PDF. Status messages appear as floating notifications.

The dashboard includes a 30-day item demand/supply line graph and an **Export Daily Report** action on the stock movement chart. The report opens a print-ready daily movement summary with the supplied CBSUA form header; choose **Save as PDF** in the print dialog to save a copy.

The dashboard can request a mobile scanner link from the API. When the app is opened on this computer through `localhost`, the API uses the computer's LAN IPv4 address in the scanner link; connect the phone to the same Wi-Fi and allow the app's port through Windows Firewall. To scan over a different network, deploy the app at a publicly reachable HTTPS address and set `PUBLIC_APP_URL` in `.env` to that base URL; the app, including its scanner page and API, must be reachable at that address. A QR code generated on a local address cannot be opened over mobile data. QR labels contain a self-contained snapshot of eligible asset details, the material requisition reference, and the requesting employee name; anyone with a QR link can view that information. The scanner can read a label from another host without redirecting to that host once the scanner page is open. Regenerate labels after item details, network addresses, or `PUBLIC_APP_URL` change. Camera scanning requires a secure HTTPS origin on mobile devices.

Tailwind CSS, Poppins, React, ReactDOM, and Chart.js are bundled locally. The mobile QR scanner and QR label generator are also bundled with the app and do not depend on a third-party CDN.

## Deploy to Cloudflare Workers

The Worker serves the Vite frontend from `vite-cbsua_supply_office/dist` and runs the existing Express API for `/api/*` requests. The [Wrangler configuration](./wrangler.jsonc) routes API requests to the Worker and uses SPA fallback for the UI routes.

Layerbase is a MySQL-compatible database, so connect it through Cloudflare Hyperdrive. Create a Hyperdrive configuration using the Layerbase MySQL connection URL, then replace the placeholder `hyperdrive[].id` in `wrangler.jsonc` with its ID. Keep the database credentials inside Hyperdrive; do not put the connection URL in the Wrangler file.

This deployment requires the Workers Paid plan: Cloudflare Free allows only 10 ms of CPU time per request, which is not sufficient for this app's bcrypt password verification and hashing. Paid Workers provide a 30-second default CPU limit.

Before deploying against a new database, run `npm run db:bootstrap` locally with `DATABASE_URL`, `ADMIN_PASSWORD`, and `STAFF_PASSWORD` configured. The database account needs the permissions required to create and update schema objects. For a database that was bootstrapped before quarterly limits became editable, run [20261206_office_quarterly_limits.sql](./database/migrations/20261206_office_quarterly_limits.sql) once.

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `EMAIL_OTP_SECRET`, and `PUBLIC_APP_URL` as Worker variables/secrets in Cloudflare. Do not commit credentials. Then build and deploy:

```powershell
npm run deploy:cloudflare
```

## Security and backup controls

After the schema and stored procedures are installed, configure database-level accounts and grants:

```powershell
npm run security:configure
```

The command prompts for the root account password and for unique passwords for `cbsua_admin`, `cbsua_staff`, and `cbsua_user`. Passwords are not written to source files or `.env`. The script applies [database/security.sql](./database/security.sql), revokes the staff and end-user accounts' previous privileges, and then grants only the privileges defined for those roles.

Create a compressed full backup and keep the latest seven local daily dumps:

```powershell
npm run backup:full
```

Backups are written under `backups/daily`. Use the database account password when prompted. To archive hourly binary logs, enable MySQL binary logging, pass the server log directory, and run:

```powershell
npm run backup:binlogs -- -BinaryLogDirectory "C:\MySQL\Logs"
```

Restore a full dump into an existing or newly created database:

```powershell
npm run backup:restore -- -FullBackup "C:\path\to\backups\daily\cbsua_supply_office_20261207_230000.sql.gz"
```

The restore command recreates the target database, decompresses the dump in a temporary file, and imports it. Verify application login, table counts, procedures, inventory balances, and recent transactions after every restore. Point-in-time recovery also requires the complete binary-log sequence from the full dump timestamp through the desired recovery time.

The Worker opens a MySQL connection for each API request; Hyperdrive manages the database-side connection pool. Its API and frontend share the same origin, preserving the app's session cookies and same-origin request checks.
