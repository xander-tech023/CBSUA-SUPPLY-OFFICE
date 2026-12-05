-- Active: 1795763693130@@127.0.0.1@3306@cbsua_supply_office
# CBSUA Supply Office Inventory Management System

## Database setup

MySQL Workbench is a client; make sure its configured MySQL Server is running. In your screenshot, Workbench connects to the MySQL Server running on this same computer. The app connects to that server over IPv4 loopback at `127.0.0.1:3306` and uses the existing `cbsua_supply_office` database. Using the loopback address avoids the server rejecting the computer-name connection. The API creates any missing tables and preserves existing tables and rows; it does not import browser-local records or accounts.

For the easiest local setup, install dependencies once, then run the launcher from the repository root:

```text
npm install
npm --prefix vite-cbsua_supply_office install
npm run start:local
```

The launcher builds the frontend, prompts for the MySQL username and password without saving them to project files, tests the database login, and starts the API only after the database is ready. If the existing database has no initialized admin or staff password, it securely prompts you to set one. The application and REST API are served from the same origin at `http://127.0.0.1:3001/`. Press Enter at the MySQL password prompt only if that account has no password.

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
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

To open the app on another device on the same trusted Wi-Fi/LAN, use the LAN URL printed by the launcher (for example, `http://192.168.1.20:3001/`). Sign in separately on each device; inventory and transactions are read from the same MySQL database through the REST API. If Windows Firewall prompts, allow access on a private network. Do not expose the development server or an unencrypted HTTP deployment to the public internet.

The REST API uses relative `/api` URLs, so the browser talks to the same host serving the UI; no device needs to connect to `localhost` on another device. Build the frontend with `npm run build` from `vite-cbsua_supply_office`; the API serves the built files from `vite-cbsua_supply_office/dist`. For deployment beyond the local network, use a domain with HTTPS, set `PUBLIC_APP_URL` to the externally reachable application base URL, and set `TRUST_PROXY=1` only when HTTPS is terminated by a trusted reverse proxy.

If login reports that the web server returned an error instead of a REST API response, make sure the API is running and open the URL printed by `npm run start:local` (normally `http://127.0.0.1:3001/`). Opening the UI directly through XAMPP/Apache or Vite without a running API does not connect it to the database. For Vite development, start `npm run api` from the repository root in a separate terminal with the database environment variables configured.

The database stores users, inventory items, categories, suppliers, requests, receipts, issuances, stock movements, request status history, password reset requests, annual item request budgets, and office item allocations. Administrators and staff can set a campus-wide annual budget for an item and assign part of it to each office—for example, a 700-box campus budget can include a 40-box annual allocation for Auxiliary, split into 10 boxes per quarter. Staff can also review stock requests and password reset requests. Requests are checked against both the office's quarterly and annual allocation. Pending, approved, and issued requests count; rejected and cancelled requests do not. Office dashboards show allocation and usage.

Inventory is marked low stock when its on-hand quantity is at or below 25% of its starting quantity. Existing items are migrated using their earliest recorded opening movement when available; otherwise, their current quantity becomes the baseline. If an item has no starting quantity, its first receipt initializes the baseline. Later receipts do not change it.

Run `npm run seed:sample-allocations` from the repository root to add one-time sample allocations from current inventory. It distributes eligible items evenly across all configured offices, only seeds items with enough stock for at least one unit per office per quarter, and skips items with existing budgets, allocations, or active requests. These are real request limits for the current year, not display-only examples.

End-users can edit the item, classification, quantity, and remarks on their own pending requests for their office; reviewed requests cannot be edited. Receipt and issuance stock changes, request edits, approvals/cancellations, and generated references are handled by database transactions. Fund Cluster, P.O. No., and IAR No. sequences continue across months and restart each year.

Administrators, staff, and end users can update their own name and username in Settings after confirming their current password. They can change their own password after verifying both their current password and registered institutional email. If they cannot sign in, password reset requests require administrator or staff approval and verification through the registered institutional email before the new password can be set. Delivery attachments are not uploaded; only the selected filename is stored.

The Stock Requests page exports its currently filtered rows as CSV. Issue Supplies can print official forms and export one printable QR label for a selected issued Semi-expendable (ICS) or Fixed Asset (PAR) through the browser's print dialog; choose **Save as PDF** to create a PDF. Status messages appear as floating notifications.

The dashboard includes a 30-day item demand/supply line graph and an **Export Daily Report** action on the stock movement chart. The report opens a print-ready daily movement summary with the supplied CBSUA form header; choose **Save as PDF** in the print dialog to save a copy.

The dashboard can request a mobile scanner link from the API. When the app is opened on this computer through `localhost`, the API uses the computer's LAN IPv4 address in the scanner link; connect the phone to the same Wi-Fi and allow the app's port through Windows Firewall. To scan over a different network, deploy the app at a publicly reachable HTTPS address and set `PUBLIC_APP_URL` in `.env` to that base URL; the phone must be able to reach that host. QR labels contain a self-contained snapshot of eligible asset details, not holder or employee information; anyone with a QR link can view that snapshot. The scanner can read a label from another host without redirecting to that host once the scanner page is open. Regenerate labels after item details, network addresses, or `PUBLIC_APP_URL` change. Camera scanning requires a secure HTTPS origin on mobile devices.

Tailwind CSS and optional page integrations are loaded from their CDNs and require an internet connection. The mobile QR scanner and QR label generator are bundled with the app and do not depend on a third-party scanner CDN.
