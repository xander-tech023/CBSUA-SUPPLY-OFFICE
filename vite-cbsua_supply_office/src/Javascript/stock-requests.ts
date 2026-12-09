window.IMS.pageFeatures.push(() => {
  const { getLocalRecords, nextRequestId, showToast } = window.IMS;
  const table = document.querySelector('#requestTableBody');
  if (!table || !document.querySelector('#requestModal')) return;

  const tabs = [...document.querySelectorAll('main button')]
    .filter(button => /^(All requests|Pending|Approved|Issued|Rejected|Cancelled|Canceled)/.test(button.textContent.trim()));
  const query = document.querySelector<HTMLInputElement>('#requestSearch');
  const office = document.querySelector('#requestOfficeFilter');
  const period = document.querySelector('#requestPeriodFilter');
  const pagination = document.querySelector('#requestPagination');
  const pageSummary = document.querySelector('#requestPageSummary');
  const itemSelect = document.querySelector('#requestItem');
  const quantityInput = document.querySelector('#requestQuantity');
  const idField = document.querySelector('#requestId');
  const exportButton = document.querySelector('[data-export-requests]');
  const requestForm = document.querySelector('#requestForm');
  const requestClassifications = {
    consumable: { label: 'Consumable', itemClassification: 'consumable' },
    'semi-expendable': { label: 'Semi-expendable', itemClassification: 'semi-expendable' },
    'fixed-asset': { label: 'Fixed Asset', itemClassification: 'fixed asset' }
  };
  let statusFilter = '';
  const pageSize = 5;
  let currentPage = 1;
  const statusTabStyles = {
    'All requests': {
      active: 'bg-cbsua-primary text-white',
      inactive: 'bg-cbsua-light text-cbsua-primary hover:bg-green-100'
    },
    Pending: {
      active: 'bg-amber-600 text-white',
      inactive: 'bg-amber-50 text-amber-700 hover:bg-amber-100'
    },
    Approved: {
      active: 'bg-green-700 text-white',
      inactive: 'bg-green-50 text-green-700 hover:bg-green-100'
    },
    Issued: {
      active: 'bg-blue-600 text-white',
      inactive: 'bg-blue-50 text-blue-700 hover:bg-blue-100'
    },
    Rejected: {
      active: 'bg-red-600 text-white',
      inactive: 'bg-red-50 text-red-700 hover:bg-red-100'
    },
    Cancelled: {
      active: 'bg-gray-600 text-white',
      inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
    }
  };

  function formatOfficeOptions(select) {
    if (!select) return;
    [...select.options].forEach(option => {
      if (option.value) option.textContent = option.value;
    });
  }

  formatOfficeOptions(office);
  const requestOfficeInput = document.querySelector('#requestOffice');
  if (requestOfficeInput) {
    requestOfficeInput.value = new URLSearchParams(location.search).get('office') || 'Supply Office';
    requestOfficeInput.readOnly = true;
  }

  function getRequestableQuantity(itemId) {
    return window.IMS.getQuarterlyRequestLimitRemaining(itemId, requestOfficeInput?.value || '');
  }

  function updateRequestQuantityLimit(items) {
    if (!itemSelect || !quantityInput) return;
    const item = items.find(entry => entry.id === itemSelect.value);
    if (!item) {
      quantityInput.removeAttribute('max');
      return;
    }
    const maximum = Math.min(Number(item.quantity), getRequestableQuantity(item.id));
    quantityInput.max = String(maximum);
    if (maximum > 0 && Number(quantityInput.value) > maximum) {
      quantityInput.value = String(maximum);
    }
  }

  function refreshRequestForm() {
    if (itemSelect) {
      const previousValue = itemSelect.value;
      const selectedClassification = requestClassifications[requestForm?.dataset.supplyClassification];
      const items = getLocalRecords('items').filter(item => !selectedClassification
        || String(item.supplyClassification || '').trim().toLowerCase() === selectedClassification.itemClassification)
        .filter(item => Number(item.quantity) > 0 && getRequestableQuantity(item.id) > 0);
      itemSelect.replaceChildren();
      items.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `${item.id} — ${item.name} (${item.quantity} ${item.unit} available, ${getRequestableQuantity(item.id)} requestable)`;
        itemSelect.append(option);
      });
      if (itemSelect.options.length) {
        itemSelect.value = [...itemSelect.options].some(option => option.value === previousValue)
          ? previousValue
          : itemSelect.options[0].value;
      } else {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = selectedClassification
          ? `No ${selectedClassification.label} items have an available office allocation`
          : 'No items have an available office allocation';
        itemSelect.append(option);
      }
      itemSelect.disabled = items.length === 0;
      const submitButton = requestForm?.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = items.length === 0;
      updateRequestQuantityLimit(items);
    }
    if (idField) idField.value = nextRequestId();
  }

  function update() {
    currentPage = 1;
    const records = getLocalRecords('requests');
    tabs.forEach(button => {
      const label = button.textContent.split('·')[0].trim();
      const count = label === 'All requests'
        ? records.length
        : records.filter(request => {
          const requestStatus = (request.status || 'Pending').toLowerCase();
          return requestStatus === label.toLowerCase()
            || (label.toLowerCase() === 'cancelled' && requestStatus === 'canceled');
        }).length;
      button.textContent = `${label} · ${count}`;
    });
    tabs.forEach(button => {
      const label = button.textContent.split('·')[0].trim();
      const active = statusFilter
        ? label.toLowerCase() === statusFilter
        : label === 'All requests';
      const styles = statusTabStyles[label] || statusTabStyles['All requests'];
      button.className = `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${active ? styles.active : styles.inactive}`;
      button.setAttribute('aria-pressed', String(active));
    });
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const periodEnd = new Date(periodStart);
    if (period?.value === 'today') {
      periodEnd.setDate(periodEnd.getDate() + 1);
    } else if (period?.value === 'week') {
      periodStart.setDate(periodStart.getDate() - ((periodStart.getDay() + 6) % 7));
      periodEnd.setTime(periodStart.getTime());
      periodEnd.setDate(periodEnd.getDate() + 7);
    } else {
      periodStart.setDate(1);
      periodEnd.setFullYear(periodStart.getFullYear(), periodStart.getMonth() + 1, 1);
    }
    [...table.rows].forEach(row => {
      const status = row.cells[4]?.innerText.toLowerCase() || '';
      const statusMatch = !statusFilter
        || status === statusFilter
        || (statusFilter === 'cancelled' && status === 'canceled');
      const queryMatch = !query?.value || row.innerText.toLowerCase().includes(query.value.toLowerCase());
      const officeMatch = !office || office.selectedIndex === 0 || row.cells[1]?.innerText.includes(office.value);
      const dateText = row.cells[0]?.querySelector('p.text-cbsua-muted')?.textContent.trim() || '';
      const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
      const requestDate = isoDate
        ? new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3]))
        : new Date(dateText);
      const periodMatch = Number.isFinite(requestDate.getTime())
        && requestDate >= periodStart
        && requestDate < periodEnd;
      row.dataset.filteredOut = String(!(statusMatch && queryMatch && officeMatch && periodMatch));
    });
    renderPage();
  }

  function renderPage() {
    const matchingRows = [...table.rows].filter(row => row.dataset.filteredOut !== 'true');
    const pageCount = Math.max(1, Math.ceil(matchingRows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    [...table.rows].forEach(row => { row.hidden = true; });
    matchingRows.forEach((row, index) => {
      row.hidden = index < (currentPage - 1) * pageSize || index >= currentPage * pageSize;
    });

    const firstItem = matchingRows.length ? (currentPage - 1) * pageSize + 1 : 0;
    const lastItem = Math.min(currentPage * pageSize, matchingRows.length);
    if (pageSummary) {
      pageSummary.textContent = `Showing ${firstItem}–${lastItem} of ${matchingRows.length} requests · Sorted by newest request`;
    }
    if (!pagination) return;

    const addPageButton = (label, page, active = false, action = '') => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'min-w-8 px-2 py-1.5 text-sm font-medium text-cbsua-primary hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-40';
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

  exportButton?.addEventListener('click', () => {
    const tableElement = table.closest('table');
    const headings = [...(tableElement?.querySelectorAll('thead th') || [])]
      .map(heading => heading.innerText.trim())
      .filter(heading => heading.toLowerCase() !== 'action');
    const visibleRows = [...table.rows]
      .filter(row => row.dataset.filteredOut !== 'true' && row.cells.length >= headings.length);
    if (!visibleRows.length) return showToast('There are no requests matching the current filters.');
    const escapeCell = value => {
      const text = String(value).replace(/[\r\n\t]+/g, ' — ').replace(/ {2,}/g, ' ').trim();
      const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const csv = [
      headings,
      ...visibleRows.map(row => [...row.cells].slice(0, headings.length).map(cell => cell.innerText))
    ].map(values => values.map(escapeCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cbsua-stock-requests.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    showToast(`Exported ${visibleRows.length} filtered request${visibleRows.length === 1 ? '' : 's'}.`);
  });

  tabs.forEach(button => button.addEventListener('click', () => {
    const label = button.textContent.split('·')[0].trim();
    statusFilter = label === 'All requests' ? '' : label.toLowerCase();
    update();
  }));
  query?.addEventListener('input', update);
  office?.addEventListener('change', update);
  period?.addEventListener('change', update);
  pagination?.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.paginationAction === 'previous') currentPage--;
    else if (button.dataset.paginationAction === 'next') currentPage++;
    else if (Number.isInteger(Number(button.dataset.page))) currentPage = Number(button.dataset.page);
    renderPage();
  });
  window.addEventListener('ims:records-updated', () => {
    refreshRequestForm();
    update();
  });
  itemSelect?.addEventListener('change', () => {
    updateRequestQuantityLimit(getLocalRecords('items'));
  });
  window.addEventListener('ims:request-classification-changed', refreshRequestForm);
  refreshRequestForm();
  update();
});
