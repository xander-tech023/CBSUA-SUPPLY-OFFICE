const reportHeaderUrl = new URL('../Image/form-header.png', import.meta.url).href;

window.IMS.pageFeatures.push(() => {
  const { getLocalRecords } = window.IMS;
  const table = document.querySelector('#itemTableBody');
  if (!table) return;
  const exportInventoryReport = document.getElementById('exportInventoryReport');
  const updateInventoryReportAccess = (role = window.IMS.currentUser?.role) => {
    if (exportInventoryReport) exportInventoryReport.hidden = role !== 'staff';
  };
  updateInventoryReportAccess();
  window.addEventListener('ims:current-user-ready', event =>
    updateInventoryReportAccess(event.detail?.role));

  const createElement = (tag, className = '', text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const emptyRow = createElement('tr');
  emptyRow.dataset.emptyState = 'true';
  emptyRow.hidden = true;
  const emptyCell = createElement('td', 'py-8 text-center text-cbsua-muted');
  emptyCell.colSpan = 8;
  const resetButton = createElement('button', 'mt-3 text-cbsua-primary underline', 'Reset filters');
  resetButton.type = 'button';
  resetButton.dataset.resetInventorySearch = '';
  emptyCell.append(createElement('p', '', 'No items found matching your search.'), resetButton);
  emptyRow.append(emptyCell);
  table.append(emptyRow);

  const search = document.querySelector('#searchInput');
  const selects = [...document.querySelectorAll('main select')].slice(0, 2);
  const filterButtons = [...document.querySelectorAll('main button')]
    .filter(button => /^(All items|In stock|Low stock|Out of stock|Expiring soon)/.test(button.textContent.trim()));
  const categoryFilter = selects[0];
  const itemForm = document.querySelector('#addItemForm');
  const itemSelects = [...(itemForm?.querySelectorAll('select') || [])];
  const itemCategorySelect = itemSelects[0];
  const itemSupplierSelect = itemSelects[1];
  const categoryModal = document.querySelector('#addCategoryModal');
  const categoryForm = document.querySelector('#addCategoryForm');
  const categoryIdInput = document.querySelector('#categoryId');
  const categoryNameInput = document.querySelector('#categoryName');
  let savedCategories = [];
  let categoryModalOpener = null;
  const supplierFilter = selects[1];
  const card = table.closest('.stat-card');
  const tableViewport = table.closest('.overflow-x-auto');
  const pagination = card?.querySelector('nav[aria-label="Inventory pages"]');
  const summary = card?.querySelector('p');
  const pageSummary = card?.querySelector('#inventoryPageSummary');
  const pageSize = 3;
  let currentPage = 1;
  let statusFilter = '';

  function getCategoryName(option) {
    return option.value || option.textContent.trim();
  }

  function addCategoryOption(category) {
    if (![...categoryFilter.options].some(option =>
      getCategoryName(option).toLowerCase() === category.name.toLowerCase())) {
      const filterOption = document.createElement('option');
      filterOption.value = category.name;
      filterOption.textContent = category.name;
      categoryFilter.append(filterOption);
    }
    if (itemCategorySelect && ![...itemCategorySelect.options].some(option =>
      option.value.toLowerCase() === category.name.toLowerCase())) {
      const itemOption = document.createElement('option');
      itemOption.value = category.name;
      itemOption.textContent = category.name;
      itemCategorySelect.append(itemOption);
    }
  }

  function loadCategories() {
    const previousFilter = categoryFilter.value;
    const previousItemCategory = itemCategorySelect?.value || '';
    categoryFilter.replaceChildren();
    itemCategorySelect?.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = '';
    allOption.textContent = 'All categories';
    categoryFilter.append(allOption);
    if (itemCategorySelect) {
      const chooseOption = document.createElement('option');
      chooseOption.value = '';
      chooseOption.textContent = 'Select a category';
      itemCategorySelect.append(chooseOption);
    }
    savedCategories = getLocalRecords('categories');
    savedCategories.forEach(addCategoryOption);
    if ([...categoryFilter.options].some(option => option.value === previousFilter)) {
      categoryFilter.value = previousFilter;
    }
    if (itemCategorySelect
      && [...itemCategorySelect.options].some(option => option.value === previousItemCategory)) {
      itemCategorySelect.value = previousItemCategory;
    }
  }

  function validateCategoryName() {
    const name = categoryNameInput.value.trim();
    let message = '';
    if (!name) message = 'Enter a category name.';
    else if (name.length < 2) message = 'Category names must contain at least 2 characters.';
    else if (name.length > 50) message = 'Category names must contain no more than 50 characters.';
    else if (savedCategories.some(category => category.name.toLowerCase() === name.toLowerCase())) {
      message = 'This category already exists.';
    }
    categoryNameInput.setCustomValidity(message);
    return !message;
  }

  function openCategoryModal(opener) {
    categoryModalOpener = opener || document.activeElement;
    categoryIdInput.value = window.IMS.nextRecordId('categories', 'CAT-', 0);
    categoryModal.classList.remove('hidden');
    categoryModal.querySelector('.rounded-xl').setAttribute('role', 'dialog');
    categoryModal.querySelector('.rounded-xl').setAttribute('aria-modal', 'true');
    categoryNameInput.focus();
  }

  function closeCategoryModal() {
    categoryModal.classList.add('hidden');
    categoryForm.reset();
    categoryNameInput.setCustomValidity('');
    categoryModalOpener?.focus();
  }

  function renderPage() {
    const rows = [...table.rows].filter(row => row.dataset.emptyState !== 'true');
    const matchingRows = rows.filter(row => row.dataset.filteredOut !== 'true');
    emptyRow.hidden = matchingRows.length !== 0;
    const pageCount = Math.max(1, Math.ceil(matchingRows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    matchingRows.forEach((row, index) => {
      row.hidden = index < (currentPage - 1) * pageSize || index >= currentPage * pageSize;
    });

    if (tableViewport) {
      const previousVisibility = matchingRows.map(row => row.hidden);
      matchingRows.forEach(row => { row.hidden = false; });
      const rowHeights = matchingRows.map(row => row.getBoundingClientRect().height);
      matchingRows.forEach((row, index) => { row.hidden = previousVisibility[index]; });
      const headerHeight = table.tHead?.getBoundingClientRect().height || 0;
      let tallestPageHeight = emptyRow.hidden ? 0 : emptyRow.getBoundingClientRect().height;
      for (let index = 0; index < rowHeights.length; index += pageSize) {
        const pageHeight = rowHeights.slice(index, index + pageSize)
          .reduce((total, height) => total + height, 0);
        tallestPageHeight = Math.max(tallestPageHeight, pageHeight);
      }
      const stableHeight = `${Math.ceil(headerHeight + tallestPageHeight + 8)}px`;
      tableViewport.style.height = stableHeight;
      tableViewport.style.minHeight = stableHeight;
    }

    const firstItem = matchingRows.length ? (currentPage - 1) * pageSize + 1 : 0;
    const lastItem = Math.min(currentPage * pageSize, matchingRows.length);
    if (summary) {
      const currentDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
      summary.textContent = `${matchingRows.length} catalog records · balances updated ${currentDate}`;
    }
    if (pageSummary) pageSummary.textContent = `Showing ${firstItem}–${lastItem} of ${matchingRows.length} items`;
    if (!pagination) return;
    const pageButtonClass = 'min-w-8 px-2 py-1.5 text-sm font-medium text-cbsua-primary hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-40';
    const addPageButton = (label, page, active = false, action = '') => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = pageButtonClass;
      button.textContent = label;
      button.dataset.page = String(page);
      button.setAttribute('aria-label', action === 'previous' ? 'Previous page'
        : action === 'next' ? 'Next page' : `Page ${page}`);
      if (action) button.dataset.paginationAction = action;
      if (active) {
        button.classList.add('border-b-2', 'border-cbsua-primary', 'font-bold');
        button.setAttribute('aria-current', 'page');
      }
      button.disabled = (action === 'previous' && currentPage === 1)
        || (action === 'next' && currentPage === pageCount);
      pagination.append(button);
    };
    const addEllipsis = () => {
      const ellipsis = document.createElement('span');
      ellipsis.className = 'px-1 text-cbsua-text';
      ellipsis.textContent = '…';
      ellipsis.setAttribute('aria-hidden', 'true');
      pagination.append(ellipsis);
    };
    pagination.replaceChildren();
    addPageButton('PREV', currentPage - 1, false, 'previous');
    if (pageCount <= 9) {
      for (let page = 1; page <= pageCount; page++) {
        addPageButton(String(page), page, page === currentPage);
      }
    } else {
      const visiblePages = [...new Set([
        1, 2, 3, 4, currentPage,
        pageCount - 3, pageCount - 2, pageCount - 1, pageCount
      ])].sort((left, right) => left - right);
      let previousPage = 0;
      visiblePages.forEach(page => {
        if (previousPage && page - previousPage > 1) addEllipsis();
        addPageButton(String(page), page, page === currentPage);
        previousPage = page;
      });
    }
    addPageButton('NEXT', currentPage + 1, false, 'next');
  }

  function update() {
    currentPage = 1;
    const term = search?.value.trim().toLowerCase() || '';
    const category = selects[0]?.selectedIndex > 0 ? selects[0].value : '';
    const supplier = selects[1]?.selectedIndex > 0 ? selects[1].value : '';
    [...table.rows].filter(row => row.dataset.emptyState !== 'true').forEach(row => {
      const cells = row.cells;
      const status = cells[5]?.innerText.toLowerCase() || '';
      const matchesStatus = !statusFilter
        || (statusFilter === 'low stock'
          ? status.includes('low stock') || status.includes('low expiring')
          : statusFilter === 'expiring soon'
            ? status.includes('expiring')
            : status.includes(statusFilter));
      row.dataset.filteredOut = String(!(row.innerText.toLowerCase().includes(term)
        && (!category || cells[1]?.innerText.includes(category))
        && (!supplier || cells[4]?.innerText.includes(supplier))
        && matchesStatus));
      row.hidden = row.dataset.filteredOut === 'true';
    });

    filterButtons.forEach(button => {
      const label = button.textContent.split('·')[0].trim();
      const count = [...table.rows].filter(row => {
        if (row.dataset.emptyState === 'true') return false;
        const status = row.cells[5]?.innerText.toLowerCase() || '';
        if (label === 'All items') return true;
        if (label === 'Low stock') return status.includes('low');
        if (label === 'Expiring soon') return status.includes('expiring');
        return status.includes(label.toLowerCase());
      }).length;
      button.textContent = `${label} · ${count}`;
    });
    renderPage();
    document.querySelector('#searchSuggestions')?.classList.add('hidden');
  }

  function getDemandStatuses(items) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 29);
    const counts = new Map(items.map(item => [item.id, 0]));
    getLocalRecords('requests').forEach(request => {
      if (!counts.has(request.itemId)) return;
      const value = request.date || request.createdAt;
      if (!value) return;
      const dateParts = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
      const requestDate = dateParts
        ? new Date(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3]))
        : new Date(value);
      if (Number.isNaN(requestDate.getTime())) return;
      requestDate.setHours(0, 0, 0, 0);
      if (requestDate < startDate || requestDate > today) return;
      counts.set(request.itemId, counts.get(request.itemId) + 1);
    });

    return counts;
  }

  function refreshDemandStatuses() {
    const items = getLocalRecords('items');
    const counts = getDemandStatuses(items);
    const highestCount = Math.max(0, ...counts.values());
    items.forEach(item => {
      const count = counts.get(item.id) || 0;
      const row = [...table.rows].find(candidate => candidate.dataset.itemId === item.id);
      const cell = row?.cells[6];
      if (!cell) return;

      const label = count === 0
        ? 'No recent demand'
        : count === highestCount
          ? 'High demand'
          : 'Some demand';
      const badgeClass = count === 0
        ? 'badge rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600'
        : count === highestCount
          ? 'badge rounded-full px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-800'
          : 'badge rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700';
      const requestText = `${count} ${count === 1 ? 'request' : 'requests'}`;
      const badge = createElement('span', badgeClass, `${label} · ${requestText}`);
      badge.setAttribute('aria-label', `${item.name}: ${label}, ${requestText} in the last 30 days`);
      cell.replaceChildren(badge);
    });

  }

  function refreshSuppliers() {
    if (!supplierFilter) return;
    const previousFilter = supplierFilter.value;
    const previousItemSupplier = itemSupplierSelect?.value || '';
    supplierFilter.replaceChildren();
    itemSupplierSelect?.replaceChildren();
    const allOption = document.createElement('option');
    allOption.textContent = 'All suppliers';
    supplierFilter.append(allOption);
    if (itemSupplierSelect) {
      const chooseOption = document.createElement('option');
      chooseOption.value = '';
      chooseOption.textContent = 'Select a supplier';
      itemSupplierSelect.append(chooseOption);
    }
    getLocalRecords('suppliers').forEach(supplier => {
      const option = document.createElement('option');
      option.textContent = supplier.name;
      option.value = supplier.name;
      supplierFilter.append(option);
      if (itemSupplierSelect) {
        const itemOption = document.createElement('option');
        itemOption.textContent = supplier.name;
        itemOption.value = supplier.name;
        itemSupplierSelect.append(itemOption);
      }
    });
    if ([...supplierFilter.options].some(option => option.value === previousFilter)) {
      supplierFilter.value = previousFilter;
    }
    if (itemSupplierSelect
      && [...itemSupplierSelect.options].some(option => option.value === previousItemSupplier)) {
      itemSupplierSelect.value = previousItemSupplier;
    }
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  async function printInventoryReport() {
    const signedInUser = window.IMS.currentUser;
    if (signedInUser?.role !== 'staff') {
      window.IMS.showToast('Only Staff can prepare the Inventory Report.');
      return;
    }
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) {
      return window.IMS.showToast('Allow pop-ups to open the inventory report for printing.');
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
    const items = [...getLocalRecords('items')]
      .sort((left, right) => left.name.localeCompare(right.name));
    const lowStockCount = items.filter(window.IMS.isLowStock).length;
    const outOfStockCount = items.filter(item => Number(item.quantity) <= 0).length;

    const rows = items.map(item => {
      const quantity = Number(item.quantity) || 0;
      const initialQuantity = Number(item.initialQuantity) || 0;
      const lowStock = window.IMS.isLowStock(item);
      const outOfStock = quantity <= 0;
      const expiresSoon = item.status === 'Expiring soon' || item.status === 'Low expiring';
      const status = outOfStock
        ? 'Out of stock'
        : lowStock && expiresSoon
          ? 'Low stock · Expiring soon'
          : lowStock
            ? 'Low stock'
            : item.status || 'In stock';
      const rowClass = outOfStock ? 'out-of-stock' : lowStock ? 'low-stock' : '';
      return `<tr class="${rowClass}">
        <td>${escapeHtml(item.id)}</td>
        <td><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.description)}</small></td>
        <td>${escapeHtml(item.category || '—')}</td>
        <td>${escapeHtml(item.supplyClassification || '—')}</td>
        <td class="number">${quantity.toLocaleString()} ${escapeHtml(item.unit)}</td>
        <td class="number">${initialQuantity > 0 ? (initialQuantity * 0.25).toLocaleString() : '—'}</td>
        <td>${escapeHtml(item.supplier || '—')}</td>
        <td>${escapeHtml(item.expiry || '—')}</td>
        <td>${escapeHtml(status)}</td>
      </tr>`;
    }).join('');

    reportWindow.document.title = 'CBSUA-Inventory-Report';
    reportWindow.document.write(`<!doctype html>
      <html lang="en"><head><meta charset="utf-8"><title>CBSUA Inventory Report</title>
      <style>
        @page { size: landscape; margin: 12mm; }
        * { box-sizing: border-box; }
        body { color: #111827; font: 10px/1.35 Arial, sans-serif; margin: 0; }
        header { margin-bottom: 12px; text-align: center; }
        header img { display: block; height: auto; margin: 0 auto 10px; max-width: 100%; }
        h1 { font-size: 18px; margin: 0; }
        .meta, .summary { color: #374151; margin: 6px 0 12px; text-align: center; }
        .summary { display: flex; justify-content: center; gap: 24px; font-weight: 700; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #9ca3af; padding: 5px; text-align: left; vertical-align: top; }
        th { background: #e5e7eb; }
        .number { text-align: right; white-space: nowrap; }
        small { color: #4b5563; display: block; margin-top: 2px; }
        .low-stock { background: #fffbeb; }
        .out-of-stock { background: #fef2f2; }
        .signatories { break-inside: avoid; display: grid; gap: 32px; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 42px; page-break-inside: avoid; }
        .signatory { display: flex; flex-direction: column; min-height: 150px; min-width: 0; text-align: center; }
        .signatory-label { font-size: 14px; text-align: left; }
        .signatory-signature { align-items: flex-end; border-bottom: 1px solid #111; display: flex; flex: 1; justify-content: center; margin-top: 44px; min-height: 48px; }
        .signatory-name { font-size: 12px; font-weight: 700; padding: 0 2px 3px; }
        .signatory-role { font-size: 12px; margin-top: 8px; }
        #reportNotice { color: #b91c1c; display: none; font-weight: 700; margin: 12px; text-align: center; }
        @media print { .signatory-name, .signatory-role, .signatory-label { color: #000; } }
        @media screen and (max-width: 700px) { .signatories { gap: 24px; grid-template-columns: 1fr; } }
        @media screen { body { padding: 16px; } }
      </style></head><body>
      <header><img src="${escapeHtml(reportHeaderUrl)}" alt="CBSUA form header">
        <h1>Inventory Report</h1>
      </header>
      <p class="meta">Generated ${escapeHtml(new Intl.DateTimeFormat('en', {
        dateStyle: 'long',
        timeStyle: 'short'
      }).format(new Date()))}</p>
      <div class="summary">
        <span>Total items: ${items.length}</span>
        <span>Low stock: ${lowStockCount}</span>
        <span>Out of stock: ${outOfStockCount}</span>
      </div>
      <p id="reportNotice"></p>
      <table><thead><tr>
        <th>Item ID</th><th>Item</th><th>Category</th><th>Classification</th>
        <th>On hand</th><th>Alert threshold (25% of starting quantity)</th><th>Supplier</th><th>Expiry</th><th>Status</th>
      </tr></thead><tbody>${rows || '<tr><td colspan="9">No inventory items are recorded.</td></tr>'}</tbody></table>
      <div class="signatories">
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
      </div>
      <script>
        window.addEventListener('load', () => {
          const header = document.querySelector('header img');
          if (!header?.naturalWidth) {
            const notice = document.getElementById('reportNotice');
            notice.style.display = 'block';
            notice.textContent = 'The report header image could not be loaded. Check the image path before printing.';
            return;
          }
          setTimeout(() => { window.focus(); window.print(); }, 250);
        });
      </script></body></html>`);
    reportWindow.document.close();
  }

  exportInventoryReport?.addEventListener('click', printInventoryReport);
  search?.addEventListener('input', update);
  selects.forEach(select => select.addEventListener('change', update));
  window.addEventListener('ims:records-updated', update);
  window.addEventListener('ims:records-updated', refreshSuppliers);
  window.addEventListener('ims:records-updated', refreshDemandStatuses);
  filterButtons.forEach(button => button.addEventListener('click', () => {
    const label = button.textContent.split('·')[0].trim();
    statusFilter = label === 'All items' ? '' : label.toLowerCase();
    filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    update();
  }));
  pagination?.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.paginationAction === 'previous') currentPage--;
    else if (button.dataset.paginationAction === 'next') currentPage++;
    else if (Number.isInteger(Number(button.dataset.page))) currentPage = Number(button.dataset.page);
    renderPage();
  });
  resetButton.addEventListener('click', () => {
    if (search) search.value = '';
    selects.forEach(select => { select.selectedIndex = 0; });
    statusFilter = '';
    update();
    refreshSuppliers();
  });
  loadCategories();
  document.querySelector('[data-open-category-modal]')?.addEventListener('click', event => {
    event.stopPropagation();
    openCategoryModal(event.currentTarget);
  });
  categoryModal.querySelectorAll('[data-close-category-modal]').forEach(button => {
    button.addEventListener('click', event => {
      event.stopPropagation();
      closeCategoryModal();
    });
  });
  categoryNameInput.addEventListener('input', validateCategoryName);
  categoryForm.addEventListener('submit', async event => {
    event.preventDefault();
    event.stopPropagation();
    if (!validateCategoryName()) {
      window.IMS.showToast(categoryNameInput.validationMessage);
      return;
    }

    const submitButton = categoryForm.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Saving...';
    }
    const name = categoryNameInput.value.trim();
    try {
      const category = await window.IMS.saveRecord('categories', { name });
      if (!category) return;
      loadCategories();
      addCategoryOption(category);
      closeCategoryModal();
      window.IMS.showToast(`${category.id} — ${name} added successfully.`);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Save category';
      }
    }
  });
  window.addEventListener('ims:records-updated', loadCategories);
  refreshSuppliers();
  update();
  refreshDemandStatuses();
});
