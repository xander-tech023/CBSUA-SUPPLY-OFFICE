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

The launcher prompts for the MySQL username and password without saving them to project files. It tests the database login and prints the MySQL error if that check fails. If the existing database has no initialized admin or staff password, it securely prompts you to set one before starting the API. It then checks `/api/health` before starting Vite. The app opens at `http://127.0.0.1:5173/`. Press Enter at the MySQL password prompt only if that account has no password.

The API also supports manual configuration with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. For an intentionally blank MySQL password, set `DB_PASSWORD_CONFIGURED=1` as well. When setting up a new database without existing admin or staff accounts, configure `ADMIN_PASSWORD` and `STAFF_PASSWORD` as strong, unique 12-64 character passwords containing at least one letter and number. Existing hashed account passwords are left unchanged. The API hashes passwords and stores only hashed, expiring session tokens. The browser does not keep business records, account credentials, or sessions in local storage.

## Run the application

The launcher starts both the API and the Vite app. To run them manually instead, start the API from the repository root and Vite from `vite-cbsua_supply_office` in separate terminals after setting the database environment variables.

```powershell
npm run api
```

```powershell
cd vite-cbsua_supply_office
npm install
npm run dev -- --host 0.0.0.0
```

Vite proxies `/api` requests to `http://127.0.0.1:3001`. Build the frontend with `npm run build` from `vite-cbsua_supply_office`; the API serves the built files from `vite-cbsua_supply_office/dist`. Set `PUBLIC_APP_URL` to the public application base URL when deploying behind a domain or path prefix. Set `TRUST_PROXY=1` when HTTPS is terminated by a trusted reverse proxy.

The database stores users, inventory items, categories, suppliers, requests, receipts, issuances, stock movements, request status history, password reset requests, annual item request budgets, and office item allocations. Administrators can set a campus-wide annual budget for an item and assign part of it to each office—for example, a 700-box campus budget can include a 40-box annual allocation for Auxiliary, split into 10 boxes per quarter. Requests are checked against both the office's quarterly and annual allocation. Pending, approved, and issued requests count; rejected and cancelled requests do not. Office dashboards show allocation and usage, and staff can view the limits on the Offices page. Only administrators can change allocations.

Run `npm run seed:sample-allocations` from the repository root to add one-time sample allocations from current inventory. It distributes eligible items evenly across all configured offices, only seeds items with enough stock for at least one unit per office per quarter, and skips items with existing budgets, allocations, or active requests. These are real request limits for the current year, not display-only examples.

End-users can edit the item, classification, quantity, and remarks on their own pending requests for their office; reviewed requests cannot be edited. Receipt and issuance stock changes, request edits, approvals/cancellations, and generated references are handled by database transactions. Fund Cluster, P.O. No., and IAR No. sequences continue across months and restart each year.

Password reset requests are stored in the database and require administrator approval. Delivery attachments are not uploaded; only the selected filename is stored.

The Stock Requests page exports its currently filtered rows as CSV. Issue Supplies can print official forms and export one printable QR label for a selected issued Semi-expendable (ICS) or Fixed Asset (PAR) through the browser's print dialog; choose **Save as PDF** to create a PDF. Status messages appear as floating notifications.

Admin, staff, and end-user home pages can request a mobile scanner link from the API. When the app is opened on this computer through `localhost`, the API uses the computer's LAN IPv4 address in the scanner link; connect the phone to the same Wi-Fi and allow the app's port through Windows Firewall. Set `PUBLIC_APP_URL` to a phone-accessible URL when using a domain or another network. QR labels contain a self-contained snapshot of eligible asset details, not holder or employee information; anyone with a QR link can view that snapshot. Regenerate labels after item details, network addresses, or `PUBLIC_APP_URL` change. Camera scanning requires a secure HTTPS origin on mobile devices.

Tailwind CSS and optional page integrations are loaded from their CDNs and require an internet connection.
