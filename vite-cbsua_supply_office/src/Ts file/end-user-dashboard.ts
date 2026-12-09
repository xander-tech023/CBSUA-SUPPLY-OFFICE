const requestedView = new URLSearchParams(location.search).get('view');
const pageView = requestedView === 'items' || requestedView === 'requests'
  ? requestedView
  : 'dashboard';
const pageContent = {
  dashboard: {
    title: 'My Dashboard',
    description: "Track your office's requests and allocations."
  },
  items: {
    title: 'Available Items',
    description: 'Browse in-stock supplies and submit a request for your office.'
  },
  requests: {
    title: 'Request History',
    description: 'Review your requests and manage any that are still pending.'
  }
}[pageView];

document.title = `${pageContent.title} — CBSUA Supply IMS`;
const breadcrumb = document.querySelector('[data-end-user-breadcrumb]');
const pageTitle = document.querySelector('[data-end-user-page-title]');
const pageDescription = document.querySelector('[data-end-user-page-description]');
const dashboardControls = document.querySelector<HTMLElement>('[data-end-user-dashboard-controls]');
if (breadcrumb) breadcrumb.textContent = `End User Workspace / ${pageContent.title}`;
if (pageTitle) pageTitle.textContent = pageContent.title;
if (pageDescription) pageDescription.textContent = pageContent.description;
if (dashboardControls) {
  const isHidden = pageView !== 'dashboard';
  dashboardControls.hidden = isHidden;
  dashboardControls.classList.toggle('hidden', isHidden);
}
document.querySelectorAll<HTMLElement>('[data-end-user-view-section]').forEach(section => {
  const isActive = section.dataset.endUserViewSection === pageView;
  section.hidden = !isActive;
  section.classList.toggle('hidden', !isActive);
});
document.querySelectorAll<HTMLAnchorElement>('[data-end-user-nav]').forEach(link => {
  const isActive = link.dataset.endUserNav === pageView;
  link.classList.toggle('active', isActive);
  if (isActive) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
});

window.IMS.pageFeatures.push(() => {
  const availableItemList = document.getElementById('availableItemList');
  const availableItemSearch = document.getElementById('availableItemSearch');
  const availableItemCategory = document.getElementById('availableItemCategory');
  const availableItemPagination = document.getElementById('availableItemPagination');
  const officeItemAllocationList = document.getElementById('officeItemAllocationList');
  const requestList = document.getElementById('myRequestList');
  const requestHistoryPagination = document.getElementById('requestHistoryPagination');
  const itemSelect = document.getElementById('requestItem');
  const quantityInput = document.getElementById('requestQuantity');
  const requestForm = document.getElementById('requestForm');
  const notificationToggle = document.getElementById('userNotificationToggle');
  const notificationPanel = document.getElementById('userNotificationPanel');
  const notificationBadge = document.getElementById('userNotificationBadge');
  const notificationSummary = document.getElementById('userNotificationSummary');
  const notificationList = document.getElementById('userNotificationList');
  const markNotificationsRead = document.getElementById('markNotificationsRead');
  const requestClassifications = {
    consumable: { label: 'Consumable', itemClassification: 'consumable' },
    'semi-expendable': { label: 'Semi-expendable', itemClassification: 'semi-expendable' },
    'fixed-asset': { label: 'Fixed Asset', itemClassification: 'fixed asset' }
  };
  const tablePageSize = 25;
  const notificationLimit = 50;
  let currentRequests = [];
  let currentNotifications = [];
  let filteredAvailableItems = [];
  let hasAvailableItems = false;
  let availableItemsPage = 1;
  let requestHistoryPage = 1;

  function renderPagination(container, currentPage, totalItems, pageSize, itemLabel, onPageChange) {
    if (!container) return;
    container.replaceChildren();
    const totalPages = Math.ceil(totalItems / pageSize);
    container.hidden = totalPages <= 1;
    if (totalPages <= 1) return;

    const firstItem = (currentPage - 1) * pageSize + 1;
    const lastItem = Math.min(currentPage * pageSize, totalItems);
    const summary = document.createElement('p');
    summary.className = 'text-sm text-cbsua-muted';
    summary.textContent = `Showing ${firstItem}–${lastItem} of ${totalItems} ${itemLabel}`;

    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-2';
    const addButton = (label, targetPage, disabled, control) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.pageControl = control;
      button.className = 'rounded-lg border border-cbsua-border px-3 py-1.5 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50';
      button.textContent = label;
      button.disabled = disabled;
      button.setAttribute('aria-label', `${label} ${itemLabel} page`);
      button.addEventListener('click', () => {
        onPageChange(targetPage);
        container.querySelector(`[data-page-control="${control}"]`)?.focus();
      });
      controls.append(button);
    };
    addButton('Previous', currentPage - 1, currentPage === 1, 'previous');
    const pageIndicator = document.createElement('span');
    pageIndicator.className = 'min-w-20 text-center text-sm text-cbsua-muted';
    pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;
    pageIndicator.setAttribute('aria-live', 'polite');
    controls.append(pageIndicator);
    addButton('Next', currentPage + 1, currentPage === totalPages, 'next');
    container.append(summary, controls);
  }

  function makeRequestRow(request) {
    const row = document.createElement('tr');
    row.className = 'border-b border-cbsua-border/50';
    row.dataset.requestId = request.id;
    row.tabIndex = -1;

    const requestCell = document.createElement('td');
    requestCell.className = 'py-3 pr-4';
    const requestId = document.createElement('p');
    requestId.className = 'font-medium';
    requestId.textContent = request.id;
    const requestDate = document.createElement('p');
    requestDate.className = 'text-xs text-cbsua-muted';
    requestDate.textContent = request.date || 'Date not recorded';
    requestCell.append(requestId, requestDate);

    const itemCell = document.createElement('td');
    itemCell.className = 'py-3 pr-4';
    const itemName = document.createElement('p');
    itemName.className = 'break-words font-medium';
    itemName.textContent = request.item || 'Item not recorded';
    const itemQuantity = document.createElement('p');
    itemQuantity.className = 'break-words text-xs text-cbsua-muted';
    const formSummary = request.documentType
      ? `${request.supplyClassification || 'Classification not set'} · ${request.documentType}`
      : 'Existing request';
    const references = request.classificationDetails || {};
    const referenceSummary = [
      references.fundCluster && `FC: ${references.fundCluster}`,
      references.purchaseOrderNumber && `PO: ${references.purchaseOrderNumber}`,
      references.iarNumber && `IAR: ${references.iarNumber}`
    ].filter(Boolean).join(' · ');
    itemQuantity.textContent = [
      request.quantity || 'Quantity not recorded',
      formSummary,
      referenceSummary
    ].filter(Boolean).join(' · ');
    itemCell.append(itemName, itemQuantity);

    const statusCell = document.createElement('td');
    statusCell.className = 'py-3 pr-4';
    const status = request.status || 'Pending';
    const statusBadge = document.createElement('span');
    const statusClass = {
      Approved: 'bg-green-100 text-green-700',
      Issued: 'bg-blue-100 text-blue-700',
      Rejected: 'bg-red-100 text-red-700',
      Cancelled: 'bg-red-100 text-red-700',
      Canceled: 'bg-red-100 text-red-700'
    }[status] || 'bg-amber-100 text-amber-700';
    statusBadge.className = `badge rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`;
    statusBadge.textContent = status;
    statusCell.append(statusBadge);

    const actionCell = document.createElement('td');
    actionCell.className = 'py-3';
    if (status === 'Pending') {
      const actions = document.createElement('div');
      actions.className = 'flex flex-wrap gap-2';
      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'rounded-lg border border-cbsua-border px-3 py-1.5 text-xs font-medium text-cbsua-primary hover:bg-gray-50';
      editButton.dataset.editRequest = request.id;
      editButton.textContent = 'Edit request';
      const cancelButton = document.createElement('button');
      cancelButton.type = 'button';
      cancelButton.className = 'rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50';
      cancelButton.dataset.cancelRequest = request.id;
      cancelButton.textContent = 'Cancel request';
      actions.append(editButton, cancelButton);
      actionCell.append(actions);
    } else {
      actionCell.textContent = '—';
      actionCell.classList.add('text-cbsua-muted');
    }

    const remarksCell = document.createElement('td');
    remarksCell.className = 'break-words py-3 text-cbsua-muted';
    remarksCell.textContent = request.remarks || '—';
    row.append(requestCell, itemCell, statusCell, actionCell, remarksCell);
    return row;
  }

  function getNotificationReadKey(user) {
    return `cbsuaSupplyUserNotificationReads:${user.id}`;
  }

  function readNotificationKeys(user) {
    try {
      const savedKeys = JSON.parse(localStorage.getItem(getNotificationReadKey(user)) || '[]');
      if (Array.isArray(savedKeys)) return new Set(savedKeys);
      console.error('Saved notification read state has an invalid format.');
    } catch (error) {
      console.error('Saved notification read state could not be loaded.', error);
    }
    return new Set();
  }

  function saveNotificationKeys(user, readKeys) {
    try {
      localStorage.setItem(getNotificationReadKey(user), JSON.stringify([...readKeys]));
    } catch (error) {
      console.error('Notification read state could not be saved.', error);
      window.IMS.showToast?.('Notification read state could not be saved in this browser.');
    }
  }

  function notificationKey(request) {
    const status = request.status || 'Pending';
    return `${request.id}:${status}:${request.reviewedAt || request.createdAt || ''}`;
  }

  function renderNotifications(requests) {
    if (!notificationList) return;
    const user = window.IMS.currentUser;
    if (!user) return;

    currentNotifications = requests.slice(0, notificationLimit).map(request => {
      const status = request.status || 'Pending';
      const messages = {
        Pending: ['Request pending', 'Your request is waiting for Supply Office review.'],
        Approved: ['Request approved', 'Your request has been approved.'],
        Rejected: ['Request rejected', 'Your request was not approved. Contact the Supply Office if you need more information.'],
        Issued: ['Request issued', 'Your requested supplies have been issued.']
      };
      const [title, message] = messages[status] || ['Request updated', `Your request status is ${status}.`];
      return {
        key: notificationKey(request),
        requestId: request.id,
        title: `${title} · ${request.id}`,
        details: `${request.item || 'Stock item'} · ${request.quantity || 'Quantity not recorded'}. ${message}`,
        remarks: request.remarks || ''
      };
    });

    const readKeys = readNotificationKeys(user);
    const unreadCount = currentNotifications.filter(notification => !readKeys.has(notification.key)).length;
    notificationList.replaceChildren();
    if (!currentNotifications.length) {
      const emptyState = document.createElement('p');
      emptyState.className = 'px-4 py-6 text-center text-sm text-cbsua-muted';
      emptyState.textContent = 'Your request updates will appear here.';
      notificationList.append(emptyState);
    } else {
      currentNotifications.forEach(notification => {
        const unread = !readKeys.has(notification.key);
        const link = document.createElement('a');
        link.href = `end_user_dashboard.html?view=requests&requestId=${encodeURIComponent(notification.requestId)}`;
        link.dataset.notificationKey = notification.key;
        link.dataset.requestId = notification.requestId;
        link.className = `block border-b border-cbsua-border px-4 py-3 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700${unread ? ' bg-cbsua-light/50' : ''}`;

        const heading = document.createElement('div');
        heading.className = 'flex items-start justify-between gap-3';
        const title = document.createElement('p');
        title.className = 'text-sm font-medium';
        title.textContent = notification.title;
        heading.append(title);
        if (unread) {
          const newBadge = document.createElement('span');
          newBadge.className = 'shrink-0 rounded-full bg-cbsua-primary px-2 py-0.5 text-xs font-medium text-white';
          newBadge.textContent = 'New';
          heading.append(newBadge);
        }

        const details = document.createElement('p');
        details.className = 'mt-1 text-xs text-cbsua-muted';
        details.textContent = notification.details;
        link.append(heading, details);
        if (notification.remarks) {
          const remarks = document.createElement('p');
          remarks.className = 'mt-1 text-xs text-cbsua-muted';
          remarks.textContent = `Purpose: ${notification.remarks}`;
          link.append(remarks);
        }
        notificationList.append(link);
      });
      if (requests.length > notificationLimit) {
        const note = document.createElement('p');
        note.className = 'px-4 py-3 text-center text-xs text-cbsua-muted';
        note.textContent = `Showing the latest ${notificationLimit} updates. Older requests are in Request History.`;
        notificationList.append(note);
      }
    }

    if (notificationBadge) {
      notificationBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      notificationBadge.classList.toggle('hidden', unreadCount === 0);
    }
    if (notificationSummary) {
      notificationSummary.textContent = unreadCount
        ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
        : 'No new updates';
    }
    notificationToggle?.setAttribute(
      'aria-label',
      `Request notifications, ${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
    );
    if (markNotificationsRead) markNotificationsRead.disabled = unreadCount === 0;
  }

  function setNotificationPanelOpen(isOpen) {
    if (!notificationToggle || !notificationPanel) return;
    notificationPanel.classList.toggle('hidden', !isOpen);
    notificationToggle.setAttribute('aria-expanded', String(isOpen));
  }

  function updateQuantityLimit(items) {
    if (!itemSelect || !quantityInput) return;
    const selectedItem = items.find(item => item.id === itemSelect.value);
    if (!selectedItem) {
      quantityInput.removeAttribute('max');
      return;
    }
    const editingRequest = window.IMS.getLocalRecords('requests')
      .find(request => request.id === requestForm?.dataset.editingRequest);
    const requestAllocation = window.IMS.getQuarterlyRequestLimitRemaining(
      selectedItem.id,
      window.IMS.currentUser?.office,
      editingRequest?.id || '',
      editingRequest?.createdAt || new Date()
    );
    const availableQuantity = Math.min(Number(selectedItem.quantity), requestAllocation);
    quantityInput.max = String(availableQuantity);
    if (availableQuantity > 0 && Number(quantityInput.value) > availableQuantity) {
      quantityInput.value = String(availableQuantity);
    }
  }

  function renderRequestItemOptions(items) {
    if (!itemSelect) return;
    const previousValue = itemSelect.value;
    const selectedClassification = requestClassifications[requestForm?.dataset.supplyClassification];
    const editingRequest = window.IMS.getLocalRecords('requests')
      .find(request => request.id === requestForm?.dataset.editingRequest);
    const availableItems = items.filter(item => Number(item.quantity) > 0 || item.id === editingRequest?.itemId);
    const matchingItems = availableItems.filter(item => !selectedClassification
      || String(item.supplyClassification || '').trim().toLowerCase() === selectedClassification.itemClassification);
    const selectableItems = matchingItems.filter(item =>
      Number(window.IMS.getQuarterlyRequestLimitRemaining(
        item.id,
        window.IMS.currentUser?.office,
        editingRequest?.id || '',
        editingRequest?.createdAt || new Date()
      )) > 0);
    itemSelect.replaceChildren();
    selectableItems.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `${item.name} (${item.quantity} ${item.unit} available)`;
      itemSelect.append(option);
    });
    if (selectableItems.length) {
      itemSelect.value = selectableItems.some(item => item.id === previousValue)
        ? previousValue
        : selectableItems[0].id;
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = selectedClassification
        ? `No ${selectedClassification.label} items have an available office allocation`
        : 'No items have an available office allocation';
      itemSelect.append(option);
    }
    itemSelect.disabled = selectableItems.length === 0;
    const submitButton = requestForm?.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = selectableItems.length === 0;
    updateQuantityLimit(selectableItems);
  }

  function filterAvailableItems(items, availableItems = items.filter(item => Number(item.quantity) > 0)) {
    hasAvailableItems = availableItems.length > 0;
    const searchTerm = availableItemSearch?.value.trim().toLocaleLowerCase() || '';
    const activeCategory = availableItemCategory?.value || '';
    const filteredItems = availableItems.filter(item => {
      const category = item.category || 'General supplies';
      const searchableText = `${item.id} ${item.name} ${category} ${item.description || ''}`.toLocaleLowerCase();
      return searchableText.includes(searchTerm) && (!activeCategory || category === activeCategory);
    });
    filteredAvailableItems = filteredItems;
    availableItemsPage = Math.min(
      availableItemsPage,
      Math.max(1, Math.ceil(filteredAvailableItems.length / tablePageSize))
    );
    renderAvailableItemsPage();
  }

  function renderAvailableItems(items) {
    if (!availableItemList) return;
    const availableItems = items.filter(item => Number(item.quantity) > 0);
    const categories = [...new Set(availableItems.map(item => item.category || 'General supplies'))]
      .sort((left, right) => left.localeCompare(right));
    const selectedCategory = availableItemCategory?.value || '';
    if (availableItemCategory) {
      availableItemCategory.replaceChildren(new Option('All categories', ''));
      categories.forEach(category => availableItemCategory.append(new Option(category, category)));
      availableItemCategory.value = categories.includes(selectedCategory) ? selectedCategory : '';
    }
    filterAvailableItems(items, availableItems);
    renderRequestItemOptions(items);
  }

  function renderAvailableItemsPage() {
    if (!availableItemList) return;
    availableItemList.replaceChildren();

    if (!filteredAvailableItems.length) {
      const emptyRow = document.createElement('tr');
      const emptyCell = document.createElement('td');
      emptyCell.colSpan = 7;
      emptyCell.className = 'py-8 text-center text-sm text-cbsua-muted';
      emptyCell.textContent = hasAvailableItems
        ? 'No items match your search and category. Try adjusting the filters.'
        : 'There are no items currently available to request.';
      emptyRow.append(emptyCell);
      availableItemList.append(emptyRow);
    } else {
      const start = (availableItemsPage - 1) * tablePageSize;
      const pageItems = filteredAvailableItems.slice(start, start + tablePageSize);
      pageItems.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'border-b border-cbsua-border/50 last:border-b-0';
        const category = item.category || 'General supplies';
        const remaining = window.IMS.getQuarterlyRequestLimitRemaining(
          item.id, window.IMS.currentUser?.office
        );
        const cells = [item.id, item.name, category, `${item.quantity} ${item.unit}`, `${remaining} ${item.unit}`]
          .map(value => {
            const cell = document.createElement('td');
            cell.className = 'py-3 pr-4';
            cell.textContent = String(value);
            return cell;
          });
        const lowStock = window.IMS.isLowStock(item);
        const stockState = document.createElement('span');
        stockState.className = `inline-flex min-w-28 items-center justify-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
          lowStock
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`;
        stockState.setAttribute('aria-label', `${item.name}: ${lowStock ? 'low stock' : 'in stock'}`);
        stockState.title = lowStock
          ? 'Stock is at or below 25% of its starting quantity.'
          : 'Stock is above the low-stock threshold.';
        const stockDot = document.createElement('span');
        stockDot.className = `h-2 w-2 shrink-0 rounded-full ${lowStock ? 'bg-amber-500' : 'bg-emerald-500'}`;
        stockDot.setAttribute('aria-hidden', 'true');
        const stockLabel = document.createElement('span');
        stockLabel.textContent = lowStock ? 'Low stock' : 'In stock';
        stockState.append(stockDot, stockLabel);
        const statusCell = document.createElement('td');
        statusCell.className = 'px-4 py-3 text-center align-middle';
        statusCell.append(stockState);

        const requestButton = document.createElement('button');
        requestButton.type = 'button';
        requestButton.dataset.openModal = '';
        requestButton.dataset.requestItem = item.id;
        requestButton.className = 'whitespace-nowrap rounded-lg bg-cbsua-primary px-3 py-2 text-sm font-medium text-white hover:bg-green-700';
        requestButton.textContent = 'Request item';
        requestButton.disabled = remaining <= 0;
        if (requestButton.disabled) {
          requestButton.classList.add('cursor-not-allowed', 'opacity-50');
          requestButton.title = 'No request allocation remains for this item this quarter.';
        }

        const actionCell = document.createElement('td');
        actionCell.className = 'py-2';
        actionCell.append(requestButton);
        row.append(...cells, statusCell, actionCell);
        availableItemList.append(row);
      });
    }
    renderPagination(
      availableItemPagination,
      availableItemsPage,
      filteredAvailableItems.length,
      tablePageSize,
      'items',
      page => {
        availableItemsPage = page;
        renderAvailableItemsPage();
      }
    );
  }

  function renderRequestHistory(requests) {
    if (!requestList) return;
    requestList.replaceChildren();
    const totalPages = Math.max(1, Math.ceil(requests.length / tablePageSize));
    requestHistoryPage = Math.min(requestHistoryPage, totalPages);
    if (!requests.length) {
      const row = document.createElement('tr');
      const message = document.createElement('td');
      message.colSpan = 5;
      message.className = 'py-8 text-center text-sm text-cbsua-muted';
      message.textContent = 'You have not submitted any requests for this office yet.';
      row.append(message);
      requestList.append(row);
    } else {
      const start = (requestHistoryPage - 1) * tablePageSize;
      requests.slice(start, start + tablePageSize).forEach(request => {
        requestList.append(makeRequestRow(request));
      });
    }
    renderPagination(
      requestHistoryPagination,
      requestHistoryPage,
      requests.length,
      tablePageSize,
      'requests',
      page => {
        requestHistoryPage = page;
        renderRequestHistory(requests);
      }
    );
  }

  function renderOfficeItemAllocations(user) {
    if (!officeItemAllocationList) return;
    const currentYear = new Date().getFullYear();
    const quotas = window.IMS.getLocalRecords('officeQuotas')
      .filter(quota => String(quota.office || '').trim().toLowerCase()
        === String(user.office || '').trim().toLowerCase()
        && Number(quota.year) === currentYear);
    officeItemAllocationList.replaceChildren();
    if (!quotas.length) {
      const emptyState = document.createElement('p');
      emptyState.className = 'col-span-full rounded-lg border border-dashed border-cbsua-border p-6 text-center text-sm text-cbsua-muted';
      emptyState.textContent = 'No item allocations are assigned to your office for this year. Contact the Supply Office administrator.';
      officeItemAllocationList.append(emptyState);
      return;
    }

    const currentQuarter = Math.floor(new Date().getMonth() / 3);
    quotas.forEach(quota => {
      const card = document.createElement('article');
      card.className = 'rounded-lg border border-cbsua-border p-4';
      const heading = document.createElement('div');
      heading.className = 'flex items-start justify-between gap-3';
      const itemName = document.createElement('h4');
      itemName.className = 'font-semibold';
      itemName.textContent = quota.itemName;
      const allocationYear = document.createElement('span');
      allocationYear.className = 'shrink-0 text-xs text-cbsua-muted';
      allocationYear.textContent = String(quota.year);
      heading.append(itemName, allocationYear);

      const annualUsage = document.createElement('p');
      annualUsage.className = 'mt-2 text-sm text-cbsua-muted';
      annualUsage.textContent = `Annual allocation: ${quota.annualUsed} / ${quota.annualLimit} ${quota.unit} · ${Math.max(0, quota.annualLimit - quota.annualUsed)} remaining`;

      const item = window.IMS.getLocalRecords('items')
        .find(entry => String(entry.id) === String(quota.itemId));
      const requestableQuantity = item && Number(item.quantity) > 0
        ? Math.min(Number(item.quantity), Number(window.IMS.getQuarterlyRequestLimitRemaining(
          quota.itemId, user.office
        )))
        : 0;
      const requestAvailability = document.createElement('p');
      requestAvailability.className = 'mt-2 text-sm text-cbsua-muted';
      requestAvailability.textContent = requestableQuantity > 0
        ? `${requestableQuantity} ${quota.unit} can be requested this quarter.`
        : 'No quantity is currently available to request.';

      const quarters = document.createElement('div');
      quarters.className = 'mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4';
      quota.quarterLimits.forEach((limit, index) => {
        const quarter = document.createElement('div');
        quarter.className = `rounded-md px-2 py-2 text-center text-xs ${index === currentQuarter ? 'bg-cbsua-pale font-semibold text-cbsua-primary' : 'bg-gray-50 text-cbsua-muted'}`;
        quarter.textContent = `Q${index + 1}: ${quota.quarterUsage[index]} / ${limit} ${quota.unit}`;
        quarters.append(quarter);
      });
      card.append(heading, annualUsage, requestAvailability, quarters);
      if (requestableQuantity > 0) {
        const requestButton = document.createElement('button');
        requestButton.type = 'button';
        requestButton.dataset.openModal = '';
        requestButton.dataset.requestItem = quota.itemId;
        requestButton.className = 'mt-4 rounded-lg bg-cbsua-primary px-3 py-2 text-sm font-medium text-white hover:bg-green-700';
        requestButton.textContent = 'Request this item';
        card.append(requestButton);
      }
      officeItemAllocationList.append(card);
    });
  }

  function render() {
    const user = window.IMS.currentUser;
    if (!user) return;

    const officeName = user.office || 'Office not set';
    document.getElementById('userName').textContent = user.name || user.username;
    document.getElementById('userOffice').textContent = officeName;
    document.getElementById('officeGreeting').textContent = `${officeName} · ${user.employeeId || 'Employee ID not set'}`;
    renderOfficeItemAllocations(user);

    const officeKey = officeName.trim().toLowerCase();
    const employeeId = (user.employeeId || '').trim().toUpperCase();
    const requests = window.IMS.getLocalRecords('requests').filter(request => {
      if ((request.office || '').trim().toLowerCase() !== officeKey) return false;
      if (request.requesterId != null) return String(request.requesterId) === String(user.id);
      return employeeId && (request.employeeId || '').trim().toUpperCase() === employeeId;
    }).sort((left, right) => new Date(right.createdAt || right.date) - new Date(left.createdAt || left.date));
    currentRequests = requests;
    renderNotifications(requests);
    const requestCounts = requests.reduce((counts, request) => {
      const status = (request.status || 'Pending').toLowerCase();
      if (status === 'pending') counts.pending += 1;
      if (status === 'approved') counts.approved += 1;
      if (status === 'issued') counts.issued += 1;
      return counts;
    }, { pending: 0, approved: 0, issued: 0 });

    document.getElementById('myRequestCount').textContent = String(requests.length);
    document.getElementById('pendingRequestCount').textContent = String(requestCounts.pending);
    document.getElementById('approvedRequestCount').textContent = String(requestCounts.approved);
    document.getElementById('issuedRequestCount').textContent = String(requestCounts.issued);

    const requestedRequestId = new URLSearchParams(location.search).get('requestId');
    const requestedRequestIndex = requests.findIndex(request => request.id === requestedRequestId);
    if (requestedRequestIndex >= 0) {
      requestHistoryPage = Math.floor(requestedRequestIndex / tablePageSize) + 1;
    }
    renderRequestHistory(requests);

    const items = window.IMS.getLocalRecords('items');
    renderAvailableItems(items);
    const officeField = document.getElementById('requestOffice');
    const recipientField = document.getElementById('requestRecipient');
    const employeeIdField = document.getElementById('requestEmployeeId');
    if (officeField) {
      officeField.value = user.office || '';
    }
    if (recipientField) recipientField.value = user.name || '';
    if (employeeIdField) {
      employeeIdField.value = user.employeeId || '';
      employeeIdField.readOnly = Boolean(user.employeeId);
    }
  }

  itemSelect?.addEventListener('change', () => {
    updateQuantityLimit(window.IMS.getLocalRecords('items').filter(item => Number(item.quantity) > 0));
  });
  availableItemSearch?.addEventListener('input', () => {
    availableItemsPage = 1;
    filterAvailableItems(window.IMS.getLocalRecords('items'));
  });
  availableItemCategory?.addEventListener('change', () => {
    availableItemsPage = 1;
    filterAvailableItems(window.IMS.getLocalRecords('items'));
  });
  requestList?.addEventListener('click', async event => {
    const editButton = event.target.closest('[data-edit-request]');
    if (editButton) {
      const request = currentRequests.find(entry => entry.id === editButton.dataset.editRequest);
      if (!request || request.status !== 'Pending') return;
      window.dispatchEvent(new CustomEvent('ims:edit-request', {
        detail: { requestId: request.id, opener: editButton }
      }));
      return;
    }
    const cancelButton = event.target.closest('[data-cancel-request]');
    if (!cancelButton) return;
    const requestId = cancelButton.dataset.cancelRequest;
    const request = currentRequests.find(entry => entry.id === requestId);
    if (!request || request.status !== 'Pending') return;
    if (!window.confirm(`Cancel pending request ${requestId}?`)) return;
    if (await window.IMS.cancelRequest(requestId)) {
      window.IMS.showToast(`${requestId} cancelled.`);
    }
  });
  notificationToggle?.addEventListener('click', () => {
    setNotificationPanelOpen(notificationPanel?.classList.contains('hidden'));
  });
  notificationList?.addEventListener('click', event => {
    const link = event.target.closest('[data-notification-key]');
    if (!link) return;
    event.preventDefault();
    const user = window.IMS.currentUser;
    if (!user) return;
    const readKeys = readNotificationKeys(user);
    readKeys.add(link.dataset.notificationKey);
    saveNotificationKeys(user, readKeys);
    const requestId = link.dataset.requestId;
    renderNotifications(currentRequests);
    setNotificationPanelOpen(false);
    if (pageView !== 'requests') {
      const requestUrl = new URL('end_user_dashboard.html', location.href);
      requestUrl.searchParams.set('view', 'requests');
      requestUrl.searchParams.set('requestId', requestId);
      window.location.href = requestUrl.toString();
      return;
    }
    const row = [...(requestList?.querySelectorAll('tr[data-request-id]') || [])]
      .find(entry => entry.dataset.requestId === requestId);
    row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    row?.focus({ preventScroll: true });
  });
  markNotificationsRead?.addEventListener('click', () => {
    const user = window.IMS.currentUser;
    if (!user) return;
    const readKeys = readNotificationKeys(user);
    currentNotifications.forEach(notification => readKeys.add(notification.key));
    saveNotificationKeys(user, readKeys);
    renderNotifications(currentRequests);
  });
  document.addEventListener('click', event => {
    const requestButton = event.target.closest('[data-request-item]');
    if (requestButton && itemSelect) {
      const itemId = requestButton.dataset.requestItem;
      const item = window.IMS.getLocalRecords('items')
        .find(entry => String(entry.id) === String(itemId));
      const classificationKey = Object.keys(requestClassifications).find(key =>
        requestClassifications[key].itemClassification
          === String(item?.supplyClassification || '').trim().toLowerCase());
      const classificationButton = classificationKey
        ? document.querySelector(`[data-select-supply-classification="${classificationKey}"]`)
        : null;
      classificationButton?.click();
      if ([...itemSelect.options].some(option => option.value === itemId)) {
        itemSelect.value = itemId;
        itemSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (!notificationPanel?.contains(event.target) && !notificationToggle?.contains(event.target)) {
      setNotificationPanelOpen(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setNotificationPanelOpen(false);
  });
  window.addEventListener('ims:records-updated', render);
  window.addEventListener('ims:request-classification-changed', () => {
    renderRequestItemOptions(window.IMS.getLocalRecords('items'));
  });
  window.addEventListener('storage', event => {
    if (event.key?.startsWith('cbsuaSupplyUserNotificationReads:')) {
      renderNotifications(currentRequests);
    }
  });
  render();
  const requestedRequestId = new URLSearchParams(location.search).get('requestId');
  const requestedRow = [...(requestList?.querySelectorAll('tr[data-request-id]') || [])]
    .find(row => row.dataset.requestId === requestedRequestId);
  requestedRow?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  requestedRow?.focus({ preventScroll: true });
});
