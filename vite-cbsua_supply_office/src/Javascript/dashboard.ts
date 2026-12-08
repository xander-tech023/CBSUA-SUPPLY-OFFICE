import Chart from 'chart.js/auto';

const reportHeaderUrl = new URL('../Image/form-header.png', import.meta.url).href;

document.addEventListener('DOMContentLoaded', () => {
  const { getLocalRecords } = window.IMS;
  const notificationToggle = document.getElementById('notificationToggle');
  const notificationPanel = document.getElementById('notificationPanel');
  const notificationBadge = document.getElementById('notificationBadge');
  const notificationSummary = document.getElementById('notificationSummary');
  const notificationList = document.getElementById('notificationList');
  let canManagePasswordResets = window.IMS.currentUser?.role === 'admin';
  const canvas = document.getElementById('stockChart');
  const chartDescription = canvas?.closest('.stat-card')?.querySelector('p.text-xs');
  const demandCanvas = document.getElementById('dashboardMovementChart');
  const demandItemFilter = document.getElementById('dashboardMovementItem');
  const demandDescription = document.getElementById('dashboardMovementDescription');
  const requestedTotal = document.getElementById('dashboardRequestedTotal');
  const issuedTotal = document.getElementById('dashboardIssuedTotal');
  const receivedTotal = document.getElementById('dashboardReceivedTotal');
  const exportDailyReport = document.getElementById('exportDailyReport');
  const stats = [...document.querySelectorAll('main .stat-card')].slice(0, 4);
  const transactionBody = document.querySelector('#transactions tbody');
  const attentionBody = document.getElementById('dashboardAttentionBody');
  let chart = null;
  let demandChart = null;

  function updateDailyReportAccess(role = window.IMS.currentUser?.role) {
    if (exportDailyReport) exportDailyReport.hidden = role !== 'staff';
  }

  function showPasswordResetActionError(error) {
    const message = error instanceof Error && error.message
      ? error.message
      : 'The password reset request could not be updated.';
    window.IMS.showToast(message);
  }

  function renderPasswordResetNotifications() {
    if (!notificationList || !notificationBadge || !notificationSummary) return;
    const requests = window.IMS.accounts.readPasswordResetRequests()
      .filter(request => request.status === 'Pending' && ['staff', 'end-user'].includes(request.role));
    notificationList.replaceChildren();
    notificationBadge.textContent = String(requests.length);
    notificationBadge.classList.toggle('hidden', requests.length === 0);
    notificationSummary.textContent = requests.length
      ? `${requests.length} password change request${requests.length === 1 ? '' : 's'}`
      : 'No active alerts';

    if (!requests.length) {
      const empty = document.createElement('p');
      empty.className = 'px-4 py-6 text-center text-sm text-cbsua-muted';
      empty.textContent = 'No pending password change requests.';
      notificationList.append(empty);
      return;
    }

    requests.forEach(request => {
      const item = document.createElement('article');
      item.className = 'border-b border-cbsua-border px-4 py-3 last:border-b-0';
      const title = document.createElement('p');
      title.className = 'font-medium';
      title.textContent = 'Password change request';
      const account = document.createElement('p');
      account.className = 'mt-1 text-sm';
      account.textContent = `${request.accountName || request.username} (@${request.username})`;
      const date = document.createElement('p');
      date.className = 'mt-1 text-xs text-cbsua-muted';
      date.textContent = new Date(request.requestedAt).toLocaleString();
      item.append(title, account, date);
      if (canManagePasswordResets) {
        const actions = document.createElement('div');
        actions.className = 'mt-3 flex gap-2';
        const rejectButton = document.createElement('button');
        rejectButton.type = 'button';
        rejectButton.className = 'rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50';
        rejectButton.textContent = 'Reject';
        rejectButton.addEventListener('click', () => {
          window.IMS.accounts.rejectPasswordReset(request.id)
            .then(() => window.IMS.showToast(`Password change request for ${request.username} rejected.`))
            .catch(showPasswordResetActionError);
        });
        const approveButton = document.createElement('button');
        approveButton.type = 'button';
        approveButton.className = 'rounded-lg bg-cbsua-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700';
        approveButton.textContent = 'Approve';
        approveButton.addEventListener('click', () => {
          window.IMS.accounts.approvePasswordReset(request.id)
            .then(() => window.IMS.showToast(`Password change request for ${request.username} approved.`))
            .catch(showPasswordResetActionError);
        });
        actions.append(rejectButton, approveButton);
        item.append(actions);
      } else {
        const note = document.createElement('p');
        note.className = 'mt-2 text-xs text-cbsua-muted';
        note.textContent = 'Awaiting administrator review.';
        item.append(note);
      }
      notificationList.append(item);
    });
  }

  notificationToggle?.addEventListener('click', () => {
    const isOpen = !notificationPanel?.classList.contains('hidden');
    notificationPanel?.classList.toggle('hidden', isOpen);
    notificationToggle.setAttribute('aria-expanded', String(!isOpen));
  });
  document.addEventListener('click', event => {
    if (!notificationPanel || notificationPanel.classList.contains('hidden')) return;
    if (!event.target.closest('#notificationToggle') && !event.target.closest('#notificationPanel')) {
      notificationPanel.classList.add('hidden');
      notificationToggle?.setAttribute('aria-expanded', 'false');
    }
  });
  window.addEventListener('ims:password-reset-updated', renderPasswordResetNotifications);
  window.addEventListener('ims:current-user-ready', event => {
    canManagePasswordResets = event.detail?.role === 'admin';
    updateDailyReportAccess(event.detail?.role);
    renderPasswordResetNotifications();
  });
  updateDailyReportAccess();
  renderPasswordResetNotifications();

  function makeCell(text) {
    const cell = document.createElement('td');
    cell.className = 'py-3';
    cell.textContent = text;
    return cell;
  }

  function getMovementData() {
    const receipts = getLocalRecords('receipts');
    const issuances = getLocalRecords('issuances');
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, index) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index));
    const keyFor = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const totals = Object.fromEntries(days.map(date => [keyFor(date), { received: 0, issued: 0 }]));
    const addTotals = (records, type, dateField) => records.forEach(record => {
      const value = record[dateField] || record.createdAt;
      const dateKey = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)
        ? value.slice(0, 10)
        : keyFor(new Date(value));
      if (totals[dateKey]) totals[dateKey][type]++;
    });
    addTotals(receipts, 'received', 'receivedDate');
    addTotals(issuances, 'issued', 'date');
    const labels = days.map(date => new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(date));
    if (chartDescription) {
      const formatDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });
      chartDescription.textContent = `Transaction counts · ${formatDate.format(days[0])}–${formatDate.format(days[6])}`;
    }
    return {
      labels,
      received: days.map(date => totals[keyFor(date)].received),
      issued: days.map(date => totals[keyFor(date)].issued),
      totalReceived: receipts.length,
      totalIssued: issuances.length
    };
  }

  function getItemMovementData(itemId) {
    const items = getLocalRecords('items');
    const selectedItem = items.find(item => String(item.id) === String(itemId)) || null;
    const today = new Date();
    const days = Array.from({ length: 30 }, (_, index) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29 + index));
    const keyFor = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const totals = Object.fromEntries(days.map(date => [
      keyFor(date),
      { requested: 0, issued: 0, received: 0 }
    ]));
    const addTotals = (records, type, dateField) => records.forEach(record => {
      if (!selectedItem || String(record.itemId) !== String(selectedItem.id)) return;
      const value = record[dateField] || record.createdAt;
      if (!value) return;
      let dateKey;
      if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        dateKey = value.slice(0, 10);
      } else {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return;
        dateKey = keyFor(date);
      }
      if (!totals[dateKey]) return;
      const quantity = Number.parseFloat(String(record.quantity));
      if (Number.isFinite(quantity) && quantity > 0) totals[dateKey][type] += quantity;
    });
    addTotals(getLocalRecords('requests'), 'requested', 'date');
    addTotals(getLocalRecords('issuances'), 'issued', 'date');
    addTotals(getLocalRecords('receipts'), 'received', 'receivedDate');
    return {
      selectedItem,
      labels: days.map(date => new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(date)),
      requested: days.map(date => totals[keyFor(date)].requested),
      issued: days.map(date => totals[keyFor(date)].issued),
      received: days.map(date => totals[keyFor(date)].received),
      totalRequested: days.reduce((sum, date) => sum + totals[keyFor(date)].requested, 0),
      totalIssued: days.reduce((sum, date) => sum + totals[keyFor(date)].issued, 0),
      totalReceived: days.reduce((sum, date) => sum + totals[keyFor(date)].received, 0)
    };
  }

  function refreshDemandMovementChart() {
    if (!demandItemFilter) return;
    const items = getLocalRecords('items');
    const previousValue = demandItemFilter.value;
    demandItemFilter.replaceChildren();
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `${item.name} (${item.id})`;
      demandItemFilter.append(option);
    });
    if (items.length) {
      demandItemFilter.value = items.some(item => String(item.id) === previousValue)
        ? previousValue
        : String(items[0].id);
      demandItemFilter.disabled = false;
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'No inventory items';
      demandItemFilter.append(option);
      demandItemFilter.disabled = true;
    }

    const data = getItemMovementData(demandItemFilter.value);
    const unit = data.selectedItem?.unit ? ` ${data.selectedItem.unit}` : '';
    if (demandDescription) {
      demandDescription.textContent = data.selectedItem
        ? `${data.selectedItem.name} · requested, issued, and received quantities over the last 30 days`
        : 'No inventory items are available to analyze.';
    }
    if (requestedTotal) requestedTotal.textContent = `${data.totalRequested.toLocaleString()}${unit}`;
    if (issuedTotal) issuedTotal.textContent = `${data.totalIssued.toLocaleString()}${unit}`;
    if (receivedTotal) receivedTotal.textContent = `${data.totalReceived.toLocaleString()}${unit}`;
    if (!demandCanvas) return;
    if (!demandChart) {
      demandChart = new Chart(demandCanvas, {
        type: 'line',
        data: {
          labels: data.labels,
          datasets: [
            { label: 'Requested (demand)', data: data.requested, borderColor: '#d97706', backgroundColor: '#d97706', tension: 0.25, pointRadius: 2 },
            { label: 'Issued (fulfilled)', data: data.issued, borderColor: '#166534', backgroundColor: '#166534', tension: 0.25, pointRadius: 2 },
            { label: 'Received (supply)', data: data.received, borderColor: '#2563eb', backgroundColor: '#2563eb', tension: 0.25, pointRadius: 2 }
          ]
        },
        options: {
          responsive: true,
          interaction: { mode: 'index', intersect: false },
          plugins: { tooltip: { mode: 'index', intersect: false } },
          scales: {
            y: {
              beginAtZero: true,
              title: {
                display: true,
                text: data.selectedItem?.unit ? `Quantity (${data.selectedItem.unit})` : 'Quantity'
              },
              grid: { display: false }
            },
            x: { grid: { display: false } }
          }
        }
      });
      return;
    }

    demandChart.data.labels = data.labels;
    demandChart.data.datasets[0].data = data.requested;
    demandChart.data.datasets[1].data = data.issued;
    demandChart.data.datasets[2].data = data.received;
    demandChart.options.scales.y.title.text = data.selectedItem?.unit
      ? `Quantity (${data.selectedItem.unit})`
      : 'Quantity';
    demandChart.update();
  }

  function reportDateKey(value) {
    if (!value) return '';
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : keyForDate(date);
  }

  function keyForDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  async function printDailyReport() {
    const signedInUser = window.IMS.currentUser;
    if (signedInUser?.role !== 'staff') {
      window.IMS.showToast('Only Staff can prepare the Daily Report.');
      return;
    }
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) {
      window.IMS.showToast('Allow pop-ups to open the daily report for printing.');
      return;
    }
    reportWindow.opener = null;
    let supplyOfficeHead;
    try {
      supplyOfficeHead = await window.IMS.accounts.getSupplyOfficeHead();
    } catch (error) {
      console.error('The Supply Officer signatory could not be loaded.', error);
      reportWindow.close();
      window.IMS.showToast('Could not load the Supply Officer signatory. Please try again.');
      return;
    }
    if (!supplyOfficeHead?.name) {
      reportWindow.close();
      window.IMS.showToast('Set an active Supply Officer account before exporting this report.');
      return;
    }
    const preparedBy = signedInUser.name;
    const checkedBy = supplyOfficeHead.name;
    const now = new Date();
    const todayKey = keyForDate(now);
    const rows = [
      ...getLocalRecords('receipts').map(record => ({ ...record, movement: 'Received', date: record.receivedDate || record.createdAt })),
      ...getLocalRecords('issuances').map(record => ({ ...record, movement: 'Issued', date: record.date || record.createdAt }))
    ].filter(record => reportDateKey(record.date) === todayKey)
      .sort((left, right) => new Date(left.date) - new Date(right.date));
    const receivedCount = rows
      .filter(record => record.movement === 'Received')
      .length;
    const issuedCount = rows
      .filter(record => record.movement === 'Issued')
      .length;
    const displayDate = new Intl.DateTimeFormat('en', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(now);
    const tableRows = rows.length
      ? rows.map((record, index) => `<tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(record.movement)}</td>
          <td>${escapeHtml(record.id)}</td>
          <td>${escapeHtml(record.itemName || record.itemId)}</td>
          <td>${escapeHtml(record.quantity)} ${escapeHtml(record.unit || '')}</td>
          <td>${escapeHtml(record.movement === 'Received' ? record.supplier : record.office)}</td>
          <td>${escapeHtml(record.movement === 'Received' ? record.receivedBy : record.handledBy)}</td>
        </tr>`).join('')
      : '<tr><td colspan="7" class="empty">No stock movements were recorded today.</td></tr>';

    reportWindow.document.write(`<!doctype html>
      <html lang="en"><head><meta charset="utf-8"><title>Daily Stock Movement Report</title>
      <style>
        @page { size: A4 landscape; margin: 12mm; }
        body { color: #17211d; font: 12px Arial, sans-serif; margin: 0; }
        .header { border-bottom: 2px solid #111; margin-bottom: 18px; padding-bottom: 8px; }
        .header img { display: block; height: auto; max-width: 100%; }
        h1 { font-size: 19px; margin: 16px 0 4px; text-align: center; }
        .meta { margin: 0 0 14px; text-align: center; }
        .summary { display: flex; gap: 30px; margin: 12px 0; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #555; padding: 6px; text-align: left; }
        th { background: #e8f5e9; }
        .empty { padding: 20px; text-align: center; }
        .signatories { break-inside: avoid; display: grid; gap: 32px; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 42px; page-break-inside: avoid; }
        .signatory { display: flex; flex-direction: column; min-height: 150px; min-width: 0; text-align: center; }
        .signatory-label { font-size: 16px; text-align: left; }
        .signatory-signature { align-items: flex-end; border-bottom: 1px solid #111; display: flex; flex: 1; justify-content: center; margin-top: 44px; min-height: 48px; }
        .signatory-name { font-size: 14px; font-weight: 700; padding: 0 2px 3px; }
        .signatory-role { font-size: 14px; margin-top: 8px; }
        #reportNotice { color: #b91c1c; font-weight: bold; text-align: center; }
        @media print { .signatory-name, .signatory-role, .signatory-label { color: #000; } }
        @media screen { body { margin: 24px auto; max-width: 1120px; } }
      </style></head><body>
      <div class="header"><img src="${escapeHtml(reportHeaderUrl)}" alt="CBSUA form header"></div>
      <h1>DAILY STOCK MOVEMENT REPORT</h1>
      <p class="meta">Supply Office · ${escapeHtml(displayDate)}</p>
      <div class="summary"><strong>Received transactions: ${receivedCount}</strong><strong>Issued transactions: ${issuedCount}</strong><strong>Total transactions: ${rows.length}</strong></div>
      <p id="reportNotice" hidden></p>
      <table><thead><tr><th>No.</th><th>Movement</th><th>Reference</th><th>Item</th><th>Quantity</th><th>Office / Supplier</th><th>Recorded by</th></tr></thead>
      <tbody>${tableRows}</tbody></table>
      <section class="signatories" aria-label="Report signatories">
        <div class="signatory">
          <div class="signatory-label">Prepared by:</div>
          <div class="signatory-signature"><span class="signatory-name">${escapeHtml(preparedBy)}</span></div>
          <div class="signatory-role">Staff/Property Custodian</div>
        </div>
        <div class="signatory">
          <div class="signatory-label">Checked by:</div>
          <div class="signatory-signature"><span class="signatory-name">${escapeHtml(checkedBy)}</span></div>
          <div class="signatory-role">Supply Officer</div>
        </div>
        <div class="signatory">
          <div class="signatory-label">Approved by:</div>
          <div class="signatory-signature"><span class="signatory-name">DOUGLAS ANGEL A. ARAGON II, PhD</span></div>
          <div class="signatory-role">Campus Administrator</div>
        </div>
      </section>
      <script>window.addEventListener('load', () => { const header = document.querySelector('.header img'); if (!header?.naturalWidth) { const notice = document.getElementById('reportNotice'); notice.hidden = false; notice.textContent = 'The report header image could not be loaded. Check the image path before printing.'; return; } setTimeout(() => { window.focus(); window.print(); }, 250); });</script>
      </body></html>`);
    reportWindow.document.close();
  }

  demandItemFilter?.addEventListener('change', refreshDemandMovementChart);
  exportDailyReport?.addEventListener('click', printDailyReport);

  function update() {
    const reportDate = [...document.querySelectorAll('main p')]
      .find(paragraph => /^\d{1,2} \w+ 2026 —/.test(paragraph.textContent));
    if (reportDate) {
      reportDate.textContent = new Intl.DateTimeFormat('en', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(new Date());
    }
    const items = getLocalRecords('items');
    const requests = getLocalRecords('requests');
    const pending = requests.filter(request => request.status === 'Pending').length;
    const lowStock = items.filter(window.IMS.isLowStock).length;
    const expiring = items.filter(item => {
      if (!item.expiry) return item.status?.toLowerCase().includes('expiring');
      const days = (new Date(`${item.expiry}T00:00:00`) - new Date()) / 86400000;
      return days >= 0 && days <= 45;
    }).length;
    const values = [
      [items.length, `${items.filter(item => item.quantity > 0).length} stocked, ${items.filter(item => item.quantity <= 0).length} out of stock`],
      [pending, 'Awaiting your review'],
      [lowStock, 'On-hand at or below 25% of starting quantity'],
      [expiring, 'Review batches before issuance']
    ];
    stats.forEach((card, index) => {
      if (!values[index]) return;
      const content = card.querySelectorAll('p');
      if (content[1]) {
        content[1].textContent = String(values[index][0]);
        content[1].removeAttribute('aria-label');
      }
      if (content[2]) {
        content[2].textContent = values[index][1];
        content[2].removeAttribute('aria-label');
      }
    });
    document.querySelector('.dashboard-metrics')?.setAttribute('aria-busy', 'false');

    if (attentionBody) {
      attentionBody.replaceChildren();
      const lowStockItems = items
        .filter(window.IMS.isLowStock)
        .sort((a, b) => {
          const aPercentRemaining = Number(a.quantity) / Number(a.initialQuantity);
          const bPercentRemaining = Number(b.quantity) / Number(b.initialQuantity);
          return aPercentRemaining - bPercentRemaining
            || Number(a.quantity) - Number(b.quantity)
            || a.name.localeCompare(b.name);
        });
      lowStockItems.slice(0, 5).forEach(item => {
        const row = document.createElement('article');
        row.className = 'flex min-w-0 items-center justify-between gap-3 rounded-lg border border-cbsua-border/50 p-3';
        const name = document.createElement('p');
        name.className = 'min-w-0 break-words font-medium';
        name.textContent = item.name;
        const stock = document.createElement('div');
        stock.className = 'shrink-0 text-right';
        const remaining = document.createElement('p');
        remaining.className = 'text-sm font-semibold text-cbsua-primary';
        remaining.textContent = `${Number(item.quantity).toLocaleString()} ${item.unit || 'units'} remaining`;
        const status = document.createElement('p');
        status.className = 'text-xs text-cbsua-muted';
        status.textContent = 'Low stock';
        stock.append(remaining, status);
        row.append(name, stock);
        attentionBody.append(row);
      });
      if (!lowStockItems.length) {
        const message = document.createElement('p');
        message.className = 'rounded-lg border border-cbsua-border/50 py-3 text-sm text-cbsua-muted';
        message.textContent = 'No stock alerts. Inventory is in good standing.';
        attentionBody.append(message);
      }
    }

    if (transactionBody) {
      const transactions = [
        ...getLocalRecords('receipts').map(record => ({ ...record, movement: 'Received' })),
        ...getLocalRecords('issuances').map(record => ({ ...record, movement: 'Issued' }))
      ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      transactionBody.replaceChildren();
      transactions.slice(-8).forEach(record => {
        const row = document.createElement('tr');
        row.className = 'border-b border-cbsua-border/50';
        const reference = document.createElement('td');
        reference.className = 'py-3';
        const id = document.createElement('p');
        id.className = 'font-medium';
        id.textContent = record.id;
        const date = document.createElement('p');
        date.className = 'text-xs text-cbsua-muted';
        date.textContent = record.receivedDate || record.date || new Date(record.createdAt).toLocaleDateString();
        reference.append(id, date);
        const movement = document.createElement('td');
        movement.className = 'py-3';
        const badge = document.createElement('span');
        badge.className = record.movement === 'Received'
          ? 'bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-medium'
          : 'bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium';
        badge.textContent = `${record.movement} ${record.movement === 'Received' ? '+' : '−'}${record.quantity}`;
        movement.append(badge);
        row.append(reference, makeCell(`${record.itemId} — ${record.itemName}`), movement,
          makeCell(record.movement === 'Received' ? record.supplier : record.office),
          makeCell(record.movement === 'Received' ? `Received by ${record.receivedBy}` : `${record.recipient} / ${record.handledBy}`));
        transactionBody.append(row);
      });
      if (!transactions.length) {
        const row = document.createElement('tr');
        const cell = makeCell('No stock movements have been recorded yet.');
        cell.colSpan = 5;
        row.append(cell);
        transactionBody.append(row);
      }
    }

    const data = getMovementData();
    const totals = canvas?.closest('.stat-card')?.querySelectorAll('.flex.gap-4.mb-4 strong');
    if (totals) {
      totals[0].textContent = String(data.totalReceived);
      totals[1].textContent = String(data.totalIssued);
    }
    if (chart) {
      chart.data.labels = data.labels;
      chart.data.datasets[0].data = data.received;
      chart.data.datasets[1].data = data.issued;
      chart.update();
    }
    refreshDemandMovementChart();
    const requestNotice = document.querySelector('#transactions .bg-cbsua-light p');
    if (requestNotice) requestNotice.textContent = `${pending} request${pending === 1 ? '' : 's'} ${pending === 1 ? 'is' : 'are'} waiting for review.`;
  }

  if (canvas) {
    const data = getMovementData();
    chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [
          { label: 'Received', data: data.received, backgroundColor: '#166534', borderRadius: 4 },
          { label: 'Issued', data: data.issued, backgroundColor: '#90EE90', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true, grid: { display: false } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  window.addEventListener('ims:records-updated', update);
  update();
});
