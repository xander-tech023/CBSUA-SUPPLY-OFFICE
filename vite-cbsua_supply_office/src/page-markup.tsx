export const pageDocuments: Record<string, string> = {
  "asset_scanner.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Asset Scanner — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
</head>
<body class="scanner-page">
  <main class="scanner-shell">
    <header class="scanner-header">
      <div class="scanner-brand">
        <img src="../Image/logo.png" alt="CBSUA logo" class="scanner-logo" />
        <div>
          <p class="scanner-brand-name">CBSUA Supply Office</p>
          <p class="scanner-campus-name">Sipocot Campus</p>
        </div>
      </div>
      <h1 class="scanner-title">Asset scanner</h1>
      <p class="scanner-description">Scan a Semi-Expendable or Fixed Asset QR code to view the recorded item details.</p>
    </header>

    <p id="scannerStatus" class="scanner-status" role="status" aria-live="polite">
      Loading the CBSUA asset scanner...
    </p>

    <section id="assetDetails" class="scanner-panel hidden" aria-labelledby="assetName">
      <div class="scanner-asset-heading">
        <p id="assetDocumentType" class="scanner-document-type"></p>
        <h2 id="assetName" class="scanner-asset-name"></h2>
        <p id="assetCode" class="scanner-asset-code"></p>
      </div>
      <dl id="assetDetailList" class="scanner-details"></dl>
      <button id="scanAnotherAsset" type="button" class="scanner-button">
        Scan another asset
      </button>
    </section>

    <section id="cameraPanel" class="scanner-panel hidden" aria-label="Camera scanner">
      <div id="qrReader"></div>
    </section>
  </main>
  <script type="module" src="../Javascript/asset-scanner.ts"></script>
</body>
</html>
`,

  "dashboard.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/dashboard.ts"></script>
  <script type="module" src="../Javascript/scanner-link.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <!-- Top Bar -->
      <div class="flex justify-between items-center mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Dashboard</h4>
          <h2 class="text-2xl font-bold mt-1">Dashboard</h2>
          <p class="text-cbsua-muted text-sm">Monitor campus stock, attend to requests, and keep every movement accountable.</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="relative">
            <button type="button" class="relative p-2 border border-cbsua-border rounded-lg hover:bg-gray-50" id="notificationToggle" aria-label="Notifications" aria-controls="notificationPanel" aria-expanded="false">
              <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span id="notificationBadge" class="hidden absolute -right-1 -top-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center" aria-hidden="true">0</span>
            </button>
            <section id="notificationPanel" class="hidden absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-cbsua-border bg-white shadow-xl" aria-labelledby="notificationHeading">
              <div class="flex items-center justify-between border-b border-cbsua-border px-4 py-3">
                <h3 id="notificationHeading" class="font-semibold">Notifications</h3>
                <span id="notificationSummary" class="text-xs text-cbsua-muted">No active alerts</span>
              </div>
              <div id="notificationList" class="max-h-96 overflow-y-auto" aria-live="polite"></div>
            </section>
          </div>
          <button type="button" class="p-2 border border-cbsua-border rounded-lg hover:bg-gray-50" id="themeToggle" aria-label="Change appearance"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div class="relative">
            <button type="button" class="grid h-10 w-10 place-items-center rounded-full bg-cbsua-primary text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cbsua-primary focus-visible:ring-offset-2" data-profile-avatar data-open-profile aria-label="Open profile" aria-haspopup="dialog" aria-controls="profileDropdown" aria-expanded="false">
              RR
            </button>
            <section id="profileDropdown" class="hidden absolute right-0 top-full z-50 mt-2 max-h-[80vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-cbsua-border bg-white p-5 text-left text-gray-900 shadow-xl dark:bg-gray-800 dark:text-gray-100" role="dialog" aria-label="Account profile" tabindex="-1" hidden></section>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-wrap justify-between items-center gap-3 mb-6">
        <p class="text-cbsua-muted text-sm">16 October 2026 — Friday</p>
        <div class="flex flex-wrap justify-end gap-3">
          <button type="button" data-share-asset-scanner class="px-4 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50">
            Share mobile scanner
          </button>
          <button class="px-4 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50">
            + New request
          </button>
          <button class="px-4 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700">
            Receive stock
          </button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 dashboard-metrics" aria-busy="true">
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Catalog items</p>
          <p class="text-3xl font-bold mt-1" aria-label="Loading catalog items"><span class="dashboard-skeleton dashboard-skeleton-value" aria-hidden="true"></span></p>
          <p class="text-xs text-cbsua-muted mt-1" aria-label="Loading stock summary"><span class="dashboard-skeleton dashboard-skeleton-detail" aria-hidden="true"></span></p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Pending requests</p>
          <p class="text-3xl font-bold mt-1" aria-label="Loading pending requests"><span class="dashboard-skeleton dashboard-skeleton-value" aria-hidden="true"></span></p>
          <p class="text-xs text-cbsua-muted mt-1" aria-label="Loading request summary"><span class="dashboard-skeleton dashboard-skeleton-detail" aria-hidden="true"></span></p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Low-stock alerts</p>
          <p class="text-3xl font-bold mt-1" aria-label="Loading low-stock alerts"><span class="dashboard-skeleton dashboard-skeleton-value" aria-hidden="true"></span></p>
          <p class="text-xs text-cbsua-muted mt-1" aria-label="Loading stock alerts"><span class="dashboard-skeleton dashboard-skeleton-detail" aria-hidden="true"></span></p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Expiring within 45 days</p>
          <p class="text-3xl font-bold mt-1" aria-label="Loading expiring items"><span class="dashboard-skeleton dashboard-skeleton-value" aria-hidden="true"></span></p>
          <p class="text-xs text-cbsua-muted mt-1" aria-label="Loading expiry summary"><span class="dashboard-skeleton dashboard-skeleton-detail" aria-hidden="true"></span></p>
        </div>
      </div>

      <!-- Charts & Attention Section -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div class="lg:col-span-2 stat-card">
          <div class="flex justify-between items-center mb-4">
            <div>
              <h5 class="font-semibold">Stock movement</h5>
              <p class="text-xs text-cbsua-muted">Transaction counts · 10–16 October 2026</p>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" id="exportDailyReport" class="rounded-lg border border-cbsua-border px-3 py-2 text-sm font-medium hover:bg-gray-50" hidden>Export Daily Report</button>
              <a href="#transactions" class="text-cbsua-primary text-sm hover:underline">View history →</a>
            </div>
          </div>
          <div class="flex gap-4 mb-4 text-sm">
            <span><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8] inline-block" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Received <strong class="text-lg">12</strong></span>
            <span><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8] inline-block" aria-hidden="true"><path d="M12 20V12m0 0-3.5 3.5M12 12l3.5 3.5M5 6.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Issued <strong class="text-lg">18</strong></span>
          </div>
          <div>
            <canvas id="stockChart" height="200"></canvas>
          </div>
        </div>

        <div class="stat-card">
          <h5 class="font-semibold mb-4">Low stock items</h5>
          <div id="dashboardAttentionBody" class="space-y-2" aria-live="polite">
            <p class="py-3 text-sm text-cbsua-muted">Loading stock alerts...</p>
          </div>
        </div>
      </div>

      <section class="stat-card mb-6" id="demandMovementCard">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 class="text-lg font-semibold">Item demand and supply movement</h3>
            <p id="dashboardMovementDescription" class="text-xs text-cbsua-muted">Requested, issued, and received quantities · last 30 days</p>
          </div>
          <label class="flex items-center gap-2 text-sm">
            <span class="text-cbsua-muted">Item</span>
            <select id="dashboardMovementItem" class="max-w-56 rounded-lg border border-cbsua-border bg-white px-3 py-2" aria-label="Select item for demand and supply movement"></select>
          </label>
        </div>
        <div class="mb-4 flex flex-wrap gap-4 text-sm">
          <span>Requested <strong id="dashboardRequestedTotal" class="text-lg">0</strong></span>
          <span>Issued <strong id="dashboardIssuedTotal" class="text-lg">0</strong></span>
          <span>Received <strong id="dashboardReceivedTotal" class="text-lg">0</strong></span>
        </div>
        <canvas id="dashboardMovementChart" height="220"></canvas>
      </section>

      <!-- Recent Transactions -->
      <div class="stat-card" id="transactions">
        <div class="flex justify-between items-center mb-4">
          <div>
            <h5 class="font-semibold">Recent transactions</h5>
            <p class="text-xs text-cbsua-muted">Traceable receiving and issuance records</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-cbsua-muted border-b border-cbsua-border">
                <th class="pb-3 font-medium">Reference / Date</th>
                <th class="pb-3 font-medium">Item</th>
                <th class="pb-3 font-medium">Movement</th>
                <th class="pb-3 font-medium">Office / Supplier</th>
                <th class="pb-3 font-medium">Recipient / Staff</th>
              </tr>
            </thead>
            <tbody>
              <tr class="border-b border-cbsua-border/50">
                <td class="py-3">
                  <p class="font-medium">RCV-2026-026</p>
                  <p class="text-xs text-cbsua-muted">16 Oct · 09:30</p>
                </td>
                <td class="py-3">ITM-002 — Bond paper, letter</td>
                <td class="py-3"><span class="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-medium">Received +100</span></td>
                <td class="py-3">Bicol Office Depot</td>
                <td class="py-3">Received by R. Rivera</td>
              </tr>
              <tr class="border-b border-cbsua-border/50">
                <td class="py-3">
                  <p class="font-medium">ISS-2026-029</p>
                  <p class="text-xs text-cbsua-muted">16 Oct · 14:20</p>
                </td>
                <td class="py-3">ITM-003 — Ballpen per pack</td>
                <td class="py-3"><span class="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium">Issued -10</span></td>
                <td class="py-3">Registrar's Office</td>
                <td class="py-3">Marco Reyes / R. Rivera</td>
              </tr>
              <tr>
                <td class="py-3">
                  <p class="font-medium">ISS-2026-028</p>
                  <p class="text-xs text-cbsua-muted">14 Oct · 10:30</p>
                </td>
                <td class="py-3">ITM-006 — Document folder</td>
                <td class="py-3"><span class="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium">Issued -20</span></td>
                <td class="py-3">Accounting Office</td>
                <td class="py-3">Leo Ramos / R. Rivera</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex justify-between items-center bg-cbsua-light p-3 rounded-lg">
          <p class="text-sm">3 requests are waiting for review.</p>
          <button class="px-4 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700">
            Review requests →
          </button>
        </div>
      </div>
    </main>
  </div>

</body>
</html>`,

  "end_user_dashboard.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Dashboard — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/end-user-dashboard.ts"></script>
</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">End User Workspace</p>
        <p class="text-white/70 text-sm mb-6">Supply requests and office stock</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="end_user_dashboard.html?view=dashboard" class="sidebar-link active" data-end-user-nav="dashboard" aria-current="page">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> My Dashboard
        </a>
        <a href="end_user_dashboard.html?view=items" class="sidebar-link" data-end-user-nav="items">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16M7 5h.01M7 12h.01M7 19h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Available Items
        </a>
        <a href="end_user_dashboard.html?view=requests" class="sidebar-link" data-end-user-nav="requests">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M8 5h11M8 12h11M8 19h11M4 5h.01M4 12h.01M4 19h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Request History
        </a>
      </nav>

      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings>
          <svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings
        </button>
        <button type="button" class="sidebar-link" data-open-help>
          <svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?
        </button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm" data-end-user-breadcrumb>End User Workspace / Dashboard</h4>
          <h2 class="text-2xl font-bold mt-1" data-end-user-page-title>My Dashboard</h2>
          <p class="text-cbsua-muted text-sm" data-end-user-page-description>Track your office's requests and allocations.</p>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-3">
          <div class="flex items-center gap-3" data-end-user-dashboard-controls>
            <div class="relative">
              <button type="button" class="relative p-2 border border-cbsua-border rounded-lg hover:bg-gray-50" id="userNotificationToggle" aria-label="Request notifications" aria-controls="userNotificationPanel" aria-expanded="false">
                <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span id="userNotificationBadge" class="hidden absolute -right-1 -top-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center" aria-hidden="true">0</span>
              </button>
              <section id="userNotificationPanel" class="hidden absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-cbsua-border bg-white shadow-xl" aria-labelledby="userNotificationHeading">
                <div class="flex items-center justify-between border-b border-cbsua-border px-4 py-3">
                  <div>
                    <h3 id="userNotificationHeading" class="font-semibold">Request updates</h3>
                    <span id="userNotificationSummary" class="text-xs text-cbsua-muted">No new updates</span>
                  </div>
                  <button type="button" id="markNotificationsRead" class="text-xs font-medium text-cbsua-primary hover:underline" disabled>Mark all read</button>
                </div>
                <div id="userNotificationList" class="max-h-96 overflow-y-auto" aria-live="polite"></div>
              </section>
            </div>
            <button type="button" class="p-2 border border-cbsua-border rounded-lg hover:bg-gray-50" id="themeToggle" aria-label="Change appearance"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
          <div class="relative">
            <button type="button" class="grid h-10 w-10 place-items-center rounded-full bg-cbsua-primary text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cbsua-primary focus-visible:ring-offset-2" data-profile-avatar data-open-profile aria-label="Open profile" aria-haspopup="dialog" aria-controls="profileDropdown" aria-expanded="false">
              EU
            </button>
            <section id="profileDropdown" class="hidden absolute right-0 top-full z-50 mt-2 max-h-[80vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-cbsua-border bg-white p-5 text-left text-gray-900 shadow-xl dark:bg-gray-800 dark:text-gray-100" role="dialog" aria-label="Account profile" tabindex="-1" hidden></section>
          </div>
          <div class="sr-only">
            <p id="userName">End User</p>
            <p id="userOffice">Office</p>
          </div>
        </div>
      </div>

      <div data-end-user-view-section="dashboard">
      <section class="stat-card mb-6 border-l-4 border-cbsua-gold">
        <p class="text-sm text-cbsua-muted">Signed in as</p>
        <p class="mt-1 text-lg font-semibold" id="officeGreeting">Loading your office...</p>
        <p class="mt-1 text-sm text-cbsua-muted">Your requests are sent to the Supply Office for review. Request remarks are shared with the administrator.</p>
      </section>

      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6" aria-label="Request summary">
        <article class="stat-card">
          <p class="text-sm text-cbsua-muted">My requests</p>
          <p class="mt-1 text-3xl font-bold" id="myRequestCount">0</p>
        </article>
        <article class="stat-card">
          <p class="text-sm text-cbsua-muted">Pending review</p>
          <p class="mt-1 text-3xl font-bold text-amber-600" id="pendingRequestCount">0</p>
        </article>
        <article class="stat-card">
          <p class="text-sm text-cbsua-muted">Approved</p>
          <p class="mt-1 text-3xl font-bold text-green-700" id="approvedRequestCount">0</p>
        </article>
        <article class="stat-card">
          <p class="text-sm text-cbsua-muted">Issued</p>
          <p class="mt-1 text-3xl font-bold text-blue-700" id="issuedRequestCount">0</p>
        </article>
      </section>

      <section id="officeItemAllocations" class="stat-card mb-6">
        <div class="mb-4">
          <h3 class="text-lg font-semibold">My office item allocations</h3>
          <p class="text-sm text-cbsua-muted">Annual item allocations are divided as evenly as possible across four quarters. Pending, approved, and issued requests count toward usage.</p>
        </div>
        <div id="officeItemAllocationList" class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-live="polite"></div>
      </section>
      </div>

      <section id="availableItems" class="stat-card mb-6" data-end-user-view-section="items">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 class="text-lg font-semibold">Available items</h3>
            <p class="text-sm text-cbsua-muted">Choose an item currently in stock to start a request. Amber status marks low stock.</p>
          </div>
          <button type="button" data-open-modal class="rounded-lg bg-cbsua-primary px-4 py-2 text-sm font-medium text-white hover:bg-green-700">+ New stock request</button>
        </div>
        <div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <input id="availableItemSearch" type="search" class="form-input w-full border border-black" placeholder="Search by item name or ID" autocomplete="off" aria-label="Search items">
          </div>
          <div>
            <select id="availableItemCategory" class="form-input w-full border border-black" aria-label="Category">
              <option value="">All categories</option>
            </select>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[900px] text-sm">
            <thead>
              <tr class="border-b border-cbsua-border text-left text-cbsua-muted">
                <th scope="col" class="pb-3 pr-4 font-medium">Item ID</th>
                <th scope="col" class="pb-3 pr-4 font-medium">Item</th>
                <th scope="col" class="pb-3 pr-4 font-medium">Category</th>
                <th scope="col" class="pb-3 pr-4 font-medium">In stock</th>
                <th scope="col" class="pb-3 pr-4 font-medium">Requestable this quarter</th>
                <th scope="col" class="pb-3 pr-4 text-center font-medium">Status</th>
                <th scope="col" class="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody id="availableItemList" aria-live="polite"></tbody>
          </table>
        </div>
        <nav id="availableItemPagination" class="mt-4 flex flex-col gap-3 border-t border-cbsua-border pt-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Available item pages" aria-live="polite"></nav>
      </section>

      <section id="myRequests" class="stat-card" data-end-user-view-section="requests">
        <div class="mb-4">
          <h3 class="text-lg font-semibold">My request history</h3>
          <p class="text-sm text-cbsua-muted">Review your requests and edit or cancel any that are still pending.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[900px] table-fixed text-sm">
            <thead>
              <tr class="border-b border-cbsua-border text-left text-cbsua-muted">
                <th class="w-[17%] pb-3 pr-4 font-medium">Request / Date</th>
                <th class="w-[25%] pb-3 pr-4 font-medium">Item / Quantity</th>
                <th class="w-[16%] pb-3 pr-4 font-medium">Status</th>
                <th class="w-[21%] pb-3 pr-4 font-medium">Action</th>
                <th class="w-[21%] pb-3 font-medium">Purpose / Remarks</th>
              </tr>
            </thead>
            <tbody id="myRequestList"></tbody>
          </table>
        </div>
        <nav id="requestHistoryPagination" class="mt-4 flex flex-col gap-3 border-t border-cbsua-border pt-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Request history pages" aria-live="polite"></nav>
      </section>
    </main>
  </div>

  <div id="requestModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 hidden">
    <div class="m-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h3 class="text-xl font-bold" data-request-dialog-title data-default-title="Create a stock request">Create a stock request</h3>
          <p class="mt-1 text-sm text-cbsua-muted">Your office details will be included with the request.</p>
        </div>
        <button type="button" data-close-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
    <section data-request-classification-step aria-labelledby="requestClassificationTitle">
      <h4 id="requestClassificationTitle" class="font-semibold">Choose a Supply Classification</h4>
      <p class="mb-4 mt-1 text-sm text-cbsua-muted">Select the classification to open its matching request form.</p>
      <div class="grid gap-3 sm:grid-cols-3">
        <button type="button" data-select-supply-classification="consumable" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Consumable</span>
          <span class="mt-1 block text-sm text-cbsua-muted">RIS · Requisition and Issue Slip</span>
        </button>
        <button type="button" data-select-supply-classification="semi-expendable" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Semi-expendable</span>
          <span class="mt-1 block text-sm text-cbsua-muted">ICS · Inventory Custodian Slip</span>
        </button>
        <button type="button" data-select-supply-classification="fixed-asset" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Fixed Asset</span>
          <span class="mt-1 block text-sm text-cbsua-muted">PAR · Property Acknowledgment Receipt</span>
        </button>
      </div>
      <div class="mt-4 flex justify-end">
        <button type="button" data-close-modal class="rounded-lg border border-cbsua-border px-4 py-2 font-medium hover:bg-gray-50">Cancel</button>
      </div>
    </section>
    <form id="requestForm" class="space-y-5" hidden>
      <div>
        <label class="mb-2 block font-medium" for="requestId">Request ID</label>
        <input id="requestId" name="requestId" type="text" class="w-full rounded-lg border border-cbsua-border bg-gray-50 px-4 py-2.5" readonly />
      </div>
      <input id="requestDate" name="requestDate" type="hidden" value="" />
      <input id="requestSupplyClassification" name="supplyClassification" type="hidden" />
      <input id="requestFormDocumentType" name="documentType" type="hidden" />
      <div class="flex items-center justify-between gap-3 rounded-lg bg-cbsua-pale p-3" role="status" aria-live="polite">
        <p data-request-form-summary class="font-medium"></p>
        <button type="button" data-change-supply-classification class="shrink-0 text-sm font-medium text-cbsua-primary hover:underline">Change</button>
      </div>
      <p class="text-sm text-cbsua-muted">Fund Cluster, P.O. No., and IAR Number are generated on submission and shown in the saved request.</p>
        <div>
          <label class="mb-2 block font-medium" for="requestOffice">Requesting office</label>
          <input id="requestOffice" type="text" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" readonly />
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-2 block font-medium" for="requestRecipient">Requesting employee</label>
            <input id="requestRecipient" type="text" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" readonly />
          </div>
          <div>
            <label class="mb-2 block font-medium" for="requestEmployeeId">Employee ID</label>
            <input id="requestEmployeeId" type="text" minlength="3" maxlength="24" pattern="[A-Za-z0-9\\-]+" autocomplete="off" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" placeholder="Enter employee ID" required />
          </div>
        </div>
        <div>
          <label class="mb-2 block font-medium" for="requestItem">Available item *</label>
          <select id="requestItem" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required></select>
        </div>
        <div>
          <label class="mb-2 block font-medium" for="requestQuantity">Requested quantity *</label>
          <input id="requestQuantity" type="number" min="1" step="1" value="1" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required />
          <p data-quarterly-request-limit class="mt-1 text-xs text-cbsua-muted" aria-live="polite">Quarterly request limits are assigned by the administrator for each office and item.</p>
        </div>
        <div>
          <label class="mb-2 block font-medium" for="requestRemarks">Purpose / Remarks</label>
          <textarea id="requestRemarks" rows="3" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" placeholder="Explain what the supplies are needed for or add a note for the administrator."></textarea>
        </div>
        <div data-request-classification-fields="semi-expendable" hidden>
          <div class="space-y-4 rounded-lg border border-cbsua-border p-4">
            <h4 class="font-semibold">ICS form details</h4>
            <div>
              <label class="mb-2 block font-medium" for="requestIcsSpecifications">Item specifications *</label>
              <textarea id="requestIcsSpecifications" rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="semi-expendable" placeholder="Describe the item and its identifying features"></textarea>
            </div>
            <input id="requestIcsPurchaseOrderNumber" type="hidden" />
            <input id="requestIcsPurchaseOrderDate" type="hidden" />
            <input id="requestIcsIarNumber" type="hidden" />
            <input id="requestIcsIarDate" type="hidden" />
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-2 block font-medium" for="requestUsefulLife">Estimated useful life (years) *</label>
                <input id="requestUsefulLife" type="number" min="1" step="0.5" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="semi-expendable" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsUnitCost">Unit cost</label>
                <input id="requestIcsUnitCost" type="number" min="0" step="0.01" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsSupplier">Supplier</label>
                <select id="requestIcsSupplier" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5">
                  <option value="">Choose a supplier</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsDeliveryReceiptDate">DR Date</label>
                <input id="requestIcsDeliveryReceiptDate" type="date" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
            </div>
            <p class="text-xs text-cbsua-muted">Unit cost is used to calculate the total cost on the ICS.</p>
          </div>
        </div>
        <div data-request-classification-fields="fixed-asset" hidden>
          <div class="space-y-4 rounded-lg border border-cbsua-border p-4">
            <h4 class="font-semibold">PAR form details</h4>
            <div>
              <label class="mb-2 block font-medium" for="requestSpecifications">Description *</label>
              <textarea id="requestSpecifications" rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="fixed-asset" placeholder="Describe the property for the PAR"></textarea>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-2 block font-medium" for="requestParPropertyNumber">Property Number</label>
                <input id="requestParPropertyNumber" type="text" maxlength="80" placeholder="Generated when submitted" readonly class="w-full rounded-lg border border-cbsua-border bg-gray-50 px-4 py-2.5" />
                <p class="mt-1 text-xs text-cbsua-muted">Assigned automatically when the request is submitted.</p>
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParDateAcquired">Date Acquired</label>
                <input id="requestParDateAcquired" type="date" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParAmount">Amount</label>
                <input id="requestParAmount" type="number" min="0" step="0.01" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParSupplier">Supplier</label>
                <select id="requestParSupplier" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5">
                  <option value="">Choose a supplier</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-modal class="rounded-lg border border-cbsua-border px-4 py-2 font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700">Submit request</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>
`,

  "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CBSUA Supply Office IMS — Log In</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
</head>

<body class="font-sans min-h-screen login-page">
  <main class="login-layout">
    <section class="login-brand-panel">
      <div class="login-brand-content">
        <div class="login-university">
          <img src="../Image/logo.png" alt="Round Central Bicol State University of Agriculture seal on a dark background: yellow and green emblem with a torch in a triangle, crossed wheat leaves, and the text 1918 in a circular border." class="login-logo" style="mix-blend-mode: darken; isolation: isolate; border-radius: 50%; clip-path: circle(50%);" />
          <div>
            <p class="login-university-name">Central Bicol State University of Agriculture</p>
            <p class="login-campus-name">Sipocot Campus</p>
          </div>
        </div>
        <p class="login-kicker">Supply Office <span aria-hidden="true">·</span> Campus Operations</p>
        <h1 class="login-title" style="font-size: clamp(1.75rem, 3vw, 3.5rem);">CBSUA SUPPLY OFFICE<br /><span>Inventory Management System</span></h1>
        <p class="login-description">
          A secure workspace for responsible inventory management, traceable issuance, and timely service across the Sipocot Campus.
        </p>
        <p class="login-brand-footer">@CBSUA as One</p>
      </div>
    </section>

    <section class="login-form-panel" aria-labelledby="loginTitle">
      <div class="login-card">
        <div id="loginHeading">
          <p class="login-card-kicker">Secure workspace</p>
          <h2 id="loginTitle" class="login-card-title">Welcome back</h2>
          <p class="login-card-description">Sign in to your Supply Office account.</p>
        </div>

        <form id="loginForm" class="login-form text-start">
          <div>
            <label class="login-label" for="username">Username</label>
            <input
              type="text" id="username" autocomplete="username"
              class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25 focus:border-cbsua-primary"
              placeholder="Enter your username" required />
          </div>

          <div>
            <label class="login-label" for="password">Password</label>
            <input type="password" id="password" autocomplete="current-password" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25 focus:border-cbsua-primary" placeholder="Enter your password" required />
          </div>

          <div class="login-options">
            <label class="login-remember">
              <input type="checkbox" id="rememberMe" checked class="accent-cbsua-primary" />
              Remember me
            </label>
            <button type="button" id="showResetPassword" class="login-link">
              Change password
            </button>
          </div>

          <p class="hidden text-red-600 text-sm" id="loginErr" role="alert"></p>
          <button type="submit" class="login-submit">
            Sign in
          </button>
          <button type="button" id="showRegistration" class="login-register">
            Create an account
          </button>
          <p class="login-copyright">
             © 2026 Camara, Marcaida, San Juan. All rights reserved.
          </p>
          <p class="mt-2 text-center text-xs text-cbsua-muted">
            <a class="underline hover:text-cbsua-primary" href="/src/html/privacy.html">Privacy Policy</a>
            <span aria-hidden="true"> · </span>
            <a class="underline hover:text-cbsua-primary" href="/src/html/terms.html">Terms</a>
          </p>
        </form>

        <form id="registrationForm" class="login-form text-start hidden" novalidate>
          <div aria-hidden="true" style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden">
            <label for="registrationWebsite">Leave this field empty</label>
            <input id="registrationWebsite" name="website" type="text" tabindex="-1" autocomplete="off" />
          </div>
          <div>
            <h2 class="text-2xl font-bold mb-2">Create Account</h2>
            <p class="text-cbsua-muted mb-1">Register an account for your campus office.</p>
          </div>

          <div>
            <label class="block font-medium mb-2" for="registerOffice">Office *</label>
            <select id="registerOffice" name="office" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" required>
              <option value="">Select your office</option>
              <option>Accounting Office</option>
              <option>Admission Office</option>
              <option>Alumni Office</option>
              <option>Auxiliary Office</option>
              <option>Budget Office</option>
              <option>Bids and Awards Committee Office</option>
              <option>Business Affairs Unit</option>
              <option>Campus PIO</option>
              <option>Cashier's Office</option>
              <option>College of Engineering</option>
              <option>College of Information Technology</option>
              <option>Clinic / Infirmary</option>
              <option>College of Criminology</option>
              <option>College of Education</option>
              <option>Commission on Audit</option>
              <option>College of Industrial Technology</option>
              <option>Curriculum and Instruction Division</option>
              <option>Disaster Risk Readiness Management Office</option>
              <option>Environmental Science and Agroforestry Program</option>
              <option>Extension Services Unit</option>
              <option>Gender and Development Office</option>
              <option>General Administration and Support Services</option>
              <option>Guidance and Counseling Unit</option>
              <option>Human Resource Management Office</option>
              <option>Informations and Communications Technology Office</option>
              <option>Industry Linkages and Development Office</option>
              <option>Institutional Planning and Development Office</option>
              <option>Library</option>
              <option>Motorpool</option>
              <option>Office of Campus Administrator</option>
              <option>Office of the Student Affairs and Services</option>
              <option>Physical Plant and Development Office</option>
              <option>Publication Office</option>
              <option>Quality Assurance Office</option>
              <option>Reading Center</option>
              <option>Record's Office</option>
              <option>Registrar's Office</option>
              <option>Research and Development Center</option>
              <option>ROTC / NSTP Office</option>
              <option>Sentro ng Wika, Kultura at Sining</option>
              <option>Supply Office</option>
              <option>UMIS</option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-medium mb-2" for="firstName">First name *</label>
              <input type="text" id="firstName" name="firstName" autocomplete="given-name" minlength="2" maxlength="40" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="First name" required />
            </div>
            <div>
              <label class="block font-medium mb-2" for="middleName">Middle name</label>
              <input type="text" id="middleName" name="middleName" autocomplete="additional-name" maxlength="40" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Middle name (optional)" />
            </div>
          </div>

          <div>
            <label class="block font-medium mb-2" for="surname">Surname *</label>
            <input type="text" id="surname" name="surname" autocomplete="family-name" minlength="2" maxlength="40" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Surname" required />
          </div>

          <div>
            <label class="block font-medium mb-2" for="registerEmployeeId">Employee ID *</label>
            <input type="text" id="registerEmployeeId" name="employeeId" autocomplete="off" maxlength="24" pattern="[A-Za-z0-9\\-]{2,24}" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Employee ID" required />
          </div>

          <div>
            <label class="block font-medium mb-2" for="registerPosition">Employee Position *</label>
            <select id="registerPosition" name="position" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" required>
              <option value="">Select your office first</option>
            </select>
          </div>

          <div>
            <label class="block font-medium mb-2" for="institutionalEmail">Institutional email *</label>
            <div class="flex items-center gap-2">
              <input type="email" id="institutionalEmail" name="email" autocomplete="email" maxlength="254" class="min-w-0 flex-1 px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="name@cbsua.edu.ph" required />
              <span id="institutionalEmailVerifiedMark" class="hidden shrink-0 text-blue-600" role="status" aria-label="Email verified" title="Email verified">
                <svg viewBox="0 0 24 24" class="h-6 w-6 fill-current" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.1 14.2-4-4 1.4-1.4 2.6 2.6 5-5 1.4 1.4-6.4 6.4Z"/></svg>
              </span>
            </div>
            <p id="institutionalEmailFeedback" class="text-cbsua-muted text-xs mt-1" aria-live="polite">Use your @cbsua.edu.ph address and verify it with the emailed code.</p>
            <button type="button" id="sendEmailVerification" class="mt-2 rounded-lg border border-cbsua-border px-3 py-2 text-sm font-medium text-cbsua-primary hover:bg-cbsua-light disabled:cursor-not-allowed disabled:opacity-50">
              Send verification code
            </button>
            <div id="emailVerificationPanel" class="hidden mt-3 rounded-lg border border-cbsua-border bg-gray-50 p-3">
              <label class="block font-medium mb-2" for="emailVerificationCode">Email verification code *</label>
              <div class="flex flex-col gap-2 sm:flex-row">
                <input type="text" id="emailVerificationCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" class="min-w-0 flex-1 px-3 py-2 border border-cbsua-border rounded-lg" placeholder="6-digit code" />
                <button type="button" id="verifyEmailCode" class="rounded-lg bg-cbsua-primary px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Verify email</button>
              </div>
            </div>
          </div>

          <div>
            <label class="block font-medium mb-2" for="registerUsername">Username *</label>
            <input type="text" id="registerUsername" name="username" autocomplete="username" minlength="4" maxlength="30" pattern="[A-Za-z0-9._\\-]+" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Choose a username" required />
          </div>

          <div>
            <label class="block font-medium mb-2" for="registerPassword">Password *</label>
            <input type="password" id="registerPassword" name="password" autocomplete="new-password" minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*\\d).{8,64}" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="At least 8 characters with a letter and number" required />
          </div>

          <div>
            <label class="block font-medium mb-2" for="confirmPassword">Confirm password *</label>
            <input type="password" id="confirmPassword" name="confirmPassword" autocomplete="new-password" minlength="8" maxlength="64" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Re-enter your password" required />
          </div>

          <div class="rounded-lg border border-cbsua-border bg-gray-50 p-4">
            <h3 class="font-medium mb-2">
              <a class="text-cbsua-primary underline" href="/src/html/terms.html">Terms and Conditions</a>
            </h3>
            <p class="text-cbsua-muted text-sm mb-3">By creating an account, you confirm that the information provided is accurate, that you are authorized to represent the selected office, and that you will use this system only for official CBSUA supply and inventory activities. Your account information will be used to manage system access and office transactions.</p>
            <p class="text-cbsua-muted text-sm mb-3">
              Review the <a class="text-cbsua-primary underline" href="/src/html/privacy.html">Privacy Policy</a> to learn how account and transaction data are handled.
            </p>
            <label class="flex items-start gap-2 text-sm">
              <input type="checkbox" id="acceptTerms" name="acceptTerms" class="mt-1 accent-cbsua-primary" required />
              <span>I have read and agree to the Terms and Conditions. *</span>
            </label>
          </div>

          <p class="hidden text-red-600 text-sm" id="registrationErr" role="alert"></p>
          <button type="submit" class="w-full bg-cbsua-primary hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors">
            Create account
          </button>
          <button type="button" id="showLogin" class="w-full border border-cbsua-border text-cbsua-primary py-3 rounded-lg font-medium hover:bg-cbsua-light transition-colors">
            Back to log in
          </button>
        </form>

        <form id="selfServiceChangePasswordForm" class="login-form text-start hidden" novalidate>
          <div>
            <h2>Change password</h2>
            <p class="text-cbsua-muted mb-1">Verify your current password, then choose a new password for your account.</p>
          </div>
          <div>
            <label class="block font-medium mb-2" for="selfChangeUsername">Username *</label>
            <input type="text" id="selfChangeUsername" name="username" autocomplete="username" minlength="4" maxlength="30" pattern="[A-Za-z0-9._\\-]+" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Enter your username" required />
          </div>
          <div>
            <label class="block font-medium mb-2" for="currentAccountPassword">Current password *</label>
            <input type="password" id="currentAccountPassword" name="currentPassword" autocomplete="current-password" maxlength="64" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Enter your current password" required />
          </div>
          <div class="rounded-lg border border-cbsua-border bg-gray-50 p-4">
            <h3 class="font-medium mb-1">Institutional email verification *</h3>
            <p id="selfChangeEmailFeedback" class="text-cbsua-muted text-xs mb-2" aria-live="polite">Verify the institutional email registered to your account before changing your password.</p>
            <button type="button" id="sendSelfChangeEmailCode" class="rounded-lg border border-cbsua-border px-3 py-2 text-sm font-medium text-cbsua-primary hover:bg-cbsua-light disabled:cursor-not-allowed disabled:opacity-50">
              Send verification code
            </button>
            <div id="selfChangeEmailCodePanel" class="hidden mt-3">
              <label class="block font-medium mb-2" for="selfChangeEmailCode">Email verification code *</label>
              <div class="flex flex-col gap-2 sm:flex-row">
                <input type="text" id="selfChangeEmailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" class="min-w-0 flex-1 px-3 py-2 border border-cbsua-border rounded-lg" placeholder="6-digit code" />
                <button type="button" id="verifySelfChangeEmailCode" class="rounded-lg bg-cbsua-primary px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                  Verify email
                </button>
              </div>
            </div>
          </div>
          <div>
            <label class="block font-medium mb-2" for="selfServiceNewPassword">New password *</label>
            <input type="password" id="selfServiceNewPassword" name="newPassword" minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*\\d).{8,64}" autocomplete="new-password" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="At least 8 characters with a letter and number" required />
          </div>
          <div>
            <label class="block font-medium mb-2" for="confirmSelfServiceNewPassword">Confirm new password *</label>
            <input type="password" id="confirmSelfServiceNewPassword" name="confirmNewPassword" minlength="8" maxlength="64" autocomplete="new-password" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Re-enter your new password" required />
          </div>
          <p class="hidden text-red-600 text-sm" id="selfServiceChangePasswordErr" role="alert"></p>
          <button type="submit" class="login-submit">Update password</button>
          <button type="button" id="forgotCurrentPassword" class="login-link">Forgot your current password?</button>
          <button type="button" id="cancelSelfServiceChangePassword" class="login-register">Back to log in</button>
        </form>

        <form id="resetPasswordRequestForm" class="login-form text-start hidden" novalidate>
          <div>
            <h2 class="text-2xl font-bold mb-2">Request a password reset</h2>
            <p class="text-cbsua-muted mb-1">If you cannot verify your current password, submit a request for administrator approval.</p>
          </div>
          <div>
            <label class="block font-medium mb-2" for="resetUsername">Username *</label>
            <input type="text" id="resetUsername" name="username" autocomplete="username" minlength="4" maxlength="30" pattern="[A-Za-z0-9._\\-]+" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Enter account username" required />
          </div>
          <p class="hidden text-red-600 text-sm" id="resetPasswordRequestErr" role="alert"></p>
          <button type="submit" class="w-full bg-cbsua-primary hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors">
            Continue
          </button>
          <button type="button" id="cancelResetPassword" class="w-full border border-cbsua-border text-cbsua-primary py-3 rounded-lg font-medium hover:bg-cbsua-light transition-colors">
            Back to log in
          </button>
        </form>

        <form id="changePasswordForm" class="login-form text-start hidden" novalidate>
          <div>
            <h2 class="text-2xl font-bold mb-2">Change password</h2>
            <p class="text-cbsua-muted mb-1">Create a new password for <strong id="changePasswordUsername"></strong>.</p>
          </div>
          <div class="rounded-lg border border-cbsua-border bg-gray-50 p-4">
            <h3 class="font-medium mb-1">Institutional email verification *</h3>
            <p id="approvedResetEmailFeedback" class="text-cbsua-muted text-xs mb-2" aria-live="polite">Verify the institutional email registered to your account before continuing.</p>
            <button type="button" id="sendApprovedResetEmailCode" class="rounded-lg border border-cbsua-border px-3 py-2 text-sm font-medium text-cbsua-primary hover:bg-cbsua-light disabled:cursor-not-allowed disabled:opacity-50">
              Send verification code
            </button>
            <div id="approvedResetEmailCodePanel" class="hidden mt-3">
              <label class="block font-medium mb-2" for="approvedResetEmailCode">Email verification code *</label>
              <div class="flex flex-col gap-2 sm:flex-row">
                <input type="text" id="approvedResetEmailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" class="min-w-0 flex-1 px-3 py-2 border border-cbsua-border rounded-lg" placeholder="6-digit code" />
                <button type="button" id="verifyApprovedResetEmailCode" class="rounded-lg bg-cbsua-primary px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                  Verify email
                </button>
              </div>
            </div>
          </div>
          <div>
            <label class="block font-medium mb-2" for="newAccountPassword">New password *</label>
            <input type="password" id="newAccountPassword" minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*\\d).{8,64}" autocomplete="new-password" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="At least 8 characters with a letter and number" required />
          </div>
          <div>
            <label class="block font-medium mb-2" for="confirmNewAccountPassword">Confirm password *</label>
            <input type="password" id="confirmNewAccountPassword" minlength="8" maxlength="64" autocomplete="new-password" class="w-full px-4 py-3 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" placeholder="Re-enter your new password" required />
          </div>
          <p class="hidden text-red-600 text-sm" id="changePasswordErr" role="alert"></p>
          <button type="submit" class="w-full bg-cbsua-primary hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors">
            Change password
          </button>
          <button type="button" id="cancelChangePassword" class="w-full border border-cbsua-border text-cbsua-primary py-3 rounded-lg font-medium hover:bg-cbsua-light transition-colors">
            Back to log in
          </button>
        </form>

        <p class="hidden text-green-700 text-sm mt-3 text-center" id="registrationSuccess" role="status"></p>
      </div>
    </section>
  </main>

</body>
<script type="module">
  import { initializeLogin } from '../Javascript/login.ts';
  initializeLogin();
</script>
</html>`,

  "inventory.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Inventory — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/inventory.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex flex-wrap justify-between items-center gap-3 mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Inventory</h4>
          <h2 class="text-2xl font-bold mt-1">Inventory register</h2>
          <p class="text-cbsua-muted text-sm">One dependable record of campus supplies, stock levels, and storage details.</p>
        </div>
        <div class="ml-auto flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
          <button type="button" data-open-category-modal class="whitespace-nowrap px-4 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50">
            + Add categories
          </button>
          <a href="receive_stock.html" class="whitespace-nowrap px-4 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50">
            Receive stock
          </a>
          <button id="exportInventoryReport" type="button" class="whitespace-nowrap px-4 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700" hidden>
            Export Inventory Report
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="stat-card mb-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="md:col-span-2 relative">
            <input 
              type="text" id="searchInput" 
              placeholder="Search items..." 
              class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" />
            <div id="searchSuggestions" class="absolute top-full left-0 right-0 bg-white border border-cbsua-border rounded-lg mt-1 shadow-lg z-10 hidden">
              <!-- Live search results here -->
            </div>
          </div>
          <select class="px-4 py-2.5 border border-cbsua-border rounded-lg">
            <option>All categories</option>
            <option>Paper supplies</option>
            <option>Writing tools</option>
            <option>Printing</option>
            <option>Cleaning</option>
            <option>Office essentials</option>
          </select>
          <select class="px-4 py-2.5 border border-cbsua-border rounded-lg">
            <option>All suppliers</option>
            <option>Bicol Office Depot</option>
            <option>Sipocot Print Supply</option>
            <option>Camarines Essentials</option>
          </select>
        </div>
        <div class="flex gap-2 mt-4 flex-wrap">
          <button class="px-3 py-1.5 bg-cbsua-primary text-white rounded-full text-sm font-medium">All items · 8</button>
          <button class="px-3 py-1.5 bg-gray-100 rounded-full text-sm font-medium hover:bg-gray-200">In stock · 5</button>
          <button class="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full text-sm font-medium hover:bg-amber-100">Low stock · 2</button>
          <button class="px-3 py-1.5 bg-red-50 text-red-700 rounded-full text-sm font-medium hover:bg-red-100">Out of stock · 1</button>
          <button class="px-3 py-1.5 bg-orange-50 text-orange-700 rounded-full text-sm font-medium hover:bg-orange-100">Expiring soon · 2</button>
        </div>
        <p class="mt-3 text-xs text-cbsua-muted">Low stock means current on-hand stock is at or below 25% of its starting quantity. New deliveries do not reset this threshold.</p>
      </div>

      <!-- Inventory Table -->
      <div class="stat-card">
        <p class="text-sm text-cbsua-muted mb-4">8 catalog records · Balances as of 18 October 2026</p>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-cbsua-muted border-b border-cbsua-border">
                <th class="pb-3 font-medium">Code / Item name</th>
                <th class="pb-3 font-medium">Category</th>
                <th class="pb-3 font-medium">On hand</th>
                <th class="pb-3 font-medium">Unit</th>
                <th class="pb-3 font-medium">Supplier (Sample)</th>
                <th class="pb-3 font-medium">Status</th>
                <th class="pb-3 font-medium">Demand (30 days)</th>
                <th class="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody id="itemTableBody">
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-001</p>
                  <p class="text-cbsua-muted">Bond paper, A4</p>
                </td>
                <td class="py-3">Paper supplies</td>
                <td class="py-3 font-semibold">18 reams</td>
                <td class="py-3">reams</td>
                <td class="py-3">Bicol Office Depot</td>
                <td class="py-3"><span class="badge bg-amber-100 text-amber-700">Low stock</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-002</p>
                  <p class="text-cbsua-muted">Bond paper, letter</p>
                </td>
                <td class="py-3">Paper supplies</td>
                <td class="py-3 font-semibold">240 reams</td>
                <td class="py-3">reams</td>
                <td class="py-3">Bicol Office Depot</td>
                <td class="py-3"><span class="badge bg-green-100 text-green-700">In stock</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-003</p>
                  <p class="text-cbsua-muted">Ballpen per pack</p>
                </td>
                <td class="py-3">Writing tools</td>
                <td class="py-3 font-semibold">24 packs</td>
                <td class="py-3">pieces</td>
                <td class="py-3">Bicol Office Depot</td>
                <td class="py-3"><span class="badge bg-green-100 text-green-700">In stock</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-004</p>
                  <p class="text-cbsua-muted">Toner cartridge</p>
                </td>
                <td class="py-3">Printing</td>
                <td class="py-3 font-semibold">12 cartridges</td>
                <td class="py-3">cartridges</td>
                <td class="py-3">Sipocot Print Supply</td>
                <td class="py-3"><span class="badge bg-amber-100 text-amber-700">Low expiring</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-005</p>
                  <p class="text-cbsua-muted">Ethyl alcohol, 500 mL</p>
                </td>
                <td class="py-3">Cleaning</td>
                <td class="py-3 font-semibold">36 bottles</td>
                <td class="py-3">bottles</td>
                <td class="py-3">Camarines Essentials</td>
                <td class="py-3"><span class="badge bg-orange-100 text-orange-700">Expiring soon</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50">
                <td class="py-3">
                  <p class="font-medium">ITM-008</p>
                  <p class="text-cbsua-muted">Whiteboard marker</p>
                </td>
                <td class="py-3">Writing tools</td>
                <td class="py-3 font-semibold">0 pieces</td>
                <td class="py-3">pieces</td>
                <td class="py-3">Bicol Office Depot</td>
                <td class="py-3"><span class="badge bg-red-100 text-red-700">Out of stock</span></td>
                <td class="py-3">—</td>
                <td class="py-3"><a href="#" class="text-cbsua-primary hover:underline">Edit →</a></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex flex-col gap-3 text-sm text-cbsua-muted sm:flex-row sm:items-center sm:justify-between">
          <p id="inventoryPageSummary">Showing 1–6 of 8 items</p>
          <nav class="flex flex-nowrap items-center justify-center gap-2 overflow-x-auto sm:justify-end" aria-label="Inventory pages"></nav>
        </div>
      </div>
    </main>
  </div>

  <!-- Item details dialog; new item records are created from Receive Stock. -->
  <div id="addItemModal" class="fixed inset-0 z-50 hidden flex items-center justify-center bg-black/50">
    <div class="m-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6">
      <div class="mb-6 flex items-center justify-between">
        <h3 class="text-xl font-bold">Edit inventory item</h3>
        <button type="button" data-close-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
      <form id="addItemForm" class="space-y-5">
        <input id="itemInventoryId" type="hidden" />
        <div>
          <label class="mb-2 block font-medium">Item name *</label>
          <input type="text" maxlength="200" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required />
        </div>
        <div>
          <label class="mb-2 block font-medium">Description</label>
          <textarea rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5"></textarea>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="mb-2 block font-medium">Category *</label>
            <select class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required></select>
          </div>
          <div>
            <label class="mb-2 block font-medium">Supplier *</label>
            <select class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required></select>
          </div>
          <div>
            <label class="mb-2 block font-medium">Supply classification *</label>
            <select class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required>
              <option value="Consumable">Consumable</option>
              <option value="Semi-expendable">Semi-expendable</option>
              <option value="Fixed Asset">Fixed Asset</option>
            </select>
          </div>
          <div>
            <label class="mb-2 block font-medium">Unit *</label>
            <input type="text" maxlength="40" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required />
          </div>
          <div>
            <label class="mb-2 block font-medium">Minimum quantity</label>
            <input type="number" min="0" step="1" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
          </div>
          <div>
            <label class="mb-2 block font-medium">On-hand quantity</label>
            <input type="number" min="0" step="0.01" class="w-full rounded-lg border border-cbsua-border bg-gray-100 px-4 py-2.5" readonly />
          </div>
          <div>
            <label class="mb-2 block font-medium">Expiry date</label>
            <input type="date" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
          </div>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-modal class="rounded-lg border border-cbsua-border px-4 py-2 font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700">Save changes</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add Category Modal -->
  <div id="addCategoryModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 hidden">
    <div class="bg-white rounded-xl w-full max-w-lg p-6 m-4">
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-xl font-bold">Add an item category</h3>
        <button type="button" data-close-category-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
      <form id="addCategoryForm" class="space-y-5">
        <div>
          <label for="categoryId" class="block font-medium mb-2">Category ID</label>
          <input id="categoryId" type="text" readonly class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-100" placeholder="Generated automatically" />
        </div>
        <div>
          <label for="categoryName" class="block font-medium mb-2">Category name *</label>
          <input id="categoryName" name="categoryName" type="text" minlength="2" maxlength="50" pattern=".*\\S.*" required
            class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg"
            placeholder="e.g. Laboratory supplies" />
          <p id="categoryNameHint" class="mt-1 text-sm text-cbsua-muted">Enter 2–50 characters. Category names must be unique.</p>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-category-modal class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">Save category</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>`,

  "issue_supply.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Issue Supplies — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/issue-supply.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Issue Supplies</h4>
          <h2 class="text-2xl font-bold mt-1">Issue approved supplies</h2>
          <p class="text-cbsua-muted text-sm">Release supplies against an approved request and the employee receiving them.</p>
        </div>
        <a href="stock_request.html" class="px-4 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50">
          ← View approved requests
        </a>
      </div>

      <!-- Selected Request -->
      <div class="stat-card mb-6 border-2 border-cbsua-primary/20">
        <div class="flex justify-between items-start mb-4">
          <div>
            <span class="text-cbsua-primary font-medium">Approved · Ready to issue</span>
            <h5 class="font-bold mt-1">Loading approved requests...</h5>
            <p class="text-sm text-cbsua-muted">Request information will appear after database records load.</p>
          </div>
          <div class="flex flex-wrap justify-end gap-2">
            <button type="button" data-issue-document="form" class="px-3 py-2 border border-cbsua-border rounded-lg text-sm font-medium hover:bg-gray-50" disabled>Print official form</button>
            <button id="issueAssetCodeButton" type="button" data-issue-document="asset-code" class="px-3 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700" hidden disabled>Print QR label</button>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Issue Form -->
        <div class="lg:col-span-2 stat-card">
          <h4 class="font-semibold mb-4">Issuance details</h4>
          <p class="text-sm text-cbsua-muted mb-4">Pending and unapproved requests cannot be selected.</p>
          
          <form id="issueForm" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Approved request *</label>
                <select id="issueRequest" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required>
                  <option value="">No approved requests available</option>
                </select>
              </div>
              <div>
                <label class="block font-medium mb-2">Item</label>
                <input id="issueItem" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
                <input id="issueItemId" type="hidden" />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Quantity remaining</label>
                <input id="issueRequested" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
              </div>
              <div>
                <label class="block font-medium mb-2">Quantity to issue *</label>
                <input id="issueQuantity" type="number" min="1" step="1" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Office *</label>
                <input id="issueOffice" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
              </div>
              <div>
                <label class="block font-medium mb-2">Recipient employee *</label>
                <input id="issueRecipient" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Issuance date *</label>
                <input id="issueDate" type="date" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required />
              </div>
              <div>
                <label class="block font-medium mb-2">Handling employee *</label>
                <input id="issueHandler" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
              </div>
            </div>
            <div>
              <label class="block font-medium mb-2">Remarks</label>
              <textarea class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" rows="2" placeholder="Optional notes about this issuance"></textarea>
            </div>
            <div class="bg-cbsua-light p-4 rounded-lg">
              <p class="font-medium text-sm mb-2"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8] inline-block" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.29 3.86 2.82 17.35A2 2 0 0 0 4.53 20h14.94a2 2 0 0 0 1.71-2.65L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Approval is mandatory</p>
              <p class="text-xs text-cbsua-muted">REQ-2026-10-041 is pending and not eligible for issuance. Requests are marked issued only after the release is confirmed.</p>
            </div>
            <div class="flex justify-end gap-3 pt-2">
              <button type="button" class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">
                Confirm & Issue
              </button>
            </div>
          </form>
        </div>

        <!-- Stock Preview -->
        <div class="space-y-6">
          <div class="stat-card">
            <h5 class="font-semibold mb-3">Stock after issuance</h5>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Current stock</span>
                <span class="font-medium">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Quantity to issue</span>
                <span class="font-medium text-red-600">—</span>
              </div>
              <div class="border-t border-cbsua-border pt-2 flex justify-between">
                <span class="font-medium">New stock</span>
                <span class="font-bold text-cbsua-primary">—</span>
              </div>
              <div class="flex justify-between text-xs">
                <span class="text-cbsua-muted">Minimum stock</span>
                <span>—</span>
              </div>
              <div class="mt-2 p-2 bg-green-50 text-green-700 rounded text-sm font-medium">
                Select an approved request to preview stock.
              </div>
            </div>
          </div>
          
          <div class="stat-card">
            <h5 class="font-semibold mb-3">Confirm this issuance</h5>
            <p class="text-xs text-cbsua-muted mb-3">Audit summary before posting</p>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Reference</span>
                <span id="issueReference">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Request</span>
                <span id="issueAuditRequest">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Recipient</span>
                <span id="issueAuditRecipient">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Office</span>
                <span id="issueAuditOffice">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Issued by</span>
                <span id="issueAuditHandler">—</span>
              </div>
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Date</span>
                <span id="issueAuditDate">—</span>
              </div>
            </div>
            <label class="flex items-start gap-2 mt-4 text-sm">
              <input id="issueConfirmed" form="issueForm" type="checkbox" class="mt-1 accent-cbsua-primary" />
              <span>I verified the recipient and the physical quantity for validity.</span>
            </label>
          </div>
        </div>
      </div>
    </main>
  </div>
</body>
</html>`,

  "navigation.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CBSUA Supply IMS — Navigation Index</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
</head>
<body class="font-sans bg-gray-50 min-h-screen p-8">
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-bold text-cbsua-dark mb-6">CBSUA Supply IMS — Pages Index</h1>
    <p class="mb-8 text-gray-600">Choose a page to open the Supply Office workspace:</p>
    <div class="space-y-3">
      <a href="index.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>index.html</strong> — Login Page
      </a>
      <a href="dashboard.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>dashboard.html</strong> — Dashboard / Home
      </a>
      <a href="inventory.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>inventory.html</strong> — Inventory Register
      </a>
      <a href="stock_request.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>stock_request.html</strong> — Stock Requests
      </a>
      <a href="issue_supply.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>issue_supply.html</strong> — Issue Supplies
      </a>
      <a href="receive_stock.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>receive_stock.html</strong> — Receive Stock
      </a>
      <a href="suppliers.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>suppliers.html</strong> — Suppliers Directory
      </a>
      <a href="offices.html" class="block p-4 bg-white rounded-lg border hover:bg-cbsua-light/50 transition-colors">
        <strong>offices.html</strong> — Campus Offices Directory
      </a>
    </div>
    <p class="mt-8 text-sm text-gray-500">Built with Tailwind CSS · Matches Figma design system</p>
  </div>
</body>
</html>`,

  "offices.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Offices — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
        <a href="offices.html" class="sidebar-link active" aria-current="page">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3.5 21V5.5l7-2.5V21m0-12h10v12M6.5 8.5h.01M6.5 12h.01M6.5 15.5h.01M14 12h2.5M14 15.5h2.5M14 19h2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Offices
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Offices</h4>
          <h2 class="text-2xl font-bold mt-1">Campus offices</h2>
          <p class="text-cbsua-muted text-sm">Find an office and review its supply activity.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Registered offices</p>
          <p class="text-3xl font-bold mt-1" id="officeCount">42</p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Pending requests</p>
          <p class="text-3xl font-bold mt-1">3</p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Issued this month</p>
          <p class="text-3xl font-bold mt-1">128</p>
        </div>
      </div>

      <div class="stat-card mb-6">
        <div class="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
          <div class="relative">
            <input id="officeSearch" type="search" placeholder="Search offices..." class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" />
          </div>
          <select id="officeFilter" class="px-4 py-2.5 border border-cbsua-border rounded-lg">
            <option value="all">All offices</option>
            <option value="administrative">Administrative</option>
            <option value="academic">Academic</option>
            <option value="support">Support services</option>
          </select>
        </div>
      </div>

      <div class="flex items-center justify-between mb-3">
        <p class="text-sm text-cbsua-muted" id="officeResults">Showing 42 offices</p>
        <button type="button" id="clearFilters" class="text-sm text-cbsua-primary font-medium hover:underline hidden">Clear filters</button>
      </div>
      <div id="officeGrid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"></div>
    </main>
  </div>

  <div id="officeActivityModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="officeActivityTitle">
    <div class="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
      <div class="mb-5 flex items-center justify-between gap-4">
        <h3 id="officeActivityTitle" class="text-xl font-bold">Office recent activity</h3>
        <button type="button" data-close-office-activity class="text-cbsua-muted hover:text-black" aria-label="Close office activity">✕</button>
      </div>
      <div id="officeActivityContent" class="text-sm"></div>
    </div>
  </div>

  <div id="officeQuotaModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="officeQuotaTitle">
    <div class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
      <div class="mb-5 flex items-start justify-between gap-4">
        <div>
          <h3 id="officeQuotaTitle" class="text-xl font-bold">Manage office item allocation</h3>
          <p id="officeQuotaOffice" class="mt-1 text-sm text-cbsua-muted"></p>
        </div>
        <button type="button" data-close-office-quota class="text-cbsua-muted hover:text-black" aria-label="Close allocation settings">✕</button>
      </div>
      <form id="officeQuotaForm" class="space-y-4">
        <input id="officeQuotaOfficeId" type="hidden" />
        <div>
          <label class="mb-2 block font-medium" for="officeQuotaItemButton">Inventory item</label>
          <input id="officeQuotaItem" type="hidden" />
          <div id="officeQuotaItemPicker" class="relative">
            <button id="officeQuotaItemButton" type="button" class="flex w-full items-center justify-between rounded-lg border border-cbsua-border px-4 py-2.5 text-left" aria-haspopup="dialog" aria-expanded="false">
              <span id="officeQuotaItemLabel">Choose an inventory item</span>
              <span aria-hidden="true">⌄</span>
            </button>
            <div id="officeQuotaItemPanel" class="absolute z-20 mt-1 hidden max-h-80 w-full overflow-hidden rounded-lg border border-cbsua-border bg-white shadow-lg" role="dialog" aria-label="Choose inventory item">
              <div class="border-b border-cbsua-border p-2">
                <input id="officeQuotaItemSearch" type="search" class="w-full rounded border border-cbsua-border px-3 py-2" placeholder="Search category or item..." aria-label="Search inventory items" />
              </div>
              <div class="max-h-64 overflow-auto">
                <table class="w-full text-left text-sm">
                  <thead class="sticky top-0 bg-gray-50 text-xs uppercase text-cbsua-muted">
                    <tr>
                      <th scope="col" class="px-3 py-2">Category</th>
                      <th scope="col" class="px-3 py-2">Inventory item</th>
                      <th scope="col" class="px-3 py-2">Unit</th>
                    </tr>
                  </thead>
                  <tbody id="officeQuotaItemRows" class="divide-y divide-cbsua-border"></tbody>
                </table>
                <p id="officeQuotaItemEmpty" class="hidden p-3 text-sm text-cbsua-muted">No matching items.</p>
              </div>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="officeQuotaCampusBudget" class="mb-2 block font-medium">Campus PPMP</label>
            <input id="officeQuotaCampusBudget" type="number" min="0" step="1" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required />
            <p class="mt-1 text-xs text-cbsua-muted">Project Procurement Management Plan. Total approved units available to allocate across offices this year.</p>
          </div>
          <div>
            <label for="officeQuotaAnnualLimit" class="mb-2 block font-medium">This office's annual allocation</label>
            <input id="officeQuotaAnnualLimit" type="number" min="0" step="1" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required />
            <p class="mt-1 text-xs text-cbsua-muted">Quarter limits default to an even split and can be adjusted to match demand.</p>
          </div>
        </div>
        <fieldset class="space-y-2">
          <legend class="mb-2 font-medium">Quarterly request limits</legend>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label class="text-sm">Q1
              <input id="officeQuotaQ1" type="number" min="0" step="1" class="mt-1 w-full rounded-lg border border-cbsua-border px-3 py-2" required />
            </label>
            <label class="text-sm">Q2
              <input id="officeQuotaQ2" type="number" min="0" step="1" class="mt-1 w-full rounded-lg border border-cbsua-border px-3 py-2" required />
            </label>
            <label class="text-sm">Q3
              <input id="officeQuotaQ3" type="number" min="0" step="1" class="mt-1 w-full rounded-lg border border-cbsua-border px-3 py-2" required />
            </label>
            <label class="text-sm">Q4
              <input id="officeQuotaQ4" type="number" min="0" step="1" class="mt-1 w-full rounded-lg border border-cbsua-border px-3 py-2" required />
            </label>
          </div>
          <p class="text-xs text-cbsua-muted">The four quarterly limits must add up to the annual allocation.</p>
        </fieldset>
        <p id="officeQuotaSummary" class="rounded-lg bg-gray-50 p-3 text-sm text-cbsua-muted" aria-live="polite"></p>
        <div class="flex justify-end gap-3">
          <button type="button" data-close-office-quota class="rounded-lg border border-cbsua-border px-4 py-2 font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700">Save allocation</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    const offices = [
      ["Accounting Office", "administrative"],
      ["Admission Office", "administrative"],
      ["Alumni Office", "administrative"],
      ["Auxiliary Office", "administrative"],
      ["Budget Office", "administrative"],
      ["Bids and Awards Committee Office", "administrative"],
      ["Business Affairs Unit", "administrative"],
      ["Campus PIO", "administrative"],
      ["Cashier's Office", "administrative"],
      ["College of Engineering", "academic"],
      ["College of Information Technology", "academic"],
      ["Clinic / Infirmary", "support"],
      ["College of Criminology", "academic"],
      ["College of Education", "academic"],
      ["Commission on Audit", "administrative"],
      ["College of Industrial Technology", "academic"],
      ["Curriculum and Instruction Division", "academic"],
      ["Disaster Risk Readiness Management Office", "support"],
      ["Environmental Science and Agroforestry Program", "academic"],
      ["Extension Services Unit", "academic"],
      ["Gender and Development Office", "support"],
      ["General Administration and Support Services", "administrative"],
      ["Guidance and Counseling Unit", "support"],
      ["Human Resource Management Office", "administrative"],
      ["Informations and Communications Technology Office", "support"],
      ["Industry Linkages and Development Office", "administrative"],
      ["Institutional Planning and Development Office", "administrative"],
      ["Library", "academic"],
      ["Motorpool", "support"],
      ["Office of Campus Administrator", "administrative"],
      ["Office of the Student Affairs and Services", "administrative"],
      ["Physical Plant and Development Office", "support"],
      ["Publication Office", "support"],
      ["Quality Assurance Office", "administrative"],
      ["Reading Center", "academic"],
      ["Record's Office", "administrative"],
      ["Registrar's Office", "administrative"],
      ["Research and Development Center", "academic"],
      ["ROTC / NSTP Office", "academic"],
      ["Sentro ng Wika, Kultura at Sining", "academic"],
      ["Supply Office", "administrative"],
      ["UMIS", "support"]
    ].map((office, index) => [
        office[0],
        office[1],
        \`OFF-\${String(index + 1).padStart(3, "0")}\`
      ]);

    const grid = document.getElementById("officeGrid");
    const search = document.getElementById("officeSearch");
    const filter = document.getElementById("officeFilter");
    const results = document.getElementById("officeResults");
    const clear = document.getElementById("clearFilters");
    const activityModal = document.getElementById("officeActivityModal");
    const activityTitle = document.getElementById("officeActivityTitle");
    const activityContent = document.getElementById("officeActivityContent");
    const quotaModal = document.getElementById("officeQuotaModal");
    const quotaForm = document.getElementById("officeQuotaForm");
    const quotaSummary = document.getElementById("officeQuotaSummary");
    const quotaItemSelect = document.getElementById("officeQuotaItem");
    const quotaItemPicker = document.getElementById("officeQuotaItemPicker");
    const quotaItemButton = document.getElementById("officeQuotaItemButton");
    const quotaItemLabel = document.getElementById("officeQuotaItemLabel");
    const quotaItemPanel = document.getElementById("officeQuotaItemPanel");
    const quotaItemSearch = document.getElementById("officeQuotaItemSearch");
    const quotaItemRows = document.getElementById("officeQuotaItemRows");
    const quotaItemEmpty = document.getElementById("officeQuotaItemEmpty");
    const quotaBudgetInput = document.getElementById("officeQuotaCampusBudget");
    const quotaOfficeLimitInput = document.getElementById("officeQuotaAnnualLimit");
    const quarterLimitInputs = [1, 2, 3, 4].map(quarter =>
      document.getElementById(\`officeQuotaQ\${quarter}\`));
    const officeAliases = {
      "Registrar's Office": ["Registrar"],
      "Clinic / Infirmary": ["Campus Health Services", "Clinic"]
    };
    let recordsPromise;
    let activityOpener;
    let quotaItems = [];

    function createActivityElement(tag, className = "", text = "") {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = text;
      return element;
    }

    function renderOfficeQuotaSummaries() {
      const currentYear = new Date().getFullYear();
      const currentQuarter = Math.floor(new Date().getMonth() / 3) + 1;
      const quotas = window.IMS?.getLocalRecords("officeQuotas") || [];
      grid.querySelectorAll("[data-office-quota-summary]").forEach(container => {
        const officeCard = container.closest("[data-office-code]");
        const officeId = officeCard?.dataset.officeCode;
        const officeQuotas = quotas.filter(quota => quota.officeId === officeId
          && Number(quota.year) === currentYear);
        container.replaceChildren();
        if (!officeQuotas.length) {
          container.append(createActivityElement("p", "text-xs text-cbsua-muted",
            "No item allocations assigned for this year."));
          return;
        }
        officeQuotas.slice(0, 3).forEach(quota => {
          const itemLine = createActivityElement("div", "flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs");
          itemLine.append(
            createActivityElement("span", "font-medium", quota.itemName),
            createActivityElement("span", "text-cbsua-muted",
              \`Q\${currentQuarter}: \${quota.currentQuarterUsed}/\${quota.currentQuarterLimit} \${quota.unit} · Annual \${quota.annualUsed}/\${quota.annualLimit} \${quota.unit}\`)
          );
          container.append(itemLine);
        });
        if (officeQuotas.length > 3) {
          container.append(createActivityElement("p", "text-xs text-cbsua-muted",
            \`+ \${officeQuotas.length - 3} more item allocation\${officeQuotas.length - 3 === 1 ? "" : "s"}\`));
        }
      });
    }

    function closeOfficeActivity() {
      activityModal.classList.add("hidden");
      activityModal.classList.remove("flex");
      activityOpener?.focus();
    }

    async function showOfficeActivity(office, opener) {
      activityOpener = opener;
      activityTitle.textContent = \`\${office} — Recent activity\`;
      activityContent.replaceChildren(createActivityElement("p", "text-cbsua-muted", "Loading office activity…"));
      activityModal.classList.remove("hidden");
      activityModal.classList.add("flex");
      activityModal.querySelector("[data-close-office-activity]").focus();

      try {
        if (!recordsPromise) recordsPromise = window.IMS.initializeRecords();
        await recordsPromise;

        const items = window.IMS.getLocalRecords("items");
        const requests = window.IMS.getLocalRecords("requests")
          .filter(request => request.office === office || officeAliases[office]?.includes(request.office))
          .map(request => ({
            id: request.id,
            date: request.createdAt || request.date,
            type: "Requested",
            item: items.find(item => item.id === request.itemId),
            itemFallback: request.item || request.itemId,
            quantity: request.quantity,
            status: request.status || "Pending",
            recipient: request.recipient
          }));
        const issuances = window.IMS.getLocalRecords("issuances")
          .filter(issuance => issuance.office === office || officeAliases[office]?.includes(issuance.office))
          .map(issuance => ({
            id: issuance.id,
            date: issuance.createdAt || issuance.date,
            type: "Issued",
            item: items.find(item => item.id === issuance.itemId),
            itemFallback: issuance.itemName || issuance.itemId,
            quantity: [issuance.quantity, issuance.unit].filter(Boolean).join(" "),
            status: "Issued",
            recipient: issuance.recipient
          }));
        const activity = [...requests, ...issuances]
          .sort((left, right) => (Date.parse(right.date) || 0) - (Date.parse(left.date) || 0));

        activityContent.replaceChildren();
        if (!activity.length) {
          activityContent.append(createActivityElement("p", "py-6 text-center text-cbsua-muted",
            "No requests or stock transactions are recorded for this office yet."));
          return;
        }

        const tableWrapper = createActivityElement("div", "overflow-x-auto");
        const table = createActivityElement("table", "w-full min-w-[700px] text-left");
        const header = document.createElement("thead");
        const headerRow = createActivityElement("tr", "border-b border-cbsua-border text-cbsua-muted");
        ["Date / time", "Activity", "Requested stock", "Quantity", "Status", "Employee"].forEach(label => {
          headerRow.append(createActivityElement("th", "px-3 py-2 font-medium", label));
        });
        header.append(headerRow);
        const body = document.createElement("tbody");
        activity.slice(0, 10).forEach(entry => {
          const row = createActivityElement("tr", "border-b border-cbsua-border/50");
          const date = entry.date && !Number.isNaN(Date.parse(entry.date))
            ? new Date(entry.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
            : "—";
          const stock = entry.item
            ? \`\${entry.item.id} — \${entry.item.name}\`
            : entry.itemFallback || "—";
          [date, \`\${entry.type} · \${entry.id}\`, stock, entry.quantity || "—", entry.status, entry.recipient || "—"]
            .forEach(value => row.append(createActivityElement("td", "px-3 py-3 align-top", value)));
          body.append(row);
        });
        table.append(header, body);
        tableWrapper.append(table);
        activityContent.append(
          createActivityElement("p", "mb-3 text-cbsua-muted", \`Showing the \${Math.min(activity.length, 10)} most recent request and issuance records.\`),
          tableWrapper
        );
      } catch (error) {
        console.error("Office activity could not be loaded.", error);
        activityContent.replaceChildren(createActivityElement("p", "py-6 text-center text-red-700",
          "Office activity could not be loaded. Please close this window and try again."));
      }
    }

    function renderOffices() {
      const query = search.value.trim().toLowerCase();
      const category = filter.value;
      const visible = offices.filter(([name, type]) =>
        (category === "all" || type === category) &&
        name.toLowerCase().includes(query)
      );

      grid.innerHTML = visible.map(([name, type, officeId]) => {
        const initials = name.split(/[\\s/]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").replace(/[^A-Z]/gi, "").toUpperCase();
        const label = type.charAt(0).toUpperCase() + type.slice(1);
        const allocationAction = window.IMS?.currentUser?.role === "admin"
          ? \`<button type="button" class="office-quota-manage text-cbsua-primary font-medium hover:underline" data-office="\${name}" data-office-id="\${officeId}">Set item request limits</button>\`
          : "";
        return \`
          <article class="stat-card hover:border-cbsua-primary/40 transition-colors" data-office-code="\${officeId}">
            <div class="flex items-start gap-3">
              <div class="shrink-0 w-11 h-11 rounded-lg bg-cbsua-light text-cbsua-primary flex items-center justify-center font-bold">\${initials || "O"}</div>
              <div class="min-w-0 flex-1">
                <h3 class="font-semibold leading-snug">
                  <button type="button" class="office-details text-left hover:text-cbsua-primary" data-office="\${name}" aria-label="View recent activity for \${name}">\${name}</button>
                </h3>
                <span class="inline-block mt-2 text-xs px-2 py-1 rounded-full bg-gray-100 text-cbsua-muted">\${label}</span>
              </div>
              <span class="text-xs text-cbsua-muted whitespace-nowrap">Active</span>
            </div>
            <div data-office-quota-summary class="mt-4 space-y-2 border-t border-cbsua-border pt-3"></div>
            <div class="mt-4 pt-3 border-t border-cbsua-border flex items-center justify-between gap-3 text-sm">
              <button type="button" class="office-details text-cbsua-primary font-medium hover:underline" data-office="\${name}">Recent activity →</button>
            </div>
            \${allocationAction ? \`<div class="mt-3 text-right text-sm">\${allocationAction}</div>\` : ""}
          </article>\`;
      }).join("");
      renderOfficeQuotaSummaries();

      results.textContent = \`Showing \${visible.length} \${visible.length === 1 ? "office" : "offices"}\`;
      clear.classList.toggle("hidden", !query && category === "all");
    }

    function currentOfficeQuota() {
      const currentYear = new Date().getFullYear();
      return (window.IMS?.getLocalRecords("officeQuotas") || []).find(quota =>
        quota.officeId === document.getElementById("officeQuotaOfficeId").value
        && quota.itemId === quotaItemSelect.value
        && Number(quota.year) === currentYear);
    }

    function updateQuotaFormSummary() {
      if (!quotaSummary) return;
      const itemId = quotaItemSelect.value;
      const officeId = document.getElementById("officeQuotaOfficeId").value;
      const currentYear = new Date().getFullYear();
      const items = window.IMS?.getLocalRecords("items") || [];
      const budgets = window.IMS?.getLocalRecords("itemAnnualBudgets") || [];
      const quotas = window.IMS?.getLocalRecords("officeQuotas") || [];
      const item = items.find(entry => entry.id === itemId);
      if (!item) {
        quotaSummary.textContent = "Choose an item to view its allocation.";
        return;
      }
      const currentBudget = budgets.find(budget => budget.itemId === itemId
        && Number(budget.year) === currentYear);
      const currentQuota = currentOfficeQuota();
      const campusBudget = Number(quotaBudgetInput.value);
      const officeLimit = Number(quotaOfficeLimitInput.value);
      const totalAllocated = currentBudget?.allocated
        ?? quotas.filter(quota => quota.itemId === itemId && Number(quota.year) === currentYear)
          .reduce((total, quota) => total + Number(quota.annualLimit), 0);
      const allocatedElsewhere = Math.max(0, totalAllocated - Number(currentQuota?.annualLimit || 0));
      const remainingCampusBudget = Math.max(0, campusBudget - allocatedElsewhere - officeLimit);
      const quarterLimits = quarterLimitInputs.map(input => Number(input.value || 0));
      quotaSummary.textContent = \`Already allocated to other offices: \${allocatedElsewhere} \${item.unit}. \`
        + \`After saving, \${allocatedElsewhere + officeLimit} of \${campusBudget || 0} \${item.unit} in the campus PPMP will be allocated; \`
        + \`\${remainingCampusBudget} \${item.unit} will remain. Quarterly limits: \`
        + quarterLimits.map((limit, index) => \`Q\${index + 1} \${limit}\`).join(" · ")
        + \`. Total: \${quarterLimits.reduce((total, limit) => total + limit, 0)} of \${officeLimit}.\`;
    }

    function setQuarterLimitDefaults(limits) {
      quarterLimitInputs.forEach((input, index) => {
        input.value = limits[index];
      });
    }

    function renderQuotaItemTable() {
      const searchTerm = quotaItemSearch.value.trim().toLowerCase();
      const matchingItems = quotaItems.filter(item =>
        \`\${item.category || "Uncategorized"} \${item.name} \${item.id} \${item.unit}\`
          .toLowerCase().includes(searchTerm));
      quotaItemRows.replaceChildren(...matchingItems.map(item => {
        const row = document.createElement("tr");
        const categoryCell = document.createElement("td");
        const itemCell = document.createElement("td");
        const unitCell = document.createElement("td");
        const selectButton = document.createElement("button");
        row.className = "hover:bg-gray-50";
        categoryCell.className = "px-3 py-2 text-cbsua-muted";
        itemCell.className = "px-3 py-2";
        unitCell.className = "px-3 py-2 text-cbsua-muted";
        selectButton.type = "button";
        selectButton.className = "text-left font-medium hover:text-cbsua-primary";
        selectButton.textContent = \`\${item.name} (\${item.id})\`;
        selectButton.addEventListener("click", () => {
          quotaItemSelect.value = item.id;
          quotaItemLabel.textContent = \`\${item.name} (\${item.id}) · \${item.unit}\`;
          closeQuotaItemPicker();
          updateOfficeQuotaItem();
        });
        categoryCell.textContent = item.category || "Uncategorized";
        unitCell.textContent = item.unit;
        itemCell.append(selectButton);
        row.append(categoryCell, itemCell, unitCell);
        return row;
      }));
      quotaItemEmpty.classList.toggle("hidden", matchingItems.length > 0);
    }

    function closeQuotaItemPicker() {
      quotaItemPanel.classList.add("hidden");
      quotaItemButton.setAttribute("aria-expanded", "false");
    }

    function evenQuarterLimits(annualLimit) {
      return [1, 2, 3, 4].map(quarter =>
        Math.floor(annualLimit / 4) + (quarter <= annualLimit % 4 ? 1 : 0));
    }

    function openOfficeQuota(officeName, officeId) {
      if (window.IMS?.currentUser?.role !== "admin") return;
      quotaItems = [...window.IMS.getLocalRecords("items")].sort((first, second) =>
        (first.category || "Uncategorized").localeCompare(second.category || "Uncategorized")
        || first.name.localeCompare(second.name));
      const selectedItemId = quotaItemSelect.value;
      if (quotaItems.some(item => item.id === selectedItemId)) {
        const item = quotaItems.find(entry => entry.id === selectedItemId);
        quotaItemLabel.textContent = \`\${item.name} (\${item.id}) · \${item.unit}\`;
      } else {
        quotaItemSelect.value = quotaItems[0]?.id || "";
        const item = quotaItems[0];
        quotaItemLabel.textContent = item
          ? \`\${item.name} (\${item.id}) · \${item.unit}\`
          : "Choose an inventory item";
      }
      quotaItemSearch.value = "";
      renderQuotaItemTable();
      document.getElementById("officeQuotaOfficeId").value = officeId;
      document.getElementById("officeQuotaOffice").textContent = officeName;
      const budget = window.IMS.getLocalRecords("itemAnnualBudgets")
        .find(entry => entry.itemId === quotaItemSelect.value);
      const quota = (window.IMS.getLocalRecords("officeQuotas") || [])
        .find(entry => entry.officeId === officeId && entry.itemId === quotaItemSelect.value);
      quotaBudgetInput.value = budget?.annualBudget ?? quota?.campusAnnualBudget ?? "";
      quotaOfficeLimitInput.value = quota?.annualLimit ?? "";
      setQuarterLimitDefaults(quota?.quarterLimits || evenQuarterLimits(Number(quotaOfficeLimitInput.value || 0)));
      quotaModal.classList.remove("hidden");
      quotaModal.classList.add("flex");
      updateQuotaFormSummary();
      quotaItemButton.focus();
    }

    function closeOfficeQuota() {
      quotaModal.classList.add("hidden");
      quotaModal.classList.remove("flex");
    }

    function updateOfficeQuotaItem() {
      const year = new Date().getFullYear();
      const itemId = quotaItemSelect.value;
      const officeId = document.getElementById("officeQuotaOfficeId").value;
      const budget = (window.IMS.getLocalRecords("itemAnnualBudgets") || [])
        .find(entry => entry.itemId === itemId && Number(entry.year) === year);
      const quota = (window.IMS.getLocalRecords("officeQuotas") || [])
        .find(entry => entry.officeId === officeId && entry.itemId === itemId
          && Number(entry.year) === year);
      quotaBudgetInput.value = budget?.annualBudget ?? quota?.campusAnnualBudget ?? "";
      quotaOfficeLimitInput.value = quota?.annualLimit ?? "";
      setQuarterLimitDefaults(quota?.quarterLimits || evenQuarterLimits(Number(quotaOfficeLimitInput.value || 0)));
      updateQuotaFormSummary();
    }

    search.addEventListener("input", renderOffices);
    filter.addEventListener("change", renderOffices);
    clear.addEventListener("click", () => {
      search.value = "";
      filter.value = "all";
      renderOffices();
    });

    grid.addEventListener("click", event => {
      const quotaButton = event.target.closest(".office-quota-manage");
      if (quotaButton) {
        openOfficeQuota(quotaButton.dataset.office, quotaButton.dataset.officeId);
        return;
      }
      const detailsButton = event.target.closest(".office-details");
      if (detailsButton) showOfficeActivity(detailsButton.dataset.office, detailsButton);
    });

    quotaItemButton.addEventListener("click", () => {
      const isOpen = !quotaItemPanel.classList.contains("hidden");
      quotaItemPanel.classList.toggle("hidden", isOpen);
      quotaItemButton.setAttribute("aria-expanded", String(!isOpen));
      if (!isOpen) {
        quotaItemSearch.focus();
        renderQuotaItemTable();
      }
    });
    quotaItemSearch.addEventListener("input", renderQuotaItemTable);
    quotaItemSearch.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeQuotaItemPicker();
        quotaItemButton.focus();
      }
    });
    document.addEventListener("click", event => {
      if (!quotaItemPicker.contains(event.target)) closeQuotaItemPicker();
    });
    quotaBudgetInput.addEventListener("input", updateQuotaFormSummary);
    quotaOfficeLimitInput.addEventListener("input", () => {
      setQuarterLimitDefaults(evenQuarterLimits(Number(quotaOfficeLimitInput.value || 0)));
      updateQuotaFormSummary();
    });
    quarterLimitInputs.forEach(input => input.addEventListener("input", updateQuotaFormSummary));
    quotaModal.querySelectorAll("[data-close-office-quota]").forEach(button => {
      button.addEventListener("click", closeOfficeQuota);
    });
    quotaForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!["admin", "staff"].includes(window.IMS?.currentUser?.role || "")) return;
      const itemId = quotaItemSelect.value;
      if (!itemId) return window.IMS.showToast("Choose an inventory item.");
      const officeId = document.getElementById("officeQuotaOfficeId").value;
      const annualBudget = Number(quotaBudgetInput.value);
      const officeAnnualLimit = Number(quotaOfficeLimitInput.value);
      const quarterLimits = quarterLimitInputs.map(input => Number(input.value));
      if (!Number.isSafeInteger(annualBudget) || annualBudget < 0
        || !Number.isSafeInteger(officeAnnualLimit) || officeAnnualLimit < 0
        || quarterLimits.some(limit => !Number.isSafeInteger(limit) || limit < 0)) {
        return window.IMS.showToast("Enter whole-number PPMP quantities and allocations.");
      }
      if (quarterLimits.reduce((total, limit) => total + limit, 0) !== officeAnnualLimit) {
        return window.IMS.showToast("The quarterly limits must add up to the office's annual allocation.");
      }
      const budget = (window.IMS.getLocalRecords("itemAnnualBudgets") || [])
        .find(entry => entry.itemId === itemId && Number(entry.year) === new Date().getFullYear());
      const quota = currentOfficeQuota();
      const allocated = budget?.allocated
        ?? (window.IMS.getLocalRecords("officeQuotas") || [])
          .filter(entry => entry.itemId === itemId && Number(entry.year) === new Date().getFullYear())
          .reduce((total, entry) => total + Number(entry.annualLimit), 0);
      const allocatedElsewhere = Math.max(0, allocated - Number(quota?.annualLimit || 0));
      if (allocatedElsewhere + officeAnnualLimit > annualBudget) {
        return window.IMS.showToast(
          \`Office allocations would total \${allocatedElsewhere + officeAnnualLimit}, above the campus PPMP quantity of \${annualBudget}.\`
        );
      }
      const submitButton = quotaForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      const saved = await window.IMS.setOfficeItemQuota({
        officeId,
        itemId,
        year: new Date().getFullYear(),
        annualBudget,
        officeAnnualLimit,
        quarterLimits
      });
      submitButton.disabled = false;
      if (!saved) return;
      closeOfficeQuota();
      window.IMS.showToast("Office item allocation saved.");
    });
    window.addEventListener("ims:records-updated", () => {
      renderOffices();
      updateQuotaFormSummary();
    });
    window.addEventListener("ims:current-user-ready", renderOffices);

    activityModal.querySelector("[data-close-office-activity]").addEventListener("click", closeOfficeActivity);
    activityModal.addEventListener("click", event => {
      if (event.target === activityModal) closeOfficeActivity();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !activityModal.classList.contains("hidden")) closeOfficeActivity();
    });

    renderOffices();
  </script>
</body>
</html>
`,

  "receive_stock.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receive Stock — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/receive-stock.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex flex-col gap-3 mb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Receive Stock</h4>
          <h2 class="text-2xl font-bold mt-1">Receive a stock delivery</h2>
          <p class="text-cbsua-muted text-sm">Record incoming supplies with a supplier, delivery reference, and handling employee.</p>
        </div>
          <a href="#" class="shrink-0 whitespace-nowrap border border-cbsua-border rounded-lg px-2 py-2 text-xs font-medium hover:bg-gray-50 sm:px-4 sm:text-sm">
            ← View receiving history
          </a>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Receive Form -->
        <div class="lg:col-span-2 stat-card">
          <h4 class="font-semibold mb-4">Delivery information</h4>
          <p class="text-sm text-cbsua-muted mb-4">Record a supplier delivery here. A new item appears in Inventory after its first receipt is saved.</p>
          
          <form id="receiveForm" class="space-y-4">
            <div>
              <label class="block font-medium mb-2" for="receiveReference">Receiving entry ID</label>
              <input id="receiveReference" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Supplier *</label>
                <select id="receiveSupplier" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required>
                  <option value="">Choose a supplier</option>
                </select>
              </div>
              <div>
                <label class="block font-medium mb-2">Delivery reference *</label>
                <input id="deliveryReference" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="Delivery receipt or invoice number" required />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Inventory item *</label>
                <select id="receiveItem" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required>
                  <option value="">Choose an existing item or receive a new item</option>
                  <option value="__new_item__">Receive a new item</option>
                </select>
              </div>
              <div>
                <label class="block font-medium mb-2">Quantity received *</label>
                <input id="receiveQuantity" type="number" min="1" step="1" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" value="1" required />
              </div>
            </div>
            <section data-new-item-fields hidden class="space-y-4 rounded-lg border border-cbsua-border bg-gray-50 p-4">
              <div>
                <h5 class="font-semibold">New inventory item</h5>
                <p class="mt-1 text-sm text-cbsua-muted">The item is added to Inventory only when this delivery is saved.</p>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label for="receiveNewItemName" class="mb-2 block font-medium">Item name *</label>
                  <input id="receiveNewItemName" type="text" maxlength="200" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required disabled />
                </div>
                <div>
                  <label for="receiveNewItemUnit" class="mb-2 block font-medium">Unit *</label>
                  <input id="receiveNewItemUnit" type="text" maxlength="40" placeholder="pieces, boxes, units" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required disabled />
                </div>
                <div>
                  <label for="receiveNewItemCategory" class="mb-2 block font-medium">Category *</label>
                  <input id="receiveNewItemCategory" type="text" maxlength="50" list="receiveItemCategories" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required disabled />
                  <datalist id="receiveItemCategories"></datalist>
                </div>
                <div>
                  <label for="receiveNewItemClassification" class="mb-2 block font-medium">Supply classification *</label>
                  <select id="receiveNewItemClassification" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" required disabled>
                    <option value="">Choose classification</option>
                    <option value="Consumable Item">Consumable Item</option>
                    <option value="Semi-Expendable Item">Semi-Expendable Item</option>
                    <option value="Fixed Asset Item">Fixed Asset Item</option>
                  </select>
                </div>
                <div>
                  <label for="receiveNewItemMinimum" class="mb-2 block font-medium">Minimum quantity</label>
                  <input id="receiveNewItemMinimum" type="number" min="0" step="1" value="0" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" disabled />
                </div>
                <div class="md:col-span-2">
                  <label for="receiveNewItemDescription" class="mb-2 block font-medium">Description (optional)</label>
                  <textarea id="receiveNewItemDescription" rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" disabled></textarea>
                </div>
              </div>
            </section>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Received date *</label>
                <input id="receivedDate" type="date" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required />
              </div>
              <div>
                <label class="block font-medium mb-2">Received by *</label>
                <input id="receivedBy" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" readonly />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block font-medium mb-2">Batch number (optional)</label>
                <input id="batchNumber" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="e.g. PPR-2026-B" />
              </div>
              <div>
                <label class="block font-medium mb-2">Expiry date (optional)</label>
                <input id="expiryDate" type="date" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" />
              </div>
            </div>
            <div>
              <label class="block font-medium mb-2">Receiving remarks</label>
              <textarea id="receiveRemarks" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" rows="2" placeholder="Condition, packaging, or other notes">Quantity and packaging checked against the delivery reference.</textarea>
            </div>
            
            <!-- File Upload -->
            <div>
              <label class="block font-medium mb-2">Delivery attachment</label>
              <div class="upload-zone">
                <p class="text-cbsua-muted"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8] inline-block" aria-hidden="true"><path d="M7 3.5h7l5 5V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Zm7 1.5v5h5M9 13h6M9 17h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Drop delivery receipt here or browse files</p>
                <p class="text-xs text-cbsua-muted mt-1">PDF, JPG, or PNG — up to 10 MB. The selected filename is recorded with the receipt.</p>
                <input type="file" class="hidden" id="receiptUpload" />
                <button type="button" class="mt-2 px-3 py-1 bg-cbsua-light text-cbsua-primary rounded text-sm font-medium">Browse files</button>
              </div>
            </div>
            
            <div class="flex justify-end gap-3 pt-2">
              <button type="button" class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">
                ✓ Save receiving entry
              </button>
            </div>
          </form>
        </div>

        <!-- Stock Balance Preview -->
        <div class="space-y-6">
          <div class="stat-card">
            <h5 class="font-semibold mb-3">Stock balance preview</h5>
            <p class="text-sm text-cbsua-muted mb-3">ITM-002 — Bond paper, letter</p>
            <div class="text-center py-4">
              <p class="text-4xl font-bold text-cbsua-primary">340</p>
              <p class="text-sm text-cbsua-muted mt-1">reams after saving this receipt</p>
            </div>
            <div class="space-y-2 text-sm mt-4">
              <div class="flex justify-between">
                <span class="text-cbsua-muted">Before delivery</span>
                <span>240 reams</span>
              </div>
              <div class="flex justify-between text-green-600">
                <span>This delivery</span>
                <span>+100 reams</span>
              </div>
              <div class="border-t border-cbsua-border pt-2 flex justify-between font-bold">
                <span>New balance</span>
                <span>340 reams</span>
              </div>
            </div>
            <p class="text-xs text-cbsua-muted mt-3"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8] inline-block" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.29 3.86 2.82 17.35A2 2 0 0 0 4.53 20h14.94a2 2 0 0 0 1.71-2.65L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Preview only — Inventory still shows 240 reams until saved.</p>
          </div>
          
          <div class="stat-card bg-green-50 border-green-200">
            <h5 class="font-semibold mb-3 text-white-800">Ready to record</h5>
            <div class="space-y-2 text-sm text-white-800">
              <div class="flex justify-between">
                <span>Entry reference</span>
                <span id="receiptReference">—</span>
              </div>
              <div class="flex justify-between">
                <span>Supplier</span>
                <span>Bicol Office Depot</span>
              </div>
              <div class="flex justify-between">
                <span>Handling staff</span>
                <span>R. Rivera</span>
              </div>
              <div class="flex justify-between">
                <span>Attachment</span>
                <span>File selection is optional</span>
              </div>
            </div>
            <p class="text-xs text-white-700 mt-3">Saving creates an audit entry and updates stock. Files are not uploaded; only the selected filename is recorded.</p>
          </div>
        </div>
      </div>
    </main>
  </div>

  <div id="supplierModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 hidden">
    <div class="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-xl font-bold">Register new supplier</h3>
        <button type="button" data-close-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
      <form id="supplierForm" class="space-y-4">
        <div>
          <label for="supplierId" class="block font-medium mb-2">Supplier ID</label>
          <input id="supplierId" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-100" placeholder="Generated automatically" readonly />
        </div>
        <div>
          <label for="supplierName" class="block font-medium mb-2">Company / Business Name *</label>
          <input id="supplierName" type="text" name="supplierName" autocomplete="organization" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="e.g. Sipocot Trading Center" required />
        </div>
        <div>
          <label for="supplierCategory" class="block font-medium mb-2">Business / Products</label>
          <input id="supplierCategory" type="text" name="supplierCategory" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="e.g. Furniture, Electrical supplies" />
        </div>
        <div>
          <label for="contactPerson" class="block font-medium mb-2">Contact Person *</label>
          <input id="contactPerson" type="text" name="contactPerson" autocomplete="name" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="Full name and position" required />
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="phoneNumber" class="block font-medium mb-2">Phone / Mobile Number *</label>
            <input id="phoneNumber" type="tel" name="phoneNumber" inputmode="numeric" autocomplete="tel" maxlength="11" pattern="09[0-9]{9}" aria-describedby="phoneNumberHint" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="09098016531" required />
            <p id="phoneNumberHint" class="mt-1 text-xs text-cbsua-muted">Enter 11 digits starting with 09.</p>
          </div>
          <div>
            <label for="emailAddress" class="block font-medium mb-2">Email Address *</label>
            <input id="emailAddress" type="email" name="emailAddress" autocomplete="email" maxlength="254" aria-describedby="emailAddressHint" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="name@gmail.com" required />
            <p id="emailAddressHint" class="mt-1 text-xs text-cbsua-muted">Use a valid public or institutional email domain.</p>
          </div>
        </div>
        <div>
          <label for="supplierAddress" class="block font-medium mb-2">Full Address *</label>
          <textarea id="supplierAddress" name="supplierAddress" autocomplete="street-address" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" rows="2" placeholder="Barangay, Municipality, Province" required></textarea>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-modal class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">Save supplier</button>
        </div>
      </form>
    </div>
  </div>

</body>
</html>`,

  "stock_request.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Stock Requests — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>
  <script type="module" src="../Javascript/stock-requests.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Stock Requests</h4>
          <h2 class="text-2xl font-bold mt-1">Office stock requests</h2>
          <p class="text-cbsua-muted text-sm">Review office needs, authorize requests, and follow each item through issuance.</p>
        </div>
        <button type="button" data-open-modal class="px-4 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700">
          + New stock request
        </button>
      </div>

      <div class="stat-card mb-6">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
          <input id="requestSearch" type="search" placeholder="Request ID, office, or employee" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25 md:col-span-2" />
          <select id="requestOfficeFilter" aria-label="Filter requests by office" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg">
            <option value="">All offices</option>
            <option>Accounting Office</option>
            <option>Admission Office</option>
            <option>Alumni Office</option>
            <option>Auxiliary Office</option>
            <option>Budget Office</option>
            <option>Bids and Awards Committee Office</option>
            <option>Business Affairs Unit</option>
            <option>Campus PIO</option>
            <option>Cashier's Office</option>
            <option>College of Engineering</option>
            <option>College of Information Technology</option>
            <option>Clinic / Infirmary</option>
            <option>College of Criminology</option>
            <option>College of Education</option>
            <option>Commission on Audit</option>
            <option>College of Industrial Technology</option>
            <option>Curriculum and Instruction Division</option>
            <option>Disaster Risk Readiness Management Office</option>
            <option>Environmental Science and Agroforestry Program</option>
            <option>Extension Services Unit</option>
            <option>Gender and Development Office</option>
            <option>General Administration and Support Services</option>
            <option>Guidance and Counseling Unit</option>
            <option>Human Resource Management Office</option>
            <option>Informations and Communications Technology Office</option>
            <option>Industry Linkages and Development Office</option>
            <option>Institutional Planning and Development Office</option>
            <option>Library</option>
            <option>Motorpool</option>
            <option>Office of Campus Administrator</option>
            <option>Office of the Student Affairs and Services</option>
            <option>Physical Plant and Development Office</option>
            <option>Publication Office</option>
            <option>Quality Assurance Office</option>
            <option>Reading Center</option>
            <option>Record's Office</option>
            <option>Registrar's Office</option>
            <option>Research and Development Center</option>
            <option>ROTC / NSTP Office</option>
            <option>Sentro ng Wika, Kultura at Sining</option>
            <option>Supply Office</option>
            <option>UMIS</option>
          </select>
          <select id="requestPeriodFilter" aria-label="Filter requests by date" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg">
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month" selected>This month</option>
          </select>
        </div>
        <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter requests by status">
          <button type="button" aria-pressed="true" class="rounded-full bg-cbsua-primary px-3 py-1.5 text-sm font-medium text-white">All requests · 6</button>
          <button type="button" aria-pressed="false" class="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-700 hover:bg-amber-100">Pending · 3</button>
          <button type="button" aria-pressed="false" class="rounded-full bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-100">Approved · 1</button>
          <button type="button" aria-pressed="false" class="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100">Issued · 2</button>
          <button type="button" aria-pressed="false" class="rounded-full bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100">Rejected · 0</button>
          <button type="button" aria-pressed="false" class="rounded-full bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200">Cancelled · 0</button>
        </div>
        <p class="mt-3 text-xs text-cbsua-muted">Find requests by ID, office, employee, date, or status.</p>
      </div>

      <!-- Requests Table -->
      <div id="requestTableCard" class="stat-card mb-6">
        <p class="text-sm text-cbsua-muted mb-4">Request register — One item per request</p>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-cbsua-muted border-b border-cbsua-border">
                <th class="pb-3 font-medium">Request / Date</th>
                <th class="pb-3 font-medium">Office / Recipient</th>
                <th class="pb-3 font-medium">Item / Quantity</th>
                <th class="pb-3 font-medium">Handler</th>
                <th class="pb-3 font-medium">Status</th>
                <th class="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody id="requestTableBody">
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td class="py-3">
                  <p class="font-medium">REQ-2026-10-044</p>
                  <p class="text-cbsua-muted text-xs">16 Oct 2026</p>
                </td>
                <td class="py-3">ICT Office<br /><span class="text-cbsua-muted text-xs">Carlo Mendoza</span></td>
                <td class="py-3">Toner cartridge (ITM-004)<br /><span class="text-cbsua-muted text-xs">2 cartridges</span></td>
                <td class="py-3">R. Rivera</td>
                <td class="py-3"><span class="badge bg-amber-100 text-amber-700">Pending</span></td>
                <td class="py-3"><span class="text-cbsua-muted">Awaiting administrator review</span></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td class="py-3">
                  <p class="font-medium">REQ-2026-10-043</p>
                  <p class="text-cbsua-muted text-xs">16 Oct 2026</p>
                </td>
                <td class="py-3">Clinic — Mid Cruz<br /><span class="text-cbsua-muted text-xs"></span></td>
                <td class="py-3">Ethyl alcohol (ITM-005)<br /><span class="text-cbsua-muted text-xs">8 bottles</span></td>
                <td class="py-3">R. Rivera</td>
                <td class="py-3"><span class="badge bg-amber-100 text-amber-700">Pending</span></td>
                <td class="py-3"><span class="text-cbsua-muted">Awaiting administrator review</span></td>
              </tr>
              <tr class="border-b border-cbsua-border/50 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td class="py-3">
                  <p class="font-medium">REQ-2026-10-042</p>
                  <p class="text-cbsua-muted text-xs">15 Oct 2026</p>
                </td>
                <td class="py-3">Registrar's Office<br /><span class="text-cbsua-muted text-xs">Ana Santos</span></td>
                <td class="py-3">Bond paper, letter (ITM-002)<br /><span class="text-cbsua-muted text-xs">30 reams</span></td>
                <td class="py-3">R. Rivera</td>
                <td class="py-3"><span class="badge bg-green-100 text-green-700">Approved</span></td>
                <td class="py-3"><a href="issue_supply.html" class="text-cbsua-primary hover:underline">Issue →</a></td>
              </tr>
              <tr class="hover:bg-gray-50 dark:hover:bg-gray-700">
                <td class="py-3">
                  <p class="font-medium">REQ-2026-10-041</p>
                  <p class="text-cbsua-muted text-xs">15 Oct 2026</p>
                </td>
                <td class="py-3">Accounting Office<br /><span class="text-cbsua-muted text-xs">Leo Ramos</span></td>
                <td class="py-3">Bond paper, A4 (ITM-001)<br /><span class="text-cbsua-muted text-xs">20 reams</span></td>
                <td class="py-3">R. Rivera</td>
                <td class="py-3"><span class="badge bg-amber-100 text-amber-700">Pending</span></td>
                <td class="py-3"><span class="text-cbsua-muted">Awaiting administrator review</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex flex-col gap-3 text-sm text-cbsua-muted sm:flex-row sm:items-center sm:justify-between">
          <p id="requestPageSummary">Showing 1–4 of 4 requests · Sorted by newest request</p>
          <nav id="requestPagination" class="flex flex-nowrap items-center justify-center gap-2 overflow-x-auto sm:justify-end" aria-label="Stock request pages"></nav>
        </div>
      </div>

      <!-- Info Panel -->
      <div class="stat-card bg-cbsua-light border-cbsua-primary/20">
        <h5 class="font-semibold mb-2">A controlled path to issuance</h5>
        <p class="text-sm text-cbsua-muted mb-3">Every request has an accountable office and employee.</p>
        <div class="flex gap-3 text-sm mb-3">
          <span class="px-3 py-1 bg-white rounded-full">Pending</span>
          <span>→</span>
          <span class="px-3 py-1 bg-cbsua-primary text-white rounded-full">Approved</span>
          <span>→</span>
          <span class="px-3 py-1 bg-white rounded-full">Issued</span>
        </div>
        <p class="text-xs text-cbsua-muted">Pending requests are reviewed first. Issuances become available only after approval and a fresh stock check.</p>
        <div class="mt-3 p-3 bg-amber-50 border-l-4 border-amber-400 rounded-r-lg">
          <p class="font-medium text-sm">REQ-2026-10-041 needs a stock review</p>
          <p class="text-xs text-cbsua-muted mt-1">20 reams of A4 requested, only 18 are available. Keep pending until quantity is revised or stock is received.</p>
        </div>
      </div>
    </main>
  </div>

  <!-- New Request Modal -->
  <div id="requestModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 hidden">
    <div class="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 m-4">
      <div class="flex justify-between items-center mb-6">
      <h3 class="text-xl font-bold" data-request-dialog-title data-default-title="Create an office stock request">Create an office stock request</h3>
        <button type="button" data-close-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
    <section data-request-classification-step aria-labelledby="requestClassificationTitle">
      <h4 id="requestClassificationTitle" class="font-semibold">Choose a Supply Classification</h4>
      <p class="mt-1 mb-4 text-sm text-cbsua-muted">Select the classification to open its matching request form.</p>
      <div class="grid gap-3 sm:grid-cols-3">
        <button type="button" data-select-supply-classification="consumable" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Consumable</span>
          <span class="mt-1 block text-sm text-cbsua-muted">RIS · Requisition and Issue Slip</span>
        </button>
        <button type="button" data-select-supply-classification="semi-expendable" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Semi-expendable</span>
          <span class="mt-1 block text-sm text-cbsua-muted">ICS · Inventory Custodian Slip</span>
        </button>
        <button type="button" data-select-supply-classification="fixed-asset" class="rounded-lg border border-cbsua-border p-4 text-left hover:border-cbsua-primary hover:bg-cbsua-pale">
          <span class="block font-semibold">Fixed Asset</span>
          <span class="mt-1 block text-sm text-cbsua-muted">PAR · Property Acknowledgment Receipt</span>
        </button>
      </div>
    </section>
    <form id="requestForm" class="space-y-5" hidden>
      <div>
        <label class="block font-medium mb-2" for="requestId">Request ID</label>
        <input id="requestId" name="requestId" type="text" class="w-full rounded-lg border border-cbsua-border bg-gray-50 px-4 py-2.5" readonly />
      </div>
      <input id="requestDate" name="requestDate" type="hidden" value="" />
      <input id="requestSupplyClassification" name="supplyClassification" type="hidden" />
      <input id="requestFormDocumentType" name="documentType" type="hidden" />
      <div class="flex items-center justify-between gap-3 rounded-lg bg-cbsua-pale p-3" role="status" aria-live="polite">
        <p data-request-form-summary class="font-medium"></p>
        <button type="button" data-change-supply-classification class="shrink-0 text-sm font-medium text-cbsua-primary hover:underline">Change</button>
      </div>
      <p class="text-sm text-cbsua-muted">Fund Cluster, P.O. No., and IAR Number are generated on submission and shown in the saved request.</p>
        <div>
          <label class="block font-medium mb-2">Requesting office *</label>
          <input id="requestOffice" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-50" value="Supply Office" readonly required />
        </div>
        <div>
          <label class="block font-medium mb-2" for="requestRecipient">Requesting employee *</label>
          <input id="requestRecipient" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="Employee receiving the supplies" autocomplete="name" required />
        </div>
        <div>
          <label class="block font-medium mb-2" for="requestEmployeeId">Requesting employee ID *</label>
          <input id="requestEmployeeId" type="text" aria-describedby="requestEmployeeIdHint" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="Enter the employee ID" minlength="3" maxlength="24" pattern="[A-Za-z0-9\\-]+" autocomplete="off" required />
          <p id="requestEmployeeIdHint" class="mt-1 text-xs text-cbsua-muted">Use 3–24 letters, numbers, or hyphens.</p>
        </div>
        <div>
          <label class="block font-medium mb-2">Requested item *</label>
          <select id="requestItem" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" required>
            <option>ITM-001 — Bond paper, A4 (18 reams available)</option>
            <option>ITM-002 — Bond paper, letter (240 reams available)</option>
            <option>ITM-003 — Ballpen per pack (24 packs available)</option>
            <option>ITM-004 — Toner cartridge (12 cartridges available)</option>
            <option>ITM-005 — Ethyl alcohol, 500mL (36 bottles available)</option>
          </select>
        </div>
        <div>
          <label class="block font-medium mb-2">Requested quantity *</label>
          <input id="requestQuantity" type="number" min="1" step="1" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" value="1" required />
          <p data-quarterly-request-limit class="mt-1 text-xs text-cbsua-muted" aria-live="polite">Quarterly request limits are assigned by the administrator for each office and item.</p>
        </div>
        <div>
          <label class="block font-medium mb-2">Purpose / Remarks</label>
          <textarea id="requestRemarks" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" rows="2" placeholder="Briefly describe intended use"></textarea>
        </div>
        <div data-request-classification-fields="semi-expendable" hidden>
          <div class="space-y-4 rounded-lg border border-cbsua-border p-4">
            <h4 class="font-semibold">ICS form details</h4>
            <div>
              <label class="mb-2 block font-medium" for="requestIcsSpecifications">Item specifications *</label>
              <textarea id="requestIcsSpecifications" rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="semi-expendable" placeholder="Describe the item and its identifying features"></textarea>
            </div>
            <input id="requestIcsPurchaseOrderNumber" type="hidden" />
            <input id="requestIcsPurchaseOrderDate" type="hidden" />
            <input id="requestIcsIarNumber" type="hidden" />
            <input id="requestIcsIarDate" type="hidden" />
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-2 block font-medium" for="requestUsefulLife">Estimated useful life (years) *</label>
                <input id="requestUsefulLife" type="number" min="1" step="0.5" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="semi-expendable" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsUnitCost">Unit cost</label>
                <input id="requestIcsUnitCost" type="number" min="0" step="0.01" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsSupplier">Supplier</label>
                <select id="requestIcsSupplier" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5">
                  <option value="">Choose a supplier</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestIcsDeliveryReceiptDate">DR Date</label>
                <input id="requestIcsDeliveryReceiptDate" type="date" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
            </div>
            <p class="text-xs text-cbsua-muted">Unit cost is used to calculate the total cost on the ICS.</p>
          </div>
        </div>
        <div data-request-classification-fields="fixed-asset" hidden>
          <div class="space-y-4 rounded-lg border border-cbsua-border p-4">
            <h4 class="font-semibold">PAR form details</h4>
            <div>
              <label class="mb-2 block font-medium" for="requestSpecifications">Description *</label>
              <textarea id="requestSpecifications" rows="2" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" data-classification-required="fixed-asset" placeholder="Describe the property for the PAR"></textarea>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-2 block font-medium" for="requestParPropertyNumber">Property Number</label>
                <input id="requestParPropertyNumber" type="text" maxlength="80" placeholder="Generated when submitted" readonly class="w-full rounded-lg border border-cbsua-border bg-gray-50 px-4 py-2.5" />
                <p class="mt-1 text-xs text-cbsua-muted">Assigned automatically when the request is submitted.</p>
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParDateAcquired">Date Acquired</label>
                <input id="requestParDateAcquired" type="date" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParAmount">Amount</label>
                <input id="requestParAmount" type="number" min="0" step="0.01" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5" />
              </div>
              <div>
                <label class="mb-2 block font-medium" for="requestParSupplier">Supplier</label>
                <select id="requestParSupplier" class="w-full rounded-lg border border-cbsua-border px-4 py-2.5">
                  <option value="">Choose a supplier</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-modal class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">Submit request</button>
        </div>
      </form>
    </div>
  </div>

</body>
</html>`,

  "suppliers.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Suppliers — CBSUA Supply IMS</title>
  <script src="/theme-init.js"></script>
  <script type="module" src="../Javascript/records.ts"></script>
  <script type="module" src="../Javascript/suppliers.ts"></script>
  <script type="module" src="../Javascript/accounts.ts"></script>
  <script type="module" src="../Javascript/react-loader.ts"></script>
  <script type="module" src="../Javascript/script.ts"></script>
  <link rel="stylesheet" href="../CSS/style.css" />
  <script type="module" src="../Javascript/form-validation.ts"></script>

</head>
<body class="font-sans bg-gray-50 min-h-screen">
  <div class="flex">
    <!-- Sidebar -->
    <aside class="w-64 h-screen bg-cbsua-dark text-white p-4 fixed left-0 top-0 z-40 flex flex-col overflow-hidden transition-transform lg:translate-x-0 -translate-x-full" id="sidebar">
      <div class="mb-3 shrink-0">
        <div class="flex items-center gap-2 mb-4">
          <img src="../Image/logo.png" alt="CBSUA" class="w-9 h-auto" />
          <div>
            <h6 class="font-semibold">CBSUA</h6>
            <p class="text-white/50 text-xs">Sipocot Campus</p>
          </div>
        </div>
        <p class="uppercase text-xs text-white/50 mb-2">Supply Office</p>
        <p class="text-white/70 text-sm mb-6">Inventory management system</p>
      </div>

      <nav class="flex-1 min-h-0 overflow-hidden">
        <p class="uppercase text-xs text-white/40 mb-2">Workspace</p>
        <a href="dashboard.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 18V9m6 9V5m6 13V12m4 6H4" stroke-linecap="round" stroke-linejoin="round"/></svg> Dashboard
        </a>
        <a href="inventory.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm9 13.5v-9m9-4.5-9 4.5-9-4.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Inventory
        </a>
        <a href="stock_request.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 4.5h6M8 3.5h8a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a1 1 0 0 1 1-1h2Zm-1 7h8M7 11h8M7 15h6" stroke-linecap="round" stroke-linejoin="round"/></svg> Stock Requests
          <span class="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">3</span>
        </a>
        <a href="issue_supply.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M9 12.5l2 2 4-5m-7.5 9.5h9a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" stroke-linecap="round" stroke-linejoin="round"/></svg> Issue Supplies
        </a>
        <a href="receive_stock.html" class="sidebar-link">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M12 4v8m0 0 3.5-3.5M12 12l-3.5-3.5M5 17.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg> Receive Stock
        </a>
        <a href="suppliers.html" class="sidebar-link active">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M4 20V7.5L12 4l8 3.5V20M8 20v-6h8v6M10 10h.01M14 10h.01M10 13h.01M14 13h.01" stroke-linecap="round" stroke-linejoin="round"/></svg> Suppliers
        </a>
      </nav>
      <div class="mt-auto shrink-0 pt-3 border-t border-white/10">
        <button type="button" class="sidebar-link" data-open-settings><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M12 3.5v2.2m0 14.6v2.2m8.5-8.5h-2.2M5.7 12H3.5m14.9-6.4-1.5 1.5M8.1 15.9l-1.5 1.5m0-11.8 1.5 1.5m7.8 7.8 1.5 1.5M12 8.5A3.5 3.5 0 1 1 12 15.5A3.5 3.5 0 0 1 12 8.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Settings</button>
        <button type="button" class="sidebar-link" data-open-help><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><path d="M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> Help?</button>
        <a href="index.html" class="sidebar-link" data-sign-out>
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d="M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Sign out
        </a>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 ml-0 lg:ml-64 p-6 pt-16 lg:pt-6">
      <div class="flex justify-between items-center mb-8">
        <div>
          <h4 class="text-cbsua-muted text-sm">Supply Office / Suppliers</h4>
          <h2 class="text-2xl font-bold mt-1">Supplier directory</h2>
          <p class="text-cbsua-muted text-sm">Manage supplier records used in receiving and inventory registers.</p>
        </div>
        <button type="button" data-open-modal class="px-4 py-2 bg-cbsua-primary text-white rounded-lg text-sm font-medium hover:bg-green-700">
          + Add supplier
        </button>
      </div>

      <section id="supplierStatistics" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" aria-busy="true">
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Total suppliers</p>
          <p id="supplierTotalCount" class="text-3xl font-bold mt-1">0</p>
          <p class="text-xs text-cbsua-muted mt-1">Registered suppliers</p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Active suppliers</p>
          <p id="supplierActiveCount" class="text-3xl font-bold mt-1">0</p>
          <p class="text-xs text-cbsua-muted mt-1">Available for receiving</p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Items linked</p>
          <p id="supplierItemsLinkedCount" class="text-3xl font-bold mt-1">0</p>
          <p class="text-xs text-cbsua-muted mt-1">Inventory items assigned to suppliers</p>
        </div>
        <div class="stat-card">
          <p class="text-cbsua-muted text-sm">Receiving records</p>
          <p id="supplierReceivingCount" class="text-3xl font-bold mt-1">0</p>
          <p class="text-xs text-cbsua-muted mt-1">Saved delivery transactions</p>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-6">
        <!-- Supplier List -->
        <div class="stat-card">
          <div class="flex justify-between items-center mb-4">
            <h5 class="font-semibold">Registered suppliers</h5>
            <p id="supplierRecordCount" class="text-sm text-cbsua-muted">0 supplier records</p>
          </div>
          <div class="relative mb-4">
            <label class="sr-only" for="supplierSearch">Search suppliers</label>
            <input id="supplierSearch" type="search" autocomplete="off" placeholder="Search supplier name, category, contact, phone, or email..." class="w-full rounded-lg border border-cbsua-border px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-cbsua-primary/25" />
          </div>
          <p id="supplierSearchEmpty" hidden class="py-8 text-center text-sm text-cbsua-muted" role="status" aria-live="polite"></p>
          <div id="supplierCardList" class="space-y-4">
            <!-- Supplier Card 1 -->
            <div class="border border-cbsua-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              <div class="flex justify-between items-start">
                <div>
                  <h6 class="font-bold">SUP-001 — Bicol Office Depot</h6>
                  <p class="text-sm text-cbsua-muted mt-1">Office & school supplies, paper, stationery</p>
                </div>
                <span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active</span>
              </div>
              <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <p class="text-cbsua-muted text-xs">Contact person</p>
                  <p>Maria Cruz — Procurement</p>
                </div>
                <div>
                  <p class="text-cbsua-muted text-xs">Phone / Email</p>
                  <p>0917-XXX-XXXX · bod@example.ph</p>
                </div>
                <div class="sm:col-span-2">
                  <p class="text-cbsua-muted text-xs">Address</p>
                  <p>National Highway, Sipocot, Camarines Sur</p>
                </div>
              </div>
              <div class="mt-3 flex gap-3 text-sm">
                <span class="text-cbsua-muted">Used in: <strong>8 items</strong> · <strong>12 deliveries</strong></span>
                <a href="#" class="ml-auto text-cbsua-primary hover:underline">Edit →</a>
              </div>
            </div>

            <!-- Supplier Card 2 -->
            <div class="border border-cbsua-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              <div class="flex justify-between items-start">
                <div>
                  <h6 class="font-bold">SUP-002 — Sipocot Print Supply</h6>
                  <p class="text-sm text-cbsua-muted mt-1">Printers, toner, ink, printing services</p>
                </div>
                <span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active</span>
              </div>
              <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <p class="text-cbsua-muted text-xs">Contact person</p>
                  <p>Juan Reyes — Manager</p>
                </div>
                <div>
                  <p class="text-cbsua-muted text-xs">Phone / Email</p>
                  <p>0918-XXX-XXXX · sps@example.ph</p>
                </div>
                <div class="sm:col-span-2">
                  <p class="text-cbsua-muted text-xs">Address</p>
                  <p>Barangay San Vicente, Sipocot, Camarines Sur</p>
                </div>
              </div>
              <div class="mt-3 flex gap-3 text-sm">
                <span class="text-cbsua-muted">Used in: <strong>2 items</strong> · <strong>4 deliveries</strong></span>
                <a href="#" class="ml-auto text-cbsua-primary hover:underline">Edit →</a>
              </div>
            </div>

            <!-- Supplier Card 3 -->
            <div class="border border-cbsua-border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              <div class="flex justify-between items-start">
                <div>
                  <h6 class="font-bold">SUP-003 — Camarines Essentials</h6>
                  <p class="text-sm text-cbsua-muted mt-1">Medical, hygiene, cleaning supplies</p>
                </div>
                <span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active</span>
              </div>
              <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <p class="text-cbsua-muted text-xs">Contact person</p>
                  <p>Ana Santos — Sales Officer</p>
                </div>
                <div>
                  <p class="text-cbsua-muted text-xs">Phone / Email</p>
                  <p>0915-XXX-XXXX · ce@example.ph</p>
                </div>
                <div class="sm:col-span-2">
                  <p class="text-cbsua-muted text-xs">Address</p>
                  <p>Centro, Sipocot, Camarines Sur</p>
                </div>
              </div>
              <div class="mt-3 flex gap-3 text-sm">
                <span class="text-cbsua-muted">Used in: <strong>3 items</strong> · <strong>6 deliveries</strong></span>
                <a href="#" class="ml-auto text-cbsua-primary hover:underline">Edit →</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <!-- Add Supplier Modal -->
  <div id="supplierModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 hidden">
    <div class="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-xl font-bold">Register new supplier</h3>
        <button type="button" data-close-modal class="text-cbsua-muted hover:text-black" aria-label="Close dialog">✕</button>
      </div>
      <form id="supplierForm" class="space-y-4">
        <div>
          <label for="supplierId" class="block font-medium mb-2">Supplier ID</label>
          <input id="supplierId" type="text" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg bg-gray-100" placeholder="Generated automatically" readonly />
        </div>
        <div>
          <label for="supplierName" class="block font-medium mb-2">Company / Business Name *</label>
          <input id="supplierName" type="text" name="supplierName" autocomplete="organization" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="e.g. Sipocot Trading Center" required />
        </div>
        <div>
          <label for="supplierCategory" class="block font-medium mb-2">Business / Products</label>
          <input id="supplierCategory" type="text" name="supplierCategory" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="e.g. Furniture, Electrical supplies" />
        </div>
        <div>
          <label for="contactPerson" class="block font-medium mb-2">Contact Person *</label>
          <input id="contactPerson" type="text" name="contactPerson" autocomplete="name" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="Full name and position" required />
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="phoneNumber" class="block font-medium mb-2">Phone / Mobile Number *</label>
            <input id="phoneNumber" type="tel" name="phoneNumber" inputmode="numeric" autocomplete="tel" maxlength="11" pattern="09[0-9]{9}" aria-describedby="phoneNumberHint" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="09098016531" required />
            <p id="phoneNumberHint" class="mt-1 text-xs text-cbsua-muted">Enter 11 digits starting with 09.</p>
          </div>
          <div>
            <label for="emailAddress" class="block font-medium mb-2">Email Address *</label>
            <input id="emailAddress" type="email" name="emailAddress" autocomplete="email" maxlength="254" aria-describedby="emailAddressHint" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" placeholder="name@gmail.com" required />
            <p id="emailAddressHint" class="mt-1 text-xs text-cbsua-muted">Use a valid public or institutional email domain.</p>
          </div>
        </div>
        <div>
          <label for="supplierAddress" class="block font-medium mb-2">Full Address *</label>
          <textarea id="supplierAddress" name="supplierAddress" autocomplete="street-address" class="w-full px-4 py-2.5 border border-cbsua-border rounded-lg" rows="2" placeholder="Barangay, Municipality, Province" required></textarea>
        </div>
        <div>
          <label for="supplierLogo" class="block font-medium mb-2">Business logo (optional)</label>
          <input id="supplierLogo" name="supplierLogo" type="file" accept="image/png,image/jpeg,image/webp" class="w-full rounded-lg border border-cbsua-border px-3 py-2" aria-describedby="supplierLogoHint" />
          <p id="supplierLogoHint" class="mt-1 text-xs text-cbsua-muted">PNG, JPG, or WebP; maximum file size 10 MB.</p>
          <div class="mt-3 flex items-center gap-3" data-supplier-logo-preview hidden>
            <img class="h-16 w-16 rounded-lg border border-cbsua-border bg-white object-contain p-1" alt="Supplier business logo preview" />
            <button type="button" class="text-sm text-red-600 hover:underline" data-remove-supplier-logo>Remove logo</button>
          </div>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" data-close-modal class="px-4 py-2 border border-cbsua-border rounded-lg font-medium hover:bg-gray-50">Cancel</button>
          <button type="submit" class="px-4 py-2 bg-cbsua-primary text-white rounded-lg font-medium hover:bg-green-700">Save supplier</button>
        </div>
      </form>
    </div>
  </div>

</body>
</html>`,
  "privacy.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy — CBSUA Supply Office IMS</title>
</head>
<body class="legal-page">
  <header class="legal-header">
    <div class="legal-header-inner">
      <a class="legal-brand" href="/src/html/index.html" aria-label="CBSUA Supply Office sign in">
        <img src="../Image/logo.png" alt="" />
        <span>
          <strong>CBSUA</strong>
          <small>Supply Office IMS</small>
        </span>
      </a>
      <a class="legal-back" href="/src/html/index.html">
        <span aria-hidden="true">←</span> Back to sign in
      </a>
    </div>
  </header>

  <main class="legal-main">
    <div class="legal-hero">
      <p class="legal-eyebrow">Legal information</p>
      <h1>Privacy Policy and Cookie Notice</h1>
      <p class="legal-summary">How the CBSUA Sipocot Campus Supply Office system handles account, operational, and session information.</p>
      <div class="legal-meta"><span>Policy</span><span>Effective December 9, 2026</span></div>
    </div>

    <div class="legal-layout">
      <aside class="legal-toc" aria-label="On this page">
        <p>On this page</p>
        <nav>
          <a href="#information">Information handled</a>
          <a href="#usage">How information is used</a>
          <a href="#cookies">Cookies and analytics</a>
          <a href="#storage">Storage and access</a>
          <a href="#questions">Questions and corrections</a>
        </nav>
      </aside>

      <article class="legal-document">
        <section class="legal-section" id="information">
          <h2><span>01</span>Information this system handles</h2>
          <p>For official supply-office work, the system stores account and profile details such as name, username, employee ID, office, position, and institutional email. It also stores inventory, supplier, stock-request, receipt, issuance, and related audit records entered by authorized users.</p>
          <p>Email verification codes are temporary. Uploaded supplier logos and profile images are stored with their account records; delivery attachments are not uploaded and only the selected filename is recorded.</p>
        </section>

        <section class="legal-section" id="usage">
          <h2><span>02</span>How information is used</h2>
          <p>Information is used to provide authenticated access, verify institutional email addresses, manage inventory and transactions, support approvals, and protect the service. Access to institutional records is limited by the account's assigned role and office.</p>
        </section>

        <section class="legal-section" id="cookies">
          <h2><span>03</span>Cookies and analytics</h2>
          <p>An essential, HttpOnly session cookie keeps users signed in. It uses SameSite=Lax and is marked Secure when the site is served over HTTPS. Choosing “Remember me” extends the session duration. A separate first-party preference cookie remembers that this notice was acknowledged.</p>
          <div class="legal-callout">
            <strong>Analytics are not currently active.</strong>
            <p>The system does not currently load third-party analytics tools or set analytics cookies. The cookie banner is an informational notice; acknowledging it does not enable tracking.</p>
          </div>
        </section>

        <section class="legal-section" id="storage">
          <h2><span>04</span>Storage, access, and retention</h2>
          <p>Records are stored in the application's configured database and are available to authorized Supply Office administrators and staff as required for their duties. Email delivery and hosting providers may process information needed to operate the service. Official records should be retained and managed according to applicable CBSUA policies and records-retention requirements.</p>
          <p>The system uses access controls and session protections, but no internet-connected system can guarantee absolute security. Do not share your password or use another person's account.</p>
        </section>

        <section class="legal-section" id="questions">
          <h2><span>05</span>Questions or corrections</h2>
          <p>For questions about an account or information in the system, contact the CBSUA Sipocot Campus Supply Office through the university's established channels.</p>
        </section>

        <nav class="legal-footer-nav" aria-label="Related legal documents">
          <span>Related document</span>
          <a href="/src/html/terms.html">Terms and Conditions <span aria-hidden="true">→</span></a>
        </nav>
      </article>
    </div>
  </main>
</body>
</html>`,
  "terms.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Terms and Conditions — CBSUA Supply Office IMS</title>
</head>
<body class="legal-page">
  <header class="legal-header">
    <div class="legal-header-inner">
      <a class="legal-brand" href="/src/html/index.html" aria-label="CBSUA Supply Office sign in">
        <img src="../Image/logo.png" alt="" />
        <span>
          <strong>CBSUA</strong>
          <small>Supply Office IMS</small>
        </span>
      </a>
      <a class="legal-back" href="/src/html/index.html">
        <span aria-hidden="true">←</span> Back to sign in
      </a>
    </div>
  </header>

  <main class="legal-main">
    <div class="legal-hero">
      <p class="legal-eyebrow">Legal information</p>
      <h1>Terms and Conditions</h1>
      <p class="legal-summary">Rules and responsibilities for authorized use of the CBSUA Sipocot Campus Supply Office system.</p>
      <div class="legal-meta"><span>Terms</span><span>Effective December 9, 2026</span></div>
    </div>

    <div class="legal-layout">
      <aside class="legal-toc" aria-label="On this page">
        <p>On this page</p>
        <nav>
          <a href="#authorized">Authorized use</a>
          <a href="#responsibilities">Account responsibilities</a>
          <a href="#records">Records and availability</a>
          <a href="#privacy">Privacy</a>
          <a href="#support">Access and support</a>
        </nav>
      </aside>

      <article class="legal-document">
        <section class="legal-section" id="authorized">
          <h2><span>01</span>Authorized use</h2>
          <p>This system is for authorized CBSUA Sipocot Campus supply and inventory activities. Use your own account, provide accurate information, and access only records permitted by your assigned role and office.</p>
        </section>

        <section class="legal-section" id="responsibilities">
          <h2><span>02</span>Account responsibilities</h2>
          <ul class="legal-list">
            <li>Keep your password and verification codes private, and sign out when finished on a shared device.</li>
            <li>Notify the Supply Office if your account may have been used without authorization or your profile details need correction.</li>
            <li>Do not attempt to bypass access controls, interfere with service availability, or enter false or unauthorized transaction records.</li>
          </ul>
        </section>

        <section class="legal-section" id="records">
          <h2><span>03</span>Records and availability</h2>
          <p>Inventory entries, requests, receipts, issuances, and approvals are official operational records. Users are responsible for the accuracy of information they submit and must follow applicable university procedures. The system may be unavailable during maintenance or service interruptions.</p>
        </section>

        <section class="legal-section" id="privacy">
          <h2><span>04</span>Privacy</h2>
          <p>System information and essential session cookies are handled as described in the <a href="/src/html/privacy.html">Privacy Policy and Cookie Notice</a>. Analytics tracking is not currently active.</p>
        </section>

        <section class="legal-section" id="support">
          <h2><span>05</span>Access and support</h2>
          <p>Access may be reviewed or suspended when an account is no longer authorized or these terms are not followed. Contact the CBSUA Sipocot Campus Supply Office through the university's established channels for account or operational support.</p>
        </section>

        <nav class="legal-footer-nav" aria-label="Related legal documents">
          <span>Related document</span>
          <a href="/src/html/privacy.html">Privacy Policy <span aria-hidden="true">→</span></a>
        </nav>
      </article>
    </div>
  </main>
</body>
</html>`,
  "404.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page Not Found — CBSUA Supply Office IMS</title>
</head>
<body class="min-h-screen">
  <main class="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
    <p class="text-sm font-semibold uppercase tracking-wide text-cbsua-primary">CBSUA Supply Office IMS</p>
    <p class="mt-6 text-7xl font-bold text-cbsua-primary" aria-hidden="true">404</p>
    <h1 class="mt-3 text-2xl font-bold">Page not found</h1>
    <p class="mt-2 text-cbsua-muted">The page may have moved, or the address may be incorrect.</p>
    <a class="mt-6 rounded-lg bg-cbsua-primary px-5 py-3 font-medium text-white hover:bg-green-700" href="/src/html/index.html">Return to sign in</a>
    <nav class="mt-8 flex gap-4 text-sm">
      <a class="text-cbsua-primary underline" href="/src/html/privacy.html">Privacy Policy</a>
      <a class="text-cbsua-primary underline" href="/src/html/terms.html">Terms</a>
    </nav>
  </main>
</body>
</html>`
};
