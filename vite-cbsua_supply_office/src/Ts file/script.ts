import { isValidContactEmail } from './accounts.ts';

const currentPage = location.pathname.split('/').pop() || 'index.html';
window.IMS = window.IMS || {};
window.IMS.pageFeatures = window.IMS.pageFeatures || [];
try {
  const savedPreferences = JSON.parse(localStorage.getItem('cbsuaSupplyPreferences')) || {};
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = savedPreferences.theme === 'dark' ||
    (savedPreferences.theme !== 'light' && systemDark);
  document.documentElement.classList.toggle('dark', isDark);
} catch {
  // Let the regular preference initializer handle invalid or unavailable storage.
}
document.addEventListener('DOMContentLoaded', async () => {
  if (currentPage === 'index.html' || currentPage === 'navigation.html'
    || currentPage === 'asset_scanner.html') return;

  let currentUser;
  try {
    currentUser = await window.IMS.accounts.getSession();
    if (!currentUser) {
      window.location.replace('index.html');
      return;
    }
    await window.IMS.initializeRecords();
    try {
      await window.IMS.accounts.initialize(currentUser);
    } catch (error) {
      console.error('Password reset notifications could not be loaded.', error);
      const detail = error instanceof Error ? error.message : 'Please try again later.';
      showToast(`Password reset notifications are unavailable: ${detail}`);
    }
    window.dispatchEvent(new CustomEvent('ims:records-updated'));
  } catch (error) {
    console.error('The workspace could not be initialized.', error);
    const message = document.createElement('section');
    message.className = 'mx-auto mt-12 max-w-xl rounded-lg bg-red-50 p-5 text-red-800';
    const heading = document.createElement('h1');
    heading.className = 'font-semibold';
    heading.textContent = 'Could not load database records';
    const details = document.createElement('p');
    details.className = 'mt-2 text-sm';
    details.textContent = error instanceof Error
      ? error.message
      : 'An unexpected error occurred while connecting to the database.';
    const instructions = document.createElement('p');
    instructions.className = 'mt-2 text-sm';
    instructions.textContent = 'Restart the app with "npm run start:local" from the repository root. If the error mentions a database connection, make sure MySQL is running and accessible.';
    message.append(heading, details, instructions);
    document.body.replaceChildren(message);
    return;
  }
  const roleHome = currentUser?.role === 'admin'
    ? 'dashboard.html'
    : currentUser?.role === 'end-user'
      ? 'end_user_dashboard.html'
      : 'inventory.html';
  if (currentUser.role === 'end-user' && currentPage !== 'end_user_dashboard.html') {
    window.location.replace(roleHome);
    return;
  }
  if (currentPage === 'end_user_dashboard.html' && currentUser.role !== 'end-user') {
    window.location.replace(roleHome);
    return;
  }
  if (currentPage === 'dashboard.html' && !['admin', 'staff'].includes(currentUser.role)) {
    window.location.replace(roleHome);
    return;
  }
  window.IMS.currentUser = currentUser;
  window.dispatchEvent(new CustomEvent('ims:current-user-ready', { detail: currentUser }));

  const {
    getLocalRecords, saveRecord, updateRequestStatus, updateInventoryItem, updateSupplier, addInventoryRow,
    addRequestRow, addSupplierCard, nextRecordId, nextRequestId
  } = window.IMS;
  function getRequestPeriod(value) {
    let date;
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
    if (dateMatch) {
      date = new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]));
    } else {
      date = new Date(value);
    }
    if (Number.isNaN(date.getTime())) return null;
    return {
      year: date.getFullYear(),
      quarter: Math.floor(date.getMonth() / 3) + 1
    };
  }
  function getRequestQuantity(quantity) {
    const match = /^\s*(\d+)(?:\s|$)/.exec(String(quantity || ''));
    if (!match) return 0;
    const value = Number(match[1]);
    return Number.isSafeInteger(value) ? value : 0;
  }
  function getQuarterlyRequestLimitRemaining(
    itemId, officeName, excludedRequestId = '', referenceDate = new Date()
  ) {
    const period = getRequestPeriod(referenceDate);
    if (!period || !officeName) return 0;
    const quota = getLocalRecords('officeQuotas').find(entry =>
      String(entry.itemId) === String(itemId)
      && String(entry.office || '').trim().toLowerCase() === String(officeName).trim().toLowerCase()
      && Number(entry.year) === period.year);
    if (!quota) return 0;
    const quarterIndex = period.quarter - 1;
    let quarterUsed = Number(quota.quarterUsage[quarterIndex]) || 0;
    let annualUsed = Number(quota.annualUsed) || 0;
    if (excludedRequestId) {
      const request = getLocalRecords('requests').find(entry => String(entry.id) === String(excludedRequestId));
      const requestPeriod = getRequestPeriod(request?.createdAt || request?.date);
      if (request && String(request.itemId) === String(itemId)
        && String(request.office || '').trim().toLowerCase() === String(officeName).trim().toLowerCase()
        && requestPeriod?.year === period.year) {
        const excludedQuantity = getRequestQuantity(request.quantity);
        annualUsed = Math.max(0, annualUsed - excludedQuantity);
        if (requestPeriod.quarter === period.quarter) {
          quarterUsed = Math.max(0, quarterUsed - excludedQuantity);
        }
      }
    }
    const quarterRemaining = Number(quota.quarterLimits[quarterIndex]) - quarterUsed;
    const annualRemaining = Number(quota.annualLimit) - annualUsed;
    return Math.max(0, Math.min(quarterRemaining, annualRemaining));
  }
  function updateRequestLimitHint() {
    const requestForm = document.querySelector('#requestForm');
    const limitHint = requestForm?.querySelector('[data-quarterly-request-limit]');
    if (!requestForm || !limitHint) return;
    const itemId = requestForm.querySelector('#requestItem')?.value;
    const item = getLocalRecords('items').find(entry => String(entry.id) === String(itemId));
    const officeName = requestForm.querySelector('#requestOffice')?.value;
    if (!item || !officeName) {
      limitHint.textContent = 'Quarterly request limits are assigned by the administrator for each office and item.';
      return;
    }
    const editingRequest = getLocalRecords('requests')
      .find(request => request.id === requestForm.dataset.editingRequest);
    const period = getRequestPeriod(editingRequest?.createdAt || new Date());
    const quota = getLocalRecords('officeQuotas').find(entry =>
      String(entry.itemId) === String(item.id)
      && String(entry.office || '').trim().toLowerCase() === officeName.trim().toLowerCase()
      && Number(entry.year) === period?.year);
    if (!quota) {
      limitHint.textContent = `No ${period?.year || ''} request allocation has been assigned to ${officeName} for ${item.name}.`;
      return;
    }
    const remaining = getQuarterlyRequestLimitRemaining(
      item.id, officeName, editingRequest?.id || '', editingRequest?.createdAt || new Date()
    );
    const quarter = period?.quarter || 1;
    const quarterLimit = Number(quota.quarterLimits[quarter - 1]) || 0;
    const quarterUsed = Number(quota.quarterUsage[quarter - 1]) || 0;
    limitHint.textContent = `Q${quarter}: ${quarterUsed}/${quarterLimit} ${item.unit} used · ${remaining} ${item.unit} remain this quarter. Annual allocation: ${quota.annualUsed}/${quota.annualLimit} ${item.unit}. Pending, approved, and issued requests count.`;
  }
  const modalId = {
    'inventory.html': 'addItemModal',
    'stock_request.html': 'requestModal',
    'end_user_dashboard.html': 'requestModal',
    'suppliers.html': 'supplierModal',
    'receive_stock.html': 'supplierModal'
  }[currentPage];
  const pageModal = modalId ? document.getElementById(modalId) : null;
  let modalScrollLockState = null;
  function syncModalScrollLock() {
    const hasOpenModal = [...document.querySelectorAll('.fixed.inset-0:not(.ims-menu-backdrop)')]
      .some(overlay => !overlay.hidden && !overlay.classList.contains('hidden'));
    if (hasOpenModal && !modalScrollLockState) {
      modalScrollLockState = {
        documentOverflow: document.documentElement.style.overflow,
        bodyOverflow: document.body.style.overflow
      };
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else if (!hasOpenModal && modalScrollLockState) {
      document.documentElement.style.overflow = modalScrollLockState.documentOverflow;
      document.body.style.overflow = modalScrollLockState.bodyOverflow;
      modalScrollLockState = null;
    }
  }
  const modalObserver = new MutationObserver(syncModalScrollLock);
  modalObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ['class', 'hidden'],
    childList: true,
    subtree: true
  });
  syncModalScrollLock();
  const requestClassifications = {
    consumable: {
      label: 'Consumable',
      documentType: 'RIS',
      documentName: 'Requisition and Issue Slip'
    },
    'semi-expendable': {
      label: 'Semi-expendable',
      documentType: 'ICS',
      documentName: 'Inventory Custodian Slip'
    },
    'fixed-asset': {
      label: 'Fixed Asset',
      documentType: 'PAR',
      documentName: 'Property Acknowledgment Receipt'
    }
  };
  let modalOpener = null;
  function resetRequestClassification(form) {
    if (!form) return;
    form.hidden = true;
    delete form.dataset.supplyClassification;
    window.dispatchEvent(new CustomEvent('ims:request-classification-changed'));
    form.querySelector('#requestSupplyClassification').value = '';
    form.querySelector('#requestFormDocumentType').value = '';
    form.querySelector('[data-request-form-summary]').textContent = '';
    const chooser = pageModal.querySelector('[data-request-classification-step]');
    if (chooser) chooser.hidden = false;
    const heading = pageModal.querySelector('[data-request-dialog-title]');
    if (heading) heading.textContent = heading.dataset.defaultTitle;
    form.querySelectorAll('[data-request-classification-fields]').forEach(section => {
      section.hidden = true;
      section.querySelectorAll('input, textarea, select').forEach(field => {
        field.required = false;
        field.value = '';
      });
    });
  }
  function refreshRequestSupplierOptions() {
    const suppliers = getLocalRecords('suppliers');
    ['#requestIcsSupplier', '#requestParSupplier'].forEach(selector => {
      const supplierSelect = pageModal?.querySelector(selector);
      if (!supplierSelect) return;
      const previousValue = supplierSelect.value;
      supplierSelect.replaceChildren();
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = suppliers.length ? 'Choose a supplier' : 'No active suppliers available';
      supplierSelect.append(placeholder);
      suppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.id;
        option.textContent = supplier.name;
        supplierSelect.append(option);
      });
      if (suppliers.some(supplier => supplier.id === previousValue)) {
        supplierSelect.value = previousValue;
      }
    });
  }
  function selectRequestClassification(classificationKey) {
    const form = pageModal?.querySelector('#requestForm');
    const classification = requestClassifications[classificationKey];
    if (!form || !classification) return;
    form.dataset.supplyClassification = classificationKey;
    window.dispatchEvent(new CustomEvent('ims:request-classification-changed'));
    form.querySelector('#requestSupplyClassification').value = classification.label;
    form.querySelector('#requestFormDocumentType').value = classification.documentType;
    form.querySelector('[data-request-form-summary]').textContent =
      `${classification.label} · ${classification.documentType} — ${classification.documentName}`;
    const heading = pageModal.querySelector('[data-request-dialog-title]');
    if (heading) heading.textContent = `${form.dataset.editingRequest ? 'Edit' : 'Create'} ${classification.label} request`;
    const chooser = pageModal.querySelector('[data-request-classification-step]');
    if (chooser) chooser.hidden = true;
    form.querySelectorAll('[data-request-classification-fields]').forEach(section => {
      const active = section.dataset.requestClassificationFields === classificationKey;
      section.hidden = !active;
      section.querySelectorAll('input, textarea, select').forEach(field => {
        field.required = active && field.dataset.classificationRequired === classificationKey;
        if (!active) field.value = '';
      });
    });
    if (classificationKey === 'semi-expendable') {
      refreshRequestSupplierOptions();
      if (!form.dataset.editingRequest) {
        const today = new Date();
        today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
        const todayValue = today.toISOString().slice(0, 10);
        [
          '#requestIcsDeliveryReceiptDate',
          '#requestIcsPurchaseOrderDate',
          '#requestIcsIarDate'
        ].forEach(selector => {
          const dateField = form.querySelector(selector);
          if (!dateField.value) dateField.value = todayValue;
        });
      }
    }
    if (classificationKey === 'fixed-asset') refreshRequestSupplierOptions();
    form.hidden = false;
    form.querySelector('#requestItem')?.focus();
  }
  window.addEventListener('ims:records-updated', refreshRequestSupplierOptions);
  function openModal(opener) {
    if (!pageModal) return;
    modalOpener = opener || document.activeElement;
    if (pageModal.id === 'requestModal') {
      const requestForm = pageModal.querySelector('#requestForm');
      if (requestForm) {
        delete requestForm.dataset.editingRequest;
        resetRequestClassification(requestForm);
        const submitButton = requestForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.textContent = 'Submit request';
        requestForm.querySelector('#requestId').value = nextRequestId();
        const today = new Date();
        today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
        requestForm.querySelector('#requestDate').value = today.toISOString().slice(0, 10);
        const requestRecipient = requestForm.querySelector('#requestRecipient');
        const requestEmployeeId = requestForm.querySelector('#requestEmployeeId');
        requestRecipient.value = currentUser.name || currentUser.username;
        requestEmployeeId.value = currentUser.employeeId || '';
        requestRecipient.readOnly = currentUser.role === 'end-user';
        requestEmployeeId.readOnly = currentUser.role === 'end-user' && Boolean(currentUser.employeeId);
        if (currentUser.role === 'end-user') {
          requestForm.querySelector('#requestOffice').value = currentUser.office || '';
        }
        const officeOverride = new URLSearchParams(location.search).get('office');
        if (officeOverride && currentUser.role !== 'end-user') {
          requestForm.querySelector('#requestOffice').value = officeOverride;
        }
        updateRequestLimitHint();
      }
    }
    if (pageModal.id === 'supplierModal' && !pageModal.querySelector('#supplierForm').dataset.editingSupplier) {
      pageModal.querySelector('#supplierId').value = nextRecordId('suppliers', 'SUP-', 0);
    }
    pageModal.classList.remove('hidden');
    const dialog = pageModal.firstElementChild;
    if (dialog) {
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', pageModal.querySelector('h3')?.textContent.trim() || 'Form dialog');
    }
    const initialFocus = pageModal.id === 'requestModal'
      ? pageModal.querySelector('[data-select-supply-classification]')
      : pageModal.querySelector('input:not([type="hidden"]), select, textarea, button');
    initialFocus?.focus();
  }
  function closeModal() {
    if (!pageModal) return;
    pageModal.classList.add('hidden');
    modalOpener?.focus();
  }
  function resetModalForm(form) {
    if (!form) return;
    form.reset();
    delete form.dataset.editingItem;
    delete form.dataset.editingSupplier;
    delete form.dataset.editingRequest;
    const requestSubmitButton = form.querySelector('button[type="submit"]');
    if (form.id === 'requestForm' && requestSubmitButton) {
      requestSubmitButton.textContent = 'Submit request';
    }
    const idField = form.querySelector('input');
    if (idField) idField.readOnly = form.id === 'supplierForm' || form.id === 'addItemForm';
    const heading = form.closest('.fixed')?.querySelector('h3');
    if (heading) {
      heading.textContent = form.id === 'addItemForm'
        ? 'Edit inventory item'
        : form.id === 'supplierForm'
        ? 'Register new supplier'
          : heading.textContent;
    }
    if (form.id === 'addItemForm') {
      const quantityInput = [...form.querySelectorAll('input[type="number"]')][1];
      if (quantityInput) quantityInput.readOnly = true;
    }
  }

  function updateSupplierLogoPreview(form, logoData) {
    const preview = form.querySelector('[data-supplier-logo-preview]');
    const image = preview?.querySelector('img');
    if (image) image.src = logoData || '';
    if (preview) preview.hidden = !logoData;
  }

  // Shared IMS behavior
  (() => {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const preferenceKey = 'cbsuaSupplyPreferences', preferences = readPreferences();
  let toastTimer;
  let toastRoot;
  let toastSequence = 0;
  function createElement(tag, className = '', text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (arguments.length > 2) element.textContent = text;
    return element;
  }
  function setAttributes(element, attributes) {
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  }
  function createIcon(pathData, className, circle) {
    const icon = document.createElementNS(svgNamespace, 'svg');
    setAttributes(icon, { viewBox: '0 0 24 24', class: className, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'aria-hidden': 'true' });
    if (circle) {
      const shape = document.createElementNS(svgNamespace, 'circle');
      setAttributes(shape, { cx: circle[0], cy: circle[1], r: circle[2] });
      icon.append(shape);
    }
    const path = document.createElementNS(svgNamespace, 'path');
    setAttributes(path, { d: pathData, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    icon.append(path);
    return icon;
  }
  // Read preferences
  function readPreferences() {
    try {
      return JSON.parse(localStorage.getItem(preferenceKey)) || {};
    } catch {
      return {};
    }
  }
  function savePreferences() {
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preferences));
    } catch {
      showToast('Preferences could not be saved in this browser.');
    }
  }
  function applyPreferences() {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = preferences.theme === 'dark' || (preferences.theme !== 'light' && systemDark);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.fontSize = preferences.textSize === 'large' ? '18px' : '';
    document.documentElement.style.setProperty('--tw-duration', preferences.motion === 'reduced' ? '0ms' : '');
    document.documentElement.style.scrollBehavior = preferences.motion === 'reduced' ? 'auto' : '';
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      const icon = isDark
        ? createIcon('M12 2.5v2.5M12 19v2.5M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2.5 12h2.5M19 12h2.5M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77', 'h-4 w-4 fill-none stroke-current stroke-[1.8]', ['12', '12', '4'])
        : createIcon('M20 14.5A7.5 7.5 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z', 'h-4 w-4 fill-none stroke-current stroke-[1.8]');
      themeToggle.replaceChildren(icon);
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to light appearance' : 'Switch to dark appearance');
      themeToggle.title = isDark ? 'Switch to light appearance' : 'Switch to dark appearance';
    }
  }

  // Show notifications
  function showToast(message) {
    if (window.React && window.ReactDOM?.createRoot) {
      let mount = document.getElementById('ims-toast-root');
      if (!mount) {
        mount = createElement('div');
        mount.id = 'ims-toast-root';
        document.body.append(mount);
      }
      if (!toastRoot) toastRoot = window.ReactDOM.createRoot(mount);
      const Toast = ({ text }) => window.React.createElement(
        'div',
        { className: 'ims-toast', role: 'status', 'aria-live': 'polite' },
        text
      );
      toastRoot.render(window.React.createElement(Toast, { text: message, key: ++toastSequence }));
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastRoot.render(null), 3200);
      return;
    }

    let toast = document.querySelector('.ims-toast');
    if (!toast) {
      toast = createElement('div', 'ims-toast');
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
  }
  function applyTailwindUtilities() {
    const addClasses = (selector, classes) => document.querySelectorAll(selector).forEach(element => element.classList.add(...classes.split(' ')));
    addClasses('.upload-zone', 'cursor-pointer rounded-lg border-2 border-dashed border-cbsua-border p-6 text-center transition-colors hover:bg-cbsua-light/50');
    addClasses('body', 'dark:bg-gray-900 dark:text-gray-100');
    addClasses('.bg-white, .bg-gray-50, .bg-gray-100', 'dark:bg-gray-800 dark:text-gray-100');
    addClasses('.bg-cbsua-light, .bg-green-50, .bg-amber-50, .bg-red-50, .bg-orange-50', 'dark:bg-gray-700 dark:text-gray-100');
    addClasses('.text-cbsua-muted, .text-gray-500, .text-gray-600, .text-gray-700, .text-gray-800', 'dark:text-gray-300');
    addClasses('[class*="border-cbsua-border"]', 'dark:border-gray-700');
    addClasses('input:not([type="checkbox"]):not([type="file"]), select, textarea', 'dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100');
  }

  function applyProfileImage(element, avatarData) {
    if (!element) return;
    if (avatarData) {
      element.style.backgroundImage = `url("${avatarData}")`;
      element.style.backgroundPosition = 'center';
      element.style.backgroundSize = 'cover';
      element.style.color = 'transparent';
    } else {
      element.style.removeProperty('background-image');
      element.style.removeProperty('background-position');
      element.style.removeProperty('background-size');
      element.style.removeProperty('color');
    }
  }

  // Build sidebar
  function buildSidebar() {
    const sidebar = document.querySelector('aside'), main = document.querySelector('main');
    if (!sidebar || !main) return;
    const nav = sidebar.querySelector('nav') || createElement('nav');
    const currentPage = location.pathname.split('/').pop() || 'dashboard.html';
    nav.className = 'flex-1 min-h-0 overflow-hidden';
    let officesLink = nav.querySelector('a[href="offices.html"]');
    if (!officesLink && currentUser.role !== 'end-user') {
      officesLink = createElement('a', 'sidebar-link');
      officesLink.href = 'offices.html';
      officesLink.append(
        createIcon('M3.5 21V5.5l7-2.5V21m0-12h10v12M6.5 8.5h.01M6.5 12h.01M6.5 15.5h.01M14 12h2.5M14 15.5h2.5M14 19h2.5', 'h-4 w-4 fill-none stroke-current stroke-[1.8]')
      );
      officesLink.append(document.createTextNode(' Offices'));
      nav.append(officesLink);
    }
    nav.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      const page = href?.split('#')[0];
      const isCurrent = page === currentPage;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      if (page === 'dashboard.html') link.hidden = !['admin', 'staff'].includes(currentUser.role);
      if (page === 'stock_request.html') {
        const count = link.querySelector('span');
        if (count) count.textContent = String(getLocalRecords('requests').filter(request => request.status === 'Pending').length);
      }
    });
    sidebar.id = 'sidebar';
    sidebar.classList.remove('overflow-hidden');
    sidebar.classList.add('fixed', 'left-0', 'top-0', 'z-40', 'h-screen', 'w-64', 'flex', 'flex-col', 'overflow-visible', 'bg-cbsua-dark', 'p-4', 'text-white', 'transition-transform', '-translate-x-full', 'lg:translate-x-0');
    sidebar.setAttribute('aria-label', 'Workspace navigation');
    sidebar.querySelector('[data-open-settings]')?.parentElement?.remove();
    const oldProfileAvatar = document.querySelector('[data-profile-avatar]');
    const oldProfileContainer = oldProfileAvatar?.parentElement;
    const profileDropdown = document.getElementById('profileDropdown') || createElement('section');
    profileDropdown.id = 'profileDropdown';
    profileDropdown.className = 'hidden absolute bottom-full left-0 z-[60] mb-2 max-h-[min(80vh,42rem)] w-full max-w-full overflow-y-auto rounded-xl border border-cbsua-border bg-white p-3 text-left text-gray-900 shadow-xl dark:bg-gray-800 dark:text-gray-100';
    setAttributes(profileDropdown, { role: 'dialog', 'aria-label': 'Profile menu', tabindex: '-1' });
    profileDropdown.hidden = true;
    oldProfileAvatar?.remove();
    if (oldProfileContainer && oldProfileContainer !== sidebar) oldProfileContainer.remove();
    const profileFooter = createElement('div', 'relative mt-auto shrink-0 border-t border-white/10 pt-3');
    const profileButton = createElement('button', 'flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70');
    profileButton.type = 'button';
    profileButton.dataset.profileAvatar = '';
    profileButton.dataset.openProfile = '';
    setAttributes(profileButton, {
      'aria-label': 'Open profile',
      'aria-haspopup': 'dialog',
      'aria-controls': 'profileDropdown',
      'aria-expanded': 'false'
    });
    const initials = createElement('span', 'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cbsua-primary text-sm font-semibold text-white');
    initials.dataset.profileInitials = '';
    initials.textContent = currentUser.avatarData
      ? ''
      : currentUser.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    applyProfileImage(initials, currentUser.avatarData);
    const identity = createElement('span', 'min-w-0 flex-1');
    const identityName = createElement('span', 'block truncate text-sm font-medium', currentUser.name);
    identityName.dataset.profileName = '';
    const identityEmail = createElement('span', 'block truncate text-xs text-white/65', currentUser.email || currentUser.role);
    identityEmail.dataset.profileEmail = '';
    identity.append(
      identityName,
      identityEmail
    );
    const chevron = createElement('span', 'text-white/70', '⌃');
    profileButton.append(initials, identity, chevron);
    profileFooter.append(profileDropdown, profileButton);
    sidebar.append(profileFooter);
    const header = main.querySelector('.mb-8');
    const profile = header?.querySelector('[class*="sm:block"]');
    if (profile) {
      const name = profile.querySelector('p');
      const title = profile.querySelector('p + p');
      if (name) name.textContent = currentUser.name;
      if (title) title.textContent = currentUser.title;
      const avatar = profile.previousElementSibling;
      if (avatar) avatar.textContent = currentUser.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    }
    document.querySelectorAll('input[readonly]').forEach(input => {
      if (/RENJENE|RIVERA|SUPPLY OFFICER/i.test(input.value)) input.value = `${currentUser.name} — ${currentUser.title}`;
    });
    main.classList.remove('ml-64', 'lg:ml-64', 'lg:pt-6', 'lg:pt-20');
    main.classList.add('min-w-0', 'ml-0', 'lg:ml-64', 'pt-16', 'lg:pt-6');
    const menuButton = createElement('button', 'ims-menu-toggle fixed left-3 top-3 z-[80] grid h-11 w-11 place-items-center rounded-lg border border-gray-300 bg-white text-xl text-cbsua-dark shadow lg:hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100');
    menuButton.type = 'button';
    setAttributes(menuButton, { 'aria-label': 'Open workspace menu', 'aria-controls': 'sidebar', 'aria-expanded': 'false' });
    menuButton.append(createIcon('M4 7h16M4 12h16M4 17h16', 'h-5 w-5 fill-none stroke-current stroke-[1.8]'));
    const backdrop = createElement('div', 'ims-menu-backdrop fixed inset-0 z-30 hidden bg-slate-900/45 lg:hidden');
    backdrop.setAttribute('aria-hidden', 'true');
    main.before(menuButton, backdrop);
  }

  // Dialog controls
  function buildDialogs() {
    const overlay = createElement('div', 'hidden fixed inset-0 z-[100] place-items-center bg-slate-900/55 p-4');
    overlay.hidden = true;
    const section = createElement('section', 'max-h-[88vh] w-full max-w-xl overflow-auto rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-xl dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100');
    setAttributes(section, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ims-dialog-title' });
    const header = createElement('div', 'flex items-center justify-between gap-4'), headingGroup = createElement('div');
    const title = createElement('h2', 'm-0 text-xl font-bold');
    title.id = 'ims-dialog-title';
    const description = createElement('p', 'mt-1 text-sm text-gray-500 dark:text-gray-300');
    description.id = 'ims-dialog-description';
    headingGroup.append(title, description);
    const close = createElement('button', 'ims-settings-close grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gray-100 text-xl text-gray-700 dark:bg-gray-900 dark:text-gray-100', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close dialog');
    header.append(headingGroup, close);
    const content = createElement('div', 'ims-dialog-content mt-4 space-y-4 text-sm text-gray-600 dark:text-gray-300');
    const actions = createElement('div', 'ims-settings-actions mt-6 flex justify-end gap-3');
    section.append(header, content, actions);
    overlay.append(section);
    document.body.append(overlay);
    return overlay;
  }
  const dialog = buildDialogs(), dialogTitle = dialog.querySelector('#ims-dialog-title');
  const dialogPanel = dialog.querySelector('[role="dialog"]');
  const dialogDescription = dialog.querySelector('#ims-dialog-description'), dialogContent = dialog.querySelector('.ims-dialog-content');
  const dialogActions = dialog.querySelector('.ims-settings-actions');
  let dialogOpener = null;
  let confirmationAction = null;
  function setDialogWide(isWide) {
    dialogPanel.classList.toggle('max-w-xl', !isWide);
    dialogPanel.classList.toggle('max-w-5xl', isWide);
    dialogPanel.classList.toggle('max-h-[88vh]', !isWide);
    dialogPanel.classList.toggle('max-h-[92vh]', isWide);
  }
  function closeDialog() {
    dialog.hidden = true;
    dialog.classList.add('hidden');
    dialog.classList.remove('grid');
    dialogContent.replaceChildren();
    dialogActions.replaceChildren();
    confirmationAction = null;
    setDialogWide(false);
    dialogPanel.classList.remove('w-fit');
    dialogPanel.classList.add('w-full');
    if (dialogOpener?.isConnected) dialogOpener.focus();
    dialogOpener = null;
  }
  function showDialog(showClose = true) {
    dialog.hidden = false;
    dialog.classList.remove('hidden');
    dialog.classList.add('grid');
    const closeButton = dialog.querySelector('.ims-settings-close');
    closeButton.hidden = !showClose;
    closeButton.style.display = showClose ? '' : 'none';
    (showClose ? closeButton : dialogActions.querySelector('button'))?.focus();
  }
  function showConfirmation(title, description, confirmLabel, onConfirm, danger = false, request = null, showPrompt = true, showClose = true) {
    dialogOpener = document.activeElement;
    dialogTitle.textContent = title;
    dialogDescription.textContent = description;
    if (request) {
      const details = createElement('dl', 'grid grid-cols-1 gap-3 rounded-xl border border-cbsua-border bg-gray-50 p-4 sm:grid-cols-2');
      [
        ['Request / Date', request.id, request.date],
        ['Office / Recipient', request.office, request.recipient],
        ['Item / Quantity', request.item, request.quantity]
      ].forEach(([label, value, supportingText]) => {
        const group = createElement('div', 'min-w-0');
        group.append(
          createElement('dt', 'text-xs font-medium uppercase tracking-wide text-cbsua-muted', label),
          createElement('dd', 'mt-1 break-words font-medium text-gray-900 dark:text-gray-100', value || '—')
        );
        if (supportingText) {
          group.append(createElement('dd', 'mt-1 break-words text-sm text-cbsua-muted', supportingText));
        }
        details.append(group);
      });
      const noteCard = createElement('section', 'rounded-xl border border-cbsua-border bg-white p-4 dark:bg-gray-800');
      const noteLabel = createElement('label', 'mb-2 block font-medium text-gray-900 dark:text-gray-100', 'Note');
      noteLabel.htmlFor = 'confirmationReviewNote';
      const noteInput = createElement('textarea', 'w-full rounded-lg border border-cbsua-border bg-white px-3 py-2 text-gray-900 dark:bg-gray-900 dark:text-gray-100');
      noteInput.id = 'confirmationReviewNote';
      noteInput.dataset.reviewNote = '';
      noteInput.rows = 3;
      noteInput.maxLength = 2000;
      noteInput.placeholder = 'Add a note about this decision (optional)';
      noteCard.append(noteLabel, noteInput);
      dialogContent.replaceChildren(details, noteCard);
    } else if (showPrompt) {
      const prompt = createElement('div', 'mx-auto grid h-12 w-12 place-items-center rounded-full bg-cbsua-light text-xl font-bold text-cbsua-primary', danger ? '!' : '?');
      dialogContent.replaceChildren(prompt);
    } else {
      dialogContent.replaceChildren();
    }
    dialogActions.replaceChildren();
    const cancelButton = createElement('button', 'rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600', 'Cancel');
    cancelButton.type = 'button';
    cancelButton.dataset.closeDialog = '';
    const confirmButton = createElement('button', `rounded-lg px-4 py-2 text-white ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-cbsua-primary hover:bg-green-700'}`, confirmLabel);
    confirmButton.type = 'button';
    confirmButton.dataset.confirmDialog = '';
    dialogActions.append(cancelButton, confirmButton);
    confirmationAction = onConfirm;
    showDialog(showClose);
  }
  function trapFocus(event, container, selector) {
    if (event.key !== 'Tab') return;
    const focusable = [...container.querySelectorAll(selector)].filter(element => !element.hidden);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  function closeProfileDropdown(restoreFocus = false) {
    const dropdown = document.getElementById('profileDropdown');
    const avatar = document.querySelector('[data-profile-avatar]');
    if (!dropdown || !avatar) return;
    dropdown.hidden = true;
    dropdown.classList.add('hidden');
    avatar.setAttribute('aria-expanded', 'false');
    if (restoreFocus) avatar.focus();
  }

  function renderProfileAccount(content) {
    const accountHeading = createElement('h3', 'text-base font-semibold text-gray-900 dark:text-gray-100', 'Account information');
    const accountForm = createElement('form', 'grid grid-cols-1 gap-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700 sm:grid-cols-2');
    accountForm.dataset.profileForm = '';
    accountForm.noValidate = true;
    const addAccountInput = (form, labelText, id, type, value, options = {}) => {
      const wrapper = createElement('div');
      const label = createElement('label', 'mb-1 block font-medium text-gray-900 dark:text-gray-100', labelText);
      label.htmlFor = id;
      const input = createElement('input', 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100');
      input.id = id;
      input.type = type;
      input.value = value || '';
      input.required = options.required !== false;
      if (options.maxLength) input.maxLength = options.maxLength;
      if (options.minLength) input.minLength = options.minLength;
      if (options.pattern) input.pattern = options.pattern;
      input.autocomplete = options.autocomplete || 'off';
      wrapper.append(label, input);
      form.append(wrapper);
      return input;
    };
    addAccountInput(accountForm, 'First name', 'ims-account-first-name', 'text', currentUser.firstName, {
      maxLength: 40, minLength: 2, pattern: "[A-Za-zÑñ .'-]+", autocomplete: 'given-name'
    });
    addAccountInput(accountForm, 'Middle name (optional)', 'ims-account-middle-name', 'text', currentUser.middleName, {
      required: false, maxLength: 40, minLength: 1, pattern: "[A-Za-zÑñ .'-]*", autocomplete: 'additional-name'
    });
    addAccountInput(accountForm, 'Surname', 'ims-account-surname', 'text', currentUser.surname, {
      maxLength: 40, minLength: 2, pattern: "[A-Za-zÑñ .'-]+", autocomplete: 'family-name'
    });
    addAccountInput(accountForm, 'Username', 'ims-account-username', 'text', currentUser.username, {
      maxLength: 30, minLength: 4, pattern: '[A-Za-z0-9._-]+', autocomplete: 'username'
    });
    const employeeIdLabel = currentUser.role === 'end-user'
      ? 'Employee ID'
      : 'Employee ID (optional)';
    addAccountInput(accountForm, employeeIdLabel, 'ims-account-employee-id', 'text', currentUser.employeeId, {
      required: currentUser.role === 'end-user',
      maxLength: 24, minLength: 3, pattern: '[A-Za-z0-9-]+', autocomplete: 'off'
    });
    if (['admin', 'staff'].includes(currentUser.role)) {
      addAccountInput(accountForm, 'Position', 'ims-account-position', 'text', currentUser.title, {
        maxLength: 100, minLength: 2, autocomplete: 'organization-title'
      });
    }
    const accountFeedback = createElement('p', 'text-xs text-cbsua-muted');
    accountFeedback.classList.add('sm:col-span-2');
    accountFeedback.setAttribute('aria-live', 'polite');
    const saveProfile = createElement('button', 'rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700', 'Save account details');
    saveProfile.type = 'submit';
    saveProfile.classList.add('sm:col-span-2', 'justify-self-end');
    accountForm.append(accountFeedback, saveProfile);
    accountForm.addEventListener('submit', async event => {
      event.preventDefault();
      saveProfile.disabled = true;
      try {
        const user = await window.IMS.accounts.updateOwnProfile({
          firstName: accountForm.querySelector('#ims-account-first-name').value.trim(),
          middleName: accountForm.querySelector('#ims-account-middle-name').value.trim(),
          surname: accountForm.querySelector('#ims-account-surname').value.trim(),
          username: accountForm.querySelector('#ims-account-username').value.trim(),
          employeeId: accountForm.querySelector('#ims-account-employee-id').value.trim(),
          ...(['admin', 'staff'].includes(currentUser.role) ? {
            position: accountForm.querySelector('#ims-account-position').value.trim()
          } : {})
        });
        currentUser = user;
        window.IMS.currentUser = user;
        window.dispatchEvent(new CustomEvent('ims:current-user-ready', { detail: user }));
        accountFeedback.className = 'text-xs text-green-700';
        accountFeedback.textContent = 'Your account details were saved.';
        accountForm.querySelector('#ims-account-username').value = user.username;
      } catch (error) {
        accountFeedback.className = 'text-xs text-red-600';
        accountFeedback.textContent = error.message || 'Account details could not be updated.';
      } finally {
        saveProfile.disabled = false;
      }
    });
    const accountDescription = createElement(
      'p',
      'text-sm text-cbsua-muted',
      ['admin', 'staff'].includes(currentUser.role)
        ? 'Edit your own name, username, employee ID, and position. Your role and office assignment are managed by an administrator.'
        : 'Edit your own name, username, and employee ID. Your office assignment is managed by the Supply Office.'
    );
    const avatarSection = createElement('div', 'flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700 sm:flex-row sm:items-center');
    const avatarPreviewContainer = createElement('div', 'grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-cbsua-primary text-lg font-semibold text-white');
    const avatarPreview = createElement('img', 'h-full w-full object-cover');
    avatarPreview.alt = 'Profile image preview';
    if (currentUser.avatarData) avatarPreview.src = currentUser.avatarData;
    avatarPreview.hidden = !currentUser.avatarData;
    const avatarFallback = createElement(
      'span',
      'grid h-16 w-16 place-items-center rounded-full',
      currentUser.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
    );
    avatarFallback.hidden = Boolean(currentUser.avatarData);
    avatarPreviewContainer.append(avatarPreview, avatarFallback);

    const avatarControls = createElement('div', 'min-w-0 flex-1');
    const avatarLabel = createElement('label', 'mb-1 block font-medium text-gray-900 dark:text-gray-100', 'Profile image');
    avatarLabel.htmlFor = 'ims-account-avatar';
    const avatarInput = createElement('input', 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 file:mr-3 file:rounded-md file:border-0 file:bg-cbsua-light file:px-3 file:py-1 file:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100');
    avatarInput.id = 'ims-account-avatar';
    avatarInput.type = 'file';
    avatarInput.accept = 'image/png,image/jpeg,image/webp';
    const avatarFeedback = createElement('p', 'mt-1 text-xs text-cbsua-muted');
    avatarFeedback.textContent = 'PNG, JPEG, or WebP. Maximum file size: 2 MB.';
    avatarFeedback.setAttribute('aria-live', 'polite');
    avatarControls.append(avatarLabel, avatarInput, avatarFeedback);
    const saveAvatar = createElement('button', 'self-start rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700 sm:self-auto', 'Save profile image');
    saveAvatar.type = 'button';
    saveAvatar.disabled = true;
    avatarSection.append(avatarPreviewContainer, avatarControls, saveAvatar);

    let selectedAvatarData = '';
    let avatarReadSequence = 0;
    avatarInput.addEventListener('change', () => {
      const readSequence = ++avatarReadSequence;
      const file = avatarInput.files?.[0];
      if (!file) return;
      selectedAvatarData = '';
      saveAvatar.disabled = true;
      if (currentUser.avatarData) {
        avatarPreview.src = currentUser.avatarData;
        avatarPreview.hidden = false;
        avatarFallback.hidden = true;
      } else {
        avatarPreview.hidden = true;
        avatarFallback.hidden = false;
      }
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        avatarFeedback.className = 'mt-1 text-xs text-red-600';
        avatarFeedback.textContent = 'Choose a PNG, JPEG, or WebP image.';
        avatarInput.value = '';
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        avatarFeedback.className = 'mt-1 text-xs text-red-600';
        avatarFeedback.textContent = 'Profile images must be 2 MB or smaller.';
        avatarInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (readSequence !== avatarReadSequence) return;
        if (typeof reader.result !== 'string') {
          avatarFeedback.className = 'mt-1 text-xs text-red-600';
          avatarFeedback.textContent = 'The selected image could not be read.';
          return;
        }
        selectedAvatarData = reader.result;
        avatarPreview.src = selectedAvatarData;
        avatarPreview.hidden = false;
        avatarFallback.hidden = true;
        saveAvatar.disabled = false;
        avatarFeedback.className = 'mt-1 text-xs text-cbsua-muted';
        avatarFeedback.textContent = 'Image ready to save.';
      });
      reader.addEventListener('error', () => {
        if (readSequence !== avatarReadSequence) return;
        avatarFeedback.className = 'mt-1 text-xs text-red-600';
        avatarFeedback.textContent = 'The selected image could not be read.';
      });
      reader.readAsDataURL(file);
    });
    saveAvatar.addEventListener('click', async () => {
      if (!selectedAvatarData) return;
      saveAvatar.disabled = true;
      avatarInput.disabled = true;
      avatarFeedback.className = 'mt-1 text-xs text-cbsua-muted';
      avatarFeedback.textContent = 'Saving profile image...';
      try {
        currentUser = await window.IMS.accounts.updateOwnProfileAvatar(selectedAvatarData);
        window.IMS.currentUser = currentUser;
        selectedAvatarData = '';
        avatarInput.value = '';
        avatarFeedback.className = 'mt-1 text-xs text-green-700';
        avatarFeedback.textContent = 'Your profile image was saved.';
      } catch (error) {
        avatarFeedback.className = 'mt-1 text-xs text-red-600';
        avatarFeedback.textContent = error.message || 'Profile image could not be saved.';
        saveAvatar.disabled = false;
      } finally {
        avatarInput.disabled = false;
      }
    });

    content.append(accountHeading, accountDescription, avatarSection, accountForm);

    const passwordHeading = createElement('h3', 'border-t border-gray-200 pt-4 text-base font-semibold text-gray-900 dark:border-gray-700 dark:text-gray-100', 'Change password');
    const passwordForm = createElement('form', 'grid grid-cols-1 gap-4 sm:grid-cols-2');
    passwordForm.dataset.profileForm = '';
    passwordForm.noValidate = true;
    const currentPassword = addAccountInput(passwordForm, 'Current password', 'ims-settings-current-password', 'password', '', {
      maxLength: 64, autocomplete: 'current-password'
    });
    const passwordFeedback = createElement('p', 'text-xs text-cbsua-muted');
    passwordFeedback.classList.add('sm:col-span-2');
    passwordFeedback.setAttribute('aria-live', 'polite');
    passwordFeedback.textContent = 'Enter your current password to confirm this change.';
    const newPassword = addAccountInput(passwordForm, 'New password', 'ims-settings-new-password', 'password', '', {
      maxLength: 64, minLength: 8, autocomplete: 'new-password'
    });
    const confirmPassword = addAccountInput(passwordForm, 'Confirm new password', 'ims-settings-confirm-password', 'password', '', {
      maxLength: 64, minLength: 8, autocomplete: 'new-password'
    });
    const savePassword = createElement('button', 'rounded-lg bg-cbsua-primary px-4 py-2 font-medium text-white hover:bg-green-700', 'Change password');
    savePassword.type = 'submit';
    savePassword.classList.add('sm:col-span-2', 'justify-self-end');
    passwordForm.append(passwordFeedback, savePassword);
    newPassword.addEventListener('input', () => {
      if (confirmPassword.value) {
        confirmPassword.setCustomValidity(confirmPassword.value !== newPassword.value ? 'Passwords do not match.' : '');
      }
    });
    confirmPassword.addEventListener('input', () => {
      confirmPassword.setCustomValidity(confirmPassword.value !== newPassword.value ? 'Passwords do not match.' : '');
    });
    passwordForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (newPassword.value !== confirmPassword.value) {
        passwordFeedback.className = 'text-xs text-red-600';
        passwordFeedback.textContent = 'Passwords do not match.';
        return;
      }
      savePassword.disabled = true;
      try {
        await window.IMS.accounts.changePasswordFromSettings(currentPassword.value, newPassword.value);
        passwordFeedback.className = 'text-xs text-green-700';
        passwordFeedback.textContent = 'Password changed. Other active sessions have been signed out.';
        currentPassword.value = '';
        newPassword.value = '';
        confirmPassword.value = '';
        showToast('Password changed successfully.');
      } catch (error) {
        passwordFeedback.className = 'text-xs text-red-600';
        passwordFeedback.textContent = error.message || 'The password could not be changed.';
      } finally {
        savePassword.disabled = false;
      }
    });
    content.append(passwordHeading, passwordForm);
  }

  function renderProfileSettings(content) {
    const settingsGrid = createElement('div', 'grid grid-cols-1 gap-5 sm:grid-cols-3');
    const addSetting = (labelText, id, options) => {
      const wrapper = createElement('div', 'space-y-1');
      const label = createElement('label', 'font-semibold text-gray-900 dark:text-gray-100', labelText);
      label.htmlFor = id;
      const select = createElement('select', 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100');
      select.id = id;
      options.forEach(([value, text]) => {
        const option = createElement('option', '', text);
        option.value = value;
        select.append(option);
      });
      wrapper.append(label, select);
      settingsGrid.append(wrapper);
    };
    addSetting('Appearance', 'ims-theme', [['system', 'Use device setting'], ['light', 'Light'], ['dark', 'Dark']]);
    addSetting('Text size', 'ims-text-size', [['normal', 'Standard'], ['large', 'Large']]);
    addSetting('Motion', 'ims-motion', [['normal', 'Standard'], ['reduced', 'Reduced']]);
    const description = createElement('p', 'text-sm text-cbsua-muted sm:col-span-3', 'Appearance preferences apply across workspace pages on this device.');
    settingsGrid.append(description);
    const actions = createElement('div', 'flex justify-end gap-2 pt-2 sm:col-span-3');
    const resetButton = createElement('button', 'rounded-lg border border-gray-300 px-4 py-2 text-gray-900 dark:border-gray-600 dark:text-gray-100', 'Reset');
    resetButton.type = 'button';
    resetButton.dataset.profileSettingsReset = '';
    const saveButton = createElement('button', 'rounded-lg bg-cbsua-primary px-4 py-2 text-white', 'Save settings');
    saveButton.type = 'button';
    saveButton.dataset.profileSettingsSave = '';
    actions.append(resetButton, saveButton);
    settingsGrid.append(actions);
    content.append(settingsGrid);
    settingsGrid.querySelector('#ims-theme').value = preferences.theme || 'system';
    settingsGrid.querySelector('#ims-text-size').value = preferences.textSize || 'normal';
    settingsGrid.querySelector('#ims-motion').value = preferences.motion || 'normal';
  }

  function renderProfileHelp(content) {
    if (currentUser.role === 'end-user') {
      const guide = createElement('section', 'rounded-xl border border-cbsua-border bg-cbsua-pale p-4');
      guide.append(
        createElement('h3', 'text-base font-semibold text-gray-900 dark:text-gray-100', 'First-time user guide'),
        createElement('p', 'mt-1 text-sm', 'Follow these steps to submit and track a supply request.')
      );
      const steps = document.createElement('ol');
      steps.className = 'mt-3 list-decimal space-y-2 pl-5 text-sm';
      [
        'Review Available items and choose an item that is in stock.',
        'Select + New stock request, then choose Consumable, Semi-expendable, or Fixed Asset to open the matching request form.',
        'Confirm the item, enter the quantity and purpose, and check your employee ID. Your name and office are filled from your account.',
        'Submit the request. Follow its status in My request history or Request updates.',
        'You can cancel a request while it is Pending. Contact the Supply Office if a request that has already been reviewed needs a change.'
      ].forEach(text => steps.append(createElement('li', '', text)));
      guide.append(steps);
      content.append(guide);
    }

    const faqSection = createElement('section', 'grid grid-cols-1 gap-3 lg:grid-cols-2');
    const faqHeading = createElement('h3', 'text-base font-semibold text-gray-900 dark:text-gray-100 lg:col-span-2', 'Frequently Asked Questions (FAQ)');
    faqSection.append(faqHeading);
    const faqItems = [
      ['Which supply classification should I choose?', 'Choose the classification that matches the requested item. Consumable requests use the RIS form, Semi-expendable requests use ICS, and Fixed Asset requests use PAR. Ask the Supply Office if you are unsure.'],
      ['What do the request statuses mean?', 'Pending means the Supply Office has not reviewed it yet. Approved means it can proceed to issue. Issued means the supply issue was recorded. Rejected means it was not approved; Cancelled means the requester cancelled it while pending.'],
      ['Can I change or cancel a request?', 'A Pending request can be cancelled from My request history. If the Supply Office has already reviewed it, contact the Supply Office for help.'],
      ['Where can I see request updates?', 'Use Request updates near the top of your dashboard and My request history to check the latest status and remarks.'],
      ['Why can I only request some items or quantities?', 'The available-items list shows items with stock. The request form also checks current stock and displays any applicable quantity limit.'],
      ['Where are my records saved?', 'Records are saved in this browser on this device. Continue using the same browser and avoid clearing its site data if you need to keep access to those records.'],
      ['Who can help with account access or other issues?', 'Contact the Supply Office in person for account access, password resets, or operational support.']
    ];
    faqItems.forEach(([question, answer]) => {
      const entry = createElement('details', 'rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-700');
      entry.append(createElement('summary', 'cursor-pointer font-medium text-gray-900 dark:text-gray-100', question));
      entry.append(createElement('p', 'mt-2 text-sm', answer));
      faqSection.append(entry);
    });
    content.append(faqSection);
  }

  function renderProfileView(view, animate = true, direction = 'forward') {
    const dropdown = document.getElementById('profileDropdown');
    if (!dropdown) return;
    if (view !== 'home') {
      openProfileDialog(view);
      return;
    }

    const screen = createElement('div', 'space-y-4');
    const profileSummary = createElement('div', 'border-b border-cbsua-border pb-2');
    profileSummary.append(
      createElement('h2', 'text-sm font-semibold text-gray-900 dark:text-gray-100', 'Profile'),
      createElement('p', 'mt-1 break-all text-sm text-cbsua-muted', currentUser.email || currentUser.username)
    );
    const menu = createElement('div', 'space-y-0.5');
    const addMenuItem = (label, destination, iconPath, className = '') => {
      const button = createElement('button', `flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-gray-900 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700 ${className}`);
      button.type = 'button';
      button.dataset.profileView = destination;
      button.append(
        createIcon(iconPath, 'h-4 w-4 shrink-0 fill-none stroke-current stroke-[1.8]'),
        createElement('span', 'min-w-0 flex-1 truncate', label)
      );
      menu.append(button);
    };
    addMenuItem('Account Information', 'account', 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0');
    addMenuItem('Settings', 'settings', 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7Zm0-5v2m0 13v2m8.5-8.5h-2m-13 0h-2m14.01-6.01-1.42 1.42m-9.18 9.18-1.42 1.42m12.02 0-1.42-1.42m-9.18-9.18L6.49 5.99');
    menu.append(createElement('div', 'my-1 border-t border-cbsua-border'));
    addMenuItem('Help', 'help', 'M9.75 9.25A2.5 2.5 0 0 1 12 7a2.5 2.5 0 0 1 2.5 2.5c0 1.7-1.5 2.2-2.1 3.1-.2.3-.4.6-.4 1.4M12 17.5h.01M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17Z');
    menu.append(createElement('div', 'my-1 border-t border-cbsua-border'));
    addMenuItem('Sign out', 'signout', 'M15 7.5V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.5M14 12h6m0 0-2.5-2.5M20 12l-2.5 2.5', 'text-red-600 dark:text-red-400');
    screen.append(profileSummary, menu);
    dropdown.replaceChildren(screen);
    dropdown.setAttribute('aria-label', 'Profile menu');
    if (animate && preferences.motion !== 'reduced' && typeof screen.animate === 'function') {
      const offset = direction === 'back' ? '-18px' : '18px';
      screen.animate(
        [{ opacity: 0, transform: `translateX(${offset})` }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: 180, easing: 'ease-out' }
      );
    }
    dropdown.querySelector('[data-profile-view]')?.focus();
  }

  function openProfileDialog(view) {
    const titles = {
      account: 'Account Information',
      settings: 'Settings',
      help: 'Help',
      signout: 'Sign out'
    };
    const title = titles[view] || 'Profile';
    const avatar = document.querySelector('[data-profile-avatar]');
    if (!avatar) return;
    closeProfileDropdown();
    dialogOpener = avatar;
    dialogTitle.textContent = title;
    dialogDescription.textContent = view === 'account'
      ? 'View and update your account details or change your password.'
      : view === 'settings'
        ? 'Manage workspace appearance preferences.'
        : view === 'help'
          ? 'Guides and answers for using the Supply Office workspace.'
          : 'Confirm that you want to end your current session.';
    dialogContent.replaceChildren();
    dialogContent.className = 'ims-dialog-content mt-4 space-y-4 text-sm text-gray-600 dark:text-gray-300';
    dialogActions.replaceChildren();
    setDialogWide(view !== 'signout');
    dialogPanel.classList.toggle('w-fit', view === 'signout');
    dialogPanel.classList.toggle('w-full', view !== 'signout');

    if (view === 'account') renderProfileAccount(dialogContent);
    if (view === 'settings') renderProfileSettings(dialogContent);
    if (view === 'help') renderProfileHelp(dialogContent);

    if (view === 'signout') {
      dialogContent.append(createElement('p', 'text-base text-gray-700 dark:text-gray-200', 'Are you sure you want to sign out of the Supply Office workspace?'));
      const cancel = createElement('button', 'rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600', 'Cancel');
      cancel.type = 'button';
      cancel.dataset.profileModalBack = '';
      const signOut = createElement('button', 'rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700', 'Sign out');
      signOut.type = 'button';
      signOut.dataset.profileSignOut = '';
      dialogActions.append(cancel, signOut);
      showDialog(false);
    } else {
      const backButton = createElement('button', 'mr-auto rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600', 'Back to profile');
      backButton.type = 'button';
      backButton.dataset.profileModalBack = '';
      dialogActions.append(backButton);
      showDialog();
    }
    if (view === 'account' || view === 'settings') {
      dialogContent.querySelector('input, select')?.focus();
    }
  }

  function openProfile() {
    const dropdown = document.getElementById('profileDropdown');
    const avatar = document.querySelector('[data-profile-avatar]');
    if (!dropdown || !avatar) return;
    if (!dropdown.hidden) {
      closeProfileDropdown(true);
      return;
    }
    renderProfileView('home', false);
    dropdown.hidden = false;
    dropdown.classList.remove('hidden');
    avatar.setAttribute('aria-expanded', 'true');
    dropdown.querySelector('[data-profile-view]')?.focus();
  }

  function openSettings() {
    dialogTitle.textContent = 'Settings';
    dialogDescription.textContent = 'Manage workspace appearance preferences.';
    dialogContent.replaceChildren();
    const appearanceHeading = createElement('h3', 'border-t border-gray-200 pt-4 text-base font-semibold text-gray-900 dark:border-gray-700 dark:text-gray-100', 'Appearance');
    dialogContent.append(appearanceHeading);
    const addSetting = (labelText, id, options) => {
      const label = createElement('label', 'font-semibold text-gray-900 dark:text-gray-100', labelText);
      label.htmlFor = id;
      const select = createElement('select', 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100');
      select.id = id;
      options.forEach(([value, text]) => {
        const option = createElement('option', '', text);
        option.value = value;
        select.append(option);
      });
      dialogContent.append(label, select);
    };
    addSetting('Appearance', 'ims-theme', [['system', 'Use device setting'], ['light', 'Light'], ['dark', 'Dark']]);
    addSetting('Text size', 'ims-text-size', [['normal', 'Standard'], ['large', 'Large']]);
    addSetting('Motion', 'ims-motion', [['normal', 'Standard'], ['reduced', 'Reduced']]);
    dialogContent.append(createElement('p', '', 'Appearance preferences apply across workspace pages on this device.'));
    dialogActions.replaceChildren();
    const resetButton = createElement('button', 'rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600', 'Reset');
    resetButton.type = 'button';
    resetButton.dataset.resetSettings = '';
    const saveButton = createElement('button', 'rounded-lg bg-cbsua-primary px-4 py-2 text-white', 'Save settings');
    saveButton.type = 'button';
    saveButton.dataset.saveSettings = '';
    dialogActions.append(resetButton, saveButton);
    dialog.querySelector('#ims-theme').value = preferences.theme || 'system';
    dialog.querySelector('#ims-text-size').value = preferences.textSize || 'normal';
    dialog.querySelector('#ims-motion').value = preferences.motion || 'normal';
    showDialog();
  }
  function openHelp() {
    dialogTitle.textContent = 'Help & support';
    dialogDescription.textContent = 'Frequently asked questions and help for using the CBSUA Supply Office system.';
    dialogContent.replaceChildren();

    if (currentUser.role === 'end-user') {
      const guide = createElement('section', 'rounded-xl border border-cbsua-border bg-cbsua-pale p-4');
      guide.append(
        createElement('h3', 'text-base font-semibold text-gray-900 dark:text-gray-100', 'First-time user guide'),
        createElement('p', 'mt-1 text-sm', 'Follow these steps to submit and track a supply request.')
      );
      const steps = document.createElement('ol');
      steps.className = 'mt-3 list-decimal space-y-2 pl-5 text-sm';
      [
        'Review Available items and choose an item that is in stock.',
        'Select + New stock request, then choose Consumable, Semi-expendable, or Fixed Asset to open the matching request form.',
        'Confirm the item, enter the quantity and purpose, and check your employee ID. Your name and office are filled from your account.',
        'Submit the request. Follow its status in My request history or Request updates.',
        'You can cancel a request while it is Pending. Contact the Supply Office if a request that has already been reviewed needs a change.'
      ].forEach(text => steps.append(createElement('li', '', text)));
      guide.append(steps);
      dialogContent.append(guide);
    }

    const faqSection = createElement('section', 'space-y-3');
    faqSection.append(createElement('h3', 'text-base font-semibold text-gray-900 dark:text-gray-100', 'Frequently Asked Questions (FAQ)'));
    const faqItems = [
      ['Which supply classification should I choose?', 'Choose the classification that matches the requested item. Consumable requests use the RIS form, Semi-expendable requests use ICS, and Fixed Asset requests use PAR. Ask the Supply Office if you are unsure.'],
      ['What do the request statuses mean?', 'Pending means the Supply Office has not reviewed it yet. Approved means it can proceed to issue. Issued means the supply issue was recorded. Rejected means it was not approved; Cancelled means the requester cancelled it while pending.'],
      ['Can I change or cancel a request?', 'A Pending request can be cancelled from My request history. If the Supply Office has already reviewed it, contact the Supply Office for help.'],
      ['Where can I see request updates?', 'Use Request updates near the top of your dashboard and My request history to check the latest status and remarks.'],
      ['Why can I only request some items or quantities?', 'The available-items list shows items with stock. The request form also checks current stock and displays any applicable quantity limit.'],
      ['Where are my records saved?', 'Records are saved in this browser on this device. Continue using the same browser and avoid clearing its site data if you need to keep access to those records.'],
      ['Who can help with account access or other issues?', 'Contact the Supply Office in person for account access, password resets, or operational support.']
    ];
    faqItems.forEach(([question, answer]) => {
      const entry = createElement('details', 'rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-700');
      const summary = createElement('summary', 'cursor-pointer font-medium text-gray-900 dark:text-gray-100', question);
      entry.append(summary, createElement('p', 'mt-2 text-sm', answer));
      faqSection.append(entry);
    });
    dialogContent.append(faqSection);

    dialogActions.replaceChildren();
    const closeButton = createElement('button', 'rounded-lg bg-cbsua-primary px-4 py-2 text-white', 'Close');
    closeButton.type = 'button';
    closeButton.dataset.closeDialog = '';
    dialogActions.append(closeButton);
    showDialog();
  }
  function setMenuOpen(isOpen) {
    const sidebar = document.getElementById('sidebar'), button = document.querySelector('.ims-menu-toggle');
    const backdrop = document.querySelector('.ims-menu-backdrop');
    if (!sidebar || !button || !backdrop) return;
    sidebar.classList.toggle('-translate-x-full', !isOpen);
    backdrop.classList.toggle('hidden', !isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
    button.setAttribute('aria-label', isOpen ? 'Close workspace menu' : 'Open workspace menu');
    const pathData = isOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16';
    button.replaceChildren(createIcon(pathData, 'h-5 w-5 fill-none stroke-current stroke-[1.8]'));
  }

  // Click actions
  function setupActions() {
    document.addEventListener('click', async event => {
      const eventTarget = event.target;
      if (!(eventTarget instanceof Element)) return;
      const profileDropdown = document.getElementById('profileDropdown');
      const profileAvatar = document.querySelector('[data-profile-avatar]');
      if (profileDropdown && !profileDropdown.hidden
        && !profileDropdown.contains(eventTarget) && !profileAvatar?.contains(eventTarget)) {
        closeProfileDropdown();
      }
      const target = eventTarget.closest('button, a');
      if (!target) return;
      if (target.classList.contains('sidebar-link') && target.matches('a[href]')) {
        setMenuOpen(false);
      }
      if (target.matches('[data-open-settings]')) {
        dialogOpener = target;
        return openSettings();
      }
      if (target.matches('[data-open-profile]')) return openProfile();
      if (target.matches('[data-profile-view]')) {
        const view = target.dataset.profileView;
        return renderProfileView(view, true, view === 'home' ? 'back' : 'forward');
      }
      if (target.matches('[data-profile-modal-back]')) {
        closeDialog();
        return openProfile();
      }
      if (target.matches('[data-profile-settings-save], [data-profile-settings-reset]')) {
        const reset = target.matches('[data-profile-settings-reset]');
        if (reset) Object.assign(preferences, { theme: 'system', textSize: 'normal', motion: 'normal' });
        else Object.assign(preferences, {
          theme: dialog.querySelector('#ims-theme').value,
          textSize: dialog.querySelector('#ims-text-size').value,
          motion: dialog.querySelector('#ims-motion').value
        });
        savePreferences();
        applyPreferences();
        return showToast(`Appearance settings ${reset ? 'reset' : 'saved'}.`);
      }
      if (target.matches('[data-profile-sign-out]')) {
        target.disabled = true;
        try {
          await window.IMS.accounts.logout();
          window.location.href = 'index.html';
        } catch (error) {
          console.error('Sign out failed.', error);
          target.disabled = false;
          showToast('Could not sign out. Please try again.');
        }
        return;
      }
      if (target.matches('[data-open-help]')) {
        dialogOpener = target;
        return openHelp();
      }
      if (target.matches('[data-select-supply-classification]')) {
        return selectRequestClassification(target.dataset.selectSupplyClassification);
      }
      if (target.matches('[data-change-supply-classification]')) {
        const requestForm = pageModal?.querySelector('#requestForm');
        resetRequestClassification(requestForm);
        return pageModal?.querySelector('[data-select-supply-classification]')?.focus();
      }
      if (target.matches('[data-open-modal]')) return openModal(target);
      if (target.matches('[data-close-modal]')) {
        resetModalForm(target.closest('.fixed')?.querySelector('form'));
        closeModal();
        return;
      }
      if (target.matches('[data-save-settings], [data-reset-settings]')) {
        const reset = target.matches('[data-reset-settings]');
        if (reset) Object.assign(preferences, { theme: 'system', textSize: 'normal', motion: 'normal' });
        else Object.assign(preferences, {
          theme: dialog.querySelector('#ims-theme').value,
          textSize: dialog.querySelector('#ims-text-size').value,
          motion: dialog.querySelector('#ims-motion').value
        });
        savePreferences();
        applyPreferences();
        closeDialog();
        return showToast(`Appearance settings ${reset ? 'reset' : 'saved'}.`);
      }
      if (target.matches('[data-close-dialog], .ims-settings-close')) return closeDialog();
      if (target.matches('[data-confirm-dialog]')) {
        const action = confirmationAction;
        const note = dialogContent.querySelector('[data-review-note]')?.value.trim() || '';
        closeDialog();
        await action?.(note);
        return;
      }
      if (target.matches('.ims-menu-toggle')) return setMenuOpen(document.getElementById('sidebar')?.classList.contains('-translate-x-full'));
      if (target.matches('.ims-menu-backdrop')) return setMenuOpen(false);
      if (target.id === 'themeToggle') {
        preferences.theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        savePreferences();
        applyPreferences();
        return showToast(`Switched to ${preferences.theme} appearance.`);
      }
      const label = target.textContent.trim();
      if (target.matches('[data-sign-out]')) {
        event.preventDefault();
        return showConfirmation(
          'Confirm sign out',
          'Are you sure you want to sign out of the Supply Office workspace?',
          'Sign out',
          async () => {
            try {
              await window.IMS.accounts.logout();
              window.location.href = 'index.html';
            } catch (error) {
              console.error('Sign out failed.', error);
              showToast('Could not sign out. Please try again.');
            }
          },
          true,
          null,
          false,
          false
        );
      }
      if (target.matches('[data-request-action]')) {
        if (currentUser.role !== 'admin') return showToast('Only administrators can review stock requests.');
        const row = target.closest('tr');
        const requestCard = target.closest('[data-request-card]');
        const requestId = row?.dataset.requestId || requestCard?.dataset.requestId;
        const request = getLocalRecords('requests').find(entry => entry.id === requestId);
        if (!request) return showToast('The stock request could not be found.');
        const status = target.dataset.requestAction === 'approve' ? 'Approved' : 'Rejected';
        return showConfirmation(
          `${status} stock request`,
          `Are you sure you want to ${status.toLowerCase()} ${requestId}?`,
          status,
          async note => {
            if (!await updateRequestStatus(requestId, status, note)) return;
            window.IMS.refreshPage();
            const pendingCount = getLocalRecords('requests').filter(requestEntry => requestEntry.status === 'Pending').length;
            const countBadge = document.querySelector('#sidebar nav a[href="stock_request.html"] span');
            if (countBadge) countBadge.textContent = String(pendingCount);
            showToast(`${requestId} ${status.toLowerCase()}.`);
          },
          status === 'Rejected',
          request,
          true,
          false
        );
      }
      if (target.matches('[data-item-action]')) {
        const item = getLocalRecords('items').find(entry => entry.id === target.dataset.itemId);
        if (!item) return showToast('The inventory item could not be found.');
        const form = document.getElementById('addItemForm');
        if (!form) return;
        const fields = [...form.querySelectorAll('input, select, textarea')];
        const modal = document.getElementById('addItemModal');
        const heading = modal.querySelector('h3');
        fields[0].value = item.id;
        fields[1].value = item.name;
        fields[2].value = item.description || '';
        fields[3].value = [...fields[3].options].find(option => option.textContent.includes(item.category))?.value || fields[3].options[0].value;
        fields[4].value = [...fields[4].options].find(option => option.textContent.includes(item.supplier))?.value || fields[4].options[0].value;
        fields[5].value = item.supplyClassification || '';
        fields[6].value = item.unit;
        fields[7].value = item.minimum ?? 0;
        fields[8].value = item.quantity;
        fields[9].value = item.expiry || '';
        fields[0].readOnly = true;
        fields[8].readOnly = true;
        heading.textContent = `Edit ${item.name}`;
        form.dataset.editingItem = item.id;
        return openModal(target);
      }
      if (target.matches('[data-supplier-action="edit"]')) {
        const supplier = getLocalRecords('suppliers').find(entry => entry.id === target.dataset.supplierId);
        const form = document.getElementById('supplierForm');
        if (!supplier || !form) return showToast('The supplier could not be found.');
        const fields = [...form.querySelectorAll('input, select, textarea')];
        [supplier.id, supplier.name, supplier.category, supplier.contact, supplier.phone, supplier.email, supplier.address]
          .forEach((value, index) => { fields[index].value = value || ''; });
        form.dataset.supplierLogoData = supplier.logoData || '';
        updateSupplierLogoPreview(form, form.dataset.supplierLogoData);
        fields[0].readOnly = true;
        form.dataset.editingSupplier = supplier.id;
        document.querySelector('#supplierModal h3').textContent = `Edit ${supplier.name}`;
        return openModal(target);
      }
      if (label.startsWith('+ New request')) {
        location.href = 'stock_request.html?newRequest=1';
        return;
      }
      if (label.startsWith('Review requests')) {
        location.href = 'stock_request.html';
        return;
      }
      if (label === 'Receive stock') {
        location.href = 'receive_stock.html';
        return;
      }
      if (label === 'Manage categories') {
        showToast('Categories can be selected in the Add item form.');
        return;
      }
      if (label === 'Browse files') {
        document.querySelector('#receiptUpload')?.click();
        return;
      }
      if (label === 'Cancel' && target.closest('form')) {
        const form = target.closest('form');
        form.reset();
        delete form.dataset.attachmentName;
        window.IMS.refreshPage();
        return;
      }
      if (target.matches('a[href="#"]') && !target.closest('#sidebar')) {
        event.preventDefault();
        if (label.includes('Export list')) {
          const rows = [...document.querySelectorAll('main tbody tr')].filter(row => !row.hidden);
          const csv = [
            ['Request / Date', 'Office / Recipient', 'Item / Quantity', 'Handler', 'Status'],
            ...rows.map(row => [...row.cells].slice(0, 5).map(cell => cell.innerText.replace(/\s*\n\s*/g, ' — ')))
          ].map(values => values.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
          const link = document.createElement('a');
          link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
          link.download = 'cbsua-stock-requests.csv';
          document.body.append(link);
          link.click();
          setTimeout(() => {
            URL.revokeObjectURL(link.href);
            link.remove();
          }, 0);
          return;
        }
        if (label.includes('history') || label.includes('transactions')) {
          location.href = 'dashboard.html#transactions';
        } else if (label.includes('Review')) {
          if (currentUser.role !== 'admin') return showToast('Only administrators can review stock requests.');
          const row = target.closest('tr'), requestId = row?.cells[0]?.innerText.trim().split('\n')[0];
          const request = getLocalRecords('requests').find(entry => entry.id === requestId);
          if (row && request) showConfirmation(
            'Approve stock request',
            `Are you sure you want to approve ${requestId}?`,
            'Approve',
            async note => {
              if (!await updateRequestStatus(requestId, 'Approved', note)) return;
              const request = getLocalRecords('requests').find(entry => entry.id === requestId);
              if (request) addRequestRow(request);
              showToast(`${requestId} approved.`);
            },
            false,
            request,
            true,
            false
          );
        } else {
          showToast('the developer are authorized to change the password');
        }
      }
    });
    dialog.addEventListener('keydown', event => trapFocus(
      event,
      dialog,
      'button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    ));
    if (pageModal) {
      pageModal.addEventListener('keydown', event => trapFocus(
        event,
        pageModal,
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ));
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        if (!dialog.hidden) {
          closeDialog();
          return;
        }
        if (document.getElementById('profileDropdown')?.hidden === false) {
          closeProfileDropdown(true);
          return;
        }
        setMenuOpen(false);
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    });
  }
  // Form handlers
  function setupForms() {
    const supplierForm = document.getElementById('supplierForm');
    let supplierLogoReadToken = 0;
    supplierForm?.addEventListener('change', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.id !== 'supplierLogo') return;
      const readToken = ++supplierLogoReadToken;
      delete supplierForm.dataset.supplierLogoLoading;
      const file = input.files?.[0];
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        input.value = '';
        return showToast('Choose a PNG, JPG, or WebP image for the supplier logo.');
      }
      if (file.size > 10 * 1024 * 1024) {
        input.value = '';
        return showToast('The supplier logo must be no larger than 10 MB.');
      }
      supplierForm.dataset.supplierLogoLoading = 'true';
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (readToken !== supplierLogoReadToken) return;
        delete supplierForm.dataset.supplierLogoLoading;
        if (typeof reader.result !== 'string') {
          return showToast('The supplier logo could not be read. Choose another image and try again.');
        }
        supplierForm.dataset.supplierLogoData = reader.result;
        updateSupplierLogoPreview(supplierForm, reader.result);
      });
      reader.addEventListener('error', () => {
        if (readToken !== supplierLogoReadToken) return;
        delete supplierForm.dataset.supplierLogoLoading;
        showToast('The supplier logo could not be read. Choose another image and try again.');
      });
      reader.readAsDataURL(file);
    });
    supplierForm?.addEventListener('click', event => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('[data-remove-supplier-logo]')) return;
      supplierLogoReadToken++;
      delete supplierForm.dataset.supplierLogoLoading;
      supplierForm.dataset.supplierLogoData = '';
      supplierForm.querySelector('#supplierLogo').value = '';
      updateSupplierLogoPreview(supplierForm, '');
    });
    supplierForm?.addEventListener('input', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
      if (input.name === 'phoneNumber') input.value = input.value.replace(/\D/g, '').slice(0, 11);
      if (input.name === 'supplierName') input.setCustomValidity('');
      if (input.name === 'emailAddress') {
        input.setCustomValidity(input.value && !isValidContactEmail(input.value)
          ? 'Enter a valid email address, such as name@gmail.com or name@cbsua.edu.ph.'
          : '');
      }
    });
    supplierForm?.addEventListener('reset', () => {
      supplierForm.querySelector('#supplierName')?.setCustomValidity('');
      supplierForm.querySelector('#emailAddress')?.setCustomValidity('');
      supplierLogoReadToken++;
      delete supplierForm.dataset.supplierLogoLoading;
      delete supplierForm.dataset.supplierLogoData;
      updateSupplierLogoPreview(supplierForm, '');
    });

    document.addEventListener('submit', async event => {
      const form = event.target;
      if (form.id === 'loginForm' || form.id === 'officeQuotaForm'
        || form.id === 'addCategoryForm'
        || form.matches('[data-profile-form]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (form.id === 'addItemForm') {
        const itemIdBeingEdited = form.dataset.editingItem;
        if (!itemIdBeingEdited) {
          return showToast('Create new inventory items through Receive Stock.');
        }
        const fields = [...form.querySelectorAll('input, select, textarea')];
        const minimum = Number(fields[7].value);
        const quantity = Number(fields[8].value);
        if (!Number.isSafeInteger(minimum) || minimum < 0 || !Number.isFinite(quantity) || quantity < 0) {
          return showToast('Minimum quantity must be a whole number greater than or equal to zero.');
        }
        const item = {
          id: fields[0].value.trim().toUpperCase(), name: fields[1].value.trim(),
          description: fields[2].value.trim(), category: fields[3].value,
          supplier: fields[4].value,
          supplyClassification: fields[5].value,
          unit: fields[6].value.trim(), minimum, quantity, expiry: fields[9].value
        };
        const savedItem = await updateInventoryItem(itemIdBeingEdited, item);
        if (!savedItem) return;
        addInventoryRow(savedItem);
        document.querySelector('#searchInput')?.dispatchEvent(new Event('input', { bubbles: true }));
        form.reset();
        fields[0].readOnly = true;
        fields[8].readOnly = true;
        delete form.dataset.editingItem;
        document.querySelector('#addItemModal h3').textContent = 'Edit inventory item';
        closeModal();
        window.IMS.refreshPage();
        return showToast(`${savedItem.id} updated successfully.`);
      }
      if (form.id === 'requestForm') {
        const itemId = form.querySelector('#requestItem').value;
        const item = getLocalRecords('items').find(entry => entry.id === itemId);
        const quantity = Number(form.querySelector('#requestQuantity').value);
        const classificationKey = form.dataset.supplyClassification;
        const classification = requestClassifications[classificationKey];
        const editingRequestId = form.dataset.editingRequest || '';
        const requestBeingEdited = editingRequestId
          ? getLocalRecords('requests').find(entry => entry.id === editingRequestId)
          : null;
        if (!item || !Number.isSafeInteger(quantity) || quantity <= 0) {
          return showToast('Choose an item and enter a whole-number quantity greater than zero.');
        }
        if (!classification) {
          return showToast('Choose a Supply Classification before completing the request form.');
        }
        if (editingRequestId && (!requestBeingEdited
          || requestBeingEdited.status !== 'Pending'
          || currentUser.role !== 'end-user'
          || String(requestBeingEdited.requesterId) !== String(currentUser.id)
          || String(requestBeingEdited.office || '').trim().toLowerCase()
            !== String(currentUser.office || '').trim().toLowerCase())) {
          return showToast('Only your own pending requests for your office can be edited.');
        }
        if (String(item.supplyClassification || '').trim().toLowerCase() !== classification.label.toLowerCase()) {
          return showToast('Choose an item that matches the selected supply classification.');
        }
        const today = new Date();
        today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
        const requestDate = today.toISOString().slice(0, 10);
        const classificationDetails = {};
        if (classificationKey === 'semi-expendable') {
          const specifications = form.querySelector('#requestIcsSpecifications').value.trim();
          if (!specifications) return showToast('Enter the specifications required for the ICS request.');
          const usefulLifeText = form.querySelector('#requestUsefulLife').value.trim();
          const usefulLife = usefulLifeText ? Number(usefulLifeText) : null;
          if (usefulLifeText && (!Number.isFinite(usefulLife) || usefulLife < 1)) {
            return showToast('Estimated useful life must be at least one year.');
          }
          classificationDetails.specifications = specifications;
          classificationDetails.estimatedUsefulLifeYears = usefulLife;
          const unitCostText = form.querySelector('#requestIcsUnitCost').value.trim();
          const unitCost = unitCostText ? Number(unitCostText) : null;
          if (unitCostText && (!Number.isFinite(unitCost) || unitCost < 0)) {
            return showToast('ICS unit cost must be zero or greater.');
          }
          classificationDetails.unitCost = unitCost;
          const supplierId = form.querySelector('#requestIcsSupplier').value;
          const supplier = getLocalRecords('suppliers').find(entry => entry.id === supplierId);
          if (supplierId && !supplier) return showToast('Choose a valid active supplier.');
          classificationDetails.supplier = supplier?.name || '';
          classificationDetails.deliveryReceiptDate = form.querySelector('#requestIcsDeliveryReceiptDate').value;
          classificationDetails.purchaseOrderNumber = form.querySelector('#requestIcsPurchaseOrderNumber').value.trim();
          classificationDetails.purchaseOrderDate = form.querySelector('#requestIcsPurchaseOrderDate').value;
          classificationDetails.iarNumber = form.querySelector('#requestIcsIarNumber').value.trim();
          classificationDetails.iarDate = form.querySelector('#requestIcsIarDate').value;
          if (classificationDetails.purchaseOrderNumber.length > 80 || classificationDetails.iarNumber.length > 80) {
            return showToast('P.O. and IAR numbers must be 80 characters or fewer.');
          }
        } else if (classificationKey === 'fixed-asset') {
          const specifications = form.querySelector('#requestSpecifications').value.trim();
          if (!specifications) return showToast('Enter the specifications required for the PAR request.');
          const amountText = form.querySelector('#requestParAmount').value.trim();
          const amount = amountText ? Number(amountText) : null;
          if (amountText && (!Number.isFinite(amount) || amount < 0)) {
            return showToast('PAR amount must be zero or greater.');
          }
          classificationDetails.specifications = specifications;
          const supplierId = form.querySelector('#requestParSupplier').value;
          const supplier = getLocalRecords('suppliers').find(entry => entry.id === supplierId);
          if (supplierId && !supplier) return showToast('Choose a valid active supplier.');
          classificationDetails.supplier = supplier?.name || '';
          classificationDetails.dateAcquired = form.querySelector('#requestParDateAcquired').value;
          classificationDetails.amount = amount;
        }
        const officeOverride = new URLSearchParams(location.search).get('office');
        if (officeOverride && !window.IMS.accounts.getOfficeId(officeOverride)) {
          return showToast('Choose a valid office for this stock request.');
        }
        const requestOffice = form.querySelector('#requestOffice');
        if (currentUser.role === 'admin') {
          requestOffice.value = officeOverride || 'Supply Office';
        } else if (officeOverride) {
          requestOffice.value = officeOverride;
        }
        const request = {
          id: requestBeingEdited?.id || nextRequestId(),
          date: requestBeingEdited?.date || requestDate,
          createdAt: requestBeingEdited?.createdAt || new Date().toISOString(),
          office: form.querySelector('#requestOffice').value,
          recipient: form.querySelector('#requestRecipient').value.trim(),
          employeeId: form.querySelector('#requestEmployeeId').value.trim().toUpperCase(),
          requesterId: currentUser.id,
          item: item.name,
          itemId,
          quantity: `${quantity} ${item.unit}`,
          supplyClassification: classification.label,
          documentType: classification.documentType,
          classificationDetails,
          status: 'Pending',
          remarks: form.querySelector('#requestRemarks').value.trim()
        };
        if (!/^[A-Z0-9-]{3,24}$/.test(request.employeeId)) {
          return showToast('Enter an employee ID using 3–24 letters, numbers, or hyphens.');
        }
        if (currentUser.role === 'end-user') {
          const updated = await window.IMS.accounts.updateEmployeeId(currentUser.username, request.employeeId);
          if (!updated) return;
        }
        if (currentUser.role === 'end-user' && quantity > item.quantity) {
          return showToast(`Only ${item.quantity} ${item.unit} are currently available.`);
        }
        const remainingQuarterlyQuantity = getQuarterlyRequestLimitRemaining(
          itemId, request.office, requestBeingEdited?.id || '', requestBeingEdited?.createdAt || new Date()
        );
        if (quantity > remainingQuarterlyQuantity) {
          return showToast(
            `Request limit exceeded. Only ${remainingQuarterlyQuantity} ${item.unit} remain in this office's assigned allocation.`
          );
        }
        if (!requestBeingEdited && getLocalRecords('requests').some(savedRequest => savedRequest.id === request.id)) {
          return showToast(`${request.id} already exists.`);
        }
        const savedRequest = requestBeingEdited
          ? await window.IMS.updateRequest(request)
          : await saveRecord('requests', request);
        if (!savedRequest) return;
        form.reset();
        delete form.dataset.editingRequest;
        const submitButton = form.querySelector('button[type="submit"]');
        if (submitButton) submitButton.textContent = 'Submit request';
        closeModal();
        window.IMS.refreshPage();
        const successMessage = requestBeingEdited
          ? `${savedRequest.id} updated successfully.`
          : `${savedRequest.id} saved successfully as pending.`;
        const propertyNumber = classificationKey === 'fixed-asset'
          ? savedRequest.classificationDetails?.propertyNumber
          : '';
        return showToast(propertyNumber
          ? `${successMessage} Property Number: ${propertyNumber}.`
          : successMessage);
      }
      if (form.id === 'supplierForm') {
        if (form.dataset.supplierLogoLoading) {
          return showToast('Wait for the supplier logo to finish loading before saving.');
        }
        const fields = [...form.querySelectorAll('input, select, textarea')];
        const emailField = fields[5];
        if (emailField.value && !isValidContactEmail(emailField.value)) {
          return showToast('Enter a valid email address, such as name@gmail.com or name@cbsua.edu.ph.');
        }
        const supplier = {
          id: fields[0].value.trim(), name: fields[1].value.trim(), category: fields[2].value.trim(),
          contact: fields[3].value.trim(), phone: fields[4].value.trim(), email: fields[5].value.trim(),
          address: fields[6].value.trim(), logoData: form.dataset.supplierLogoData || ''
        };
        const supplierBeingEdited = form.dataset.editingSupplier;
        if (getLocalRecords('suppliers').some(entry =>
          entry.id !== supplierBeingEdited
          && entry.name.toLowerCase() === supplier.name.toLowerCase())) {
          return showToast('A supplier with this name already exists.');
        }
        const savedSupplier = supplierBeingEdited
          ? await updateSupplier(supplierBeingEdited, supplier)
          : await saveRecord('suppliers', supplier);
        if (!savedSupplier) return;
        if (supplierBeingEdited) window.IMS.refreshPage();
        else {
          addSupplierCard(savedSupplier);
          fields[0].value = nextRecordId('suppliers', 'SUP-', 0);
          const list = document.querySelector('#supplierCardList');
          const count = document.querySelector('#supplierRecordCount');
          if (count && list) count.textContent = `${list.children.length} supplier records`;
          window.IMS.refreshPage();
        }
        window.dispatchEvent(new CustomEvent('ims:supplier-saved', { detail: savedSupplier }));
        resetModalForm(form);
        if (form.id === 'supplierForm') fields[0].value = nextRecordId('suppliers', 'SUP-', 0);
        closeModal();
        return showToast(`${savedSupplier.id} — ${supplier.name} ${supplierBeingEdited ? 'updated' : 'saved'} successfully.`);
      }
      if (form.id === 'receiveForm') {
        const quantity = Number(form.querySelector('#receiveQuantity').value);
        if (!Number.isSafeInteger(quantity) || quantity <= 0) return showToast('Enter a whole-number quantity greater than zero.');
        const itemId = form.querySelector('#receiveItem').value;
        const receivingNewItem = itemId === '__new_item__';
        const item = getLocalRecords('items').find(entry => entry.id === itemId);
        if (!item && !receivingNewItem) return showToast('Choose an inventory item or select “Receive a new item”.');
        const supplierId = form.querySelector('#receiveSupplier').value;
        const supplier = getLocalRecords('suppliers').find(entry => entry.id === supplierId);
        if (!supplier) return showToast('Choose a valid active supplier.');
        let newItem;
        if (receivingNewItem) {
          newItem = {
            name: form.querySelector('#receiveNewItemName').value.trim(),
            unit: form.querySelector('#receiveNewItemUnit').value.trim(),
            category: form.querySelector('#receiveNewItemCategory').value.trim(),
            supplyClassification: form.querySelector('#receiveNewItemClassification').value,
            minimum: Number(form.querySelector('#receiveNewItemMinimum').value),
            description: form.querySelector('#receiveNewItemDescription').value.trim()
          };
          if (!newItem.name || !newItem.unit || !newItem.category || !newItem.supplyClassification
            || !Number.isFinite(newItem.minimum) || newItem.minimum < 0) {
            return showToast('Complete the new item name, unit, category, classification, and minimum quantity.');
          }
          if (!Number.isSafeInteger(newItem.minimum)) {
            return showToast('Minimum quantity must be a whole number.');
          }
        }
        const deliveryReference = form.querySelector('#deliveryReference').value.trim();
        if (getLocalRecords('receipts').some(entry => entry.deliveryReference === deliveryReference)) {
          return showToast('This delivery reference has already been recorded.');
        }
        const receipt = {
          id: nextRecordId('receipts', `RCV-${new Date().getFullYear()}-`, 0),
          supplier: supplier.name,
          deliveryReference,
          itemId: item?.id || '',
          itemName: item?.name || newItem.name,
          ...(newItem ? { newItem: { ...newItem, supplier: supplier.name } } : {}),
          quantity,
          receivedDate: form.querySelector('#receivedDate').value,
          receivedBy: form.querySelector('#receivedBy').value.trim(),
          batchNumber: form.querySelector('#batchNumber').value.trim(),
          expiryDate: form.querySelector('#expiryDate').value,
          remarks: form.querySelector('#receiveRemarks').value.trim(),
          attachmentName: form.dataset.attachmentName || form.querySelector('#receiptUpload')?.files[0]?.name || ''
        };
        const savedReceipt = await saveRecord('receipts', receipt);
        if (!savedReceipt) return;
        form.reset();
        form.querySelector('#receiveItem').dispatchEvent(new Event('change', { bubbles: true }));
        delete form.dataset.attachmentName;
        form.querySelector('#receivedBy').value = `${currentUser.name} — ${currentUser.title}`;
        const today = new Date();
        today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
        form.querySelector('#receivedDate').value = today.toISOString().slice(0, 10);
        window.IMS.refreshPage?.();
        return showToast(`${savedReceipt.id} saved successfully and supply record updated.`);
      }
      if (form.id === 'issueForm') {
        const requestId = form.querySelector('#issueRequest').value;
        const request = getLocalRecords('requests').find(entry => entry.id === requestId);
        const itemId = form.querySelector('#issueItemId').value;
        const item = getLocalRecords('items').find(entry => entry.id === itemId);
        const quantity = Number(form.querySelector('#issueQuantity').value);
        const requested = request ? window.IMS.getRemainingRequestQuantity(request) : 0;
        if (!request || request.status !== 'Approved') return showToast('Choose an approved request.');
        if (!item || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > requested) {
          return showToast(`Issue a whole-number quantity from 1 to ${requested}.`);
        }
        let requestingEndUser;
        try {
          requestingEndUser = await window.IMS.accounts.findRequestingEndUser(request);
        } catch (error) {
          console.error('The request recipient could not be verified.', error);
          const detail = error instanceof Error ? error.message : 'Please try again.';
          return showToast(`Could not verify the end user for this request: ${detail}`);
        }
        if (!requestingEndUser?.name) {
          return showToast('The end user for this request could not be verified. No issuance was recorded.');
        }
        if (!document.querySelector('#issueConfirmed').checked) return showToast('Confirm the recipient and physical quantity before issuing.');
        const issuance = {
          id: nextRecordId('issuances', `ISS-${new Date().getFullYear()}-`, 0), requestId,
          itemId, itemName: item.name, quantity,
          office: request.office, recipient: requestingEndUser.name,
          recipientEmployeeId: request.employeeId || '',
          date: form.querySelector('#issueDate').value, handledBy: `${currentUser.name} — ${currentUser.title}`,
          remarks: form.querySelector('textarea')?.value.trim() || ''
        };
        const savedIssuance = await saveRecord('issuances', issuance);
        if (!savedIssuance) return;
        window.dispatchEvent(new CustomEvent('ims:issuance-saved', { detail: savedIssuance }));
        form.reset();
        window.IMS.refreshPage?.();
        return showToast(`${savedIssuance.id} saved successfully and stock balance updated.`);
      }
    }, true);
  }
  Object.assign(window.IMS, {
    createIcon,
    showToast,
    getQuarterlyRequestLimitRemaining,
  });
  applyTailwindUtilities();
  buildSidebar();
  window.addEventListener('ims:current-user-ready', event => {
    const user = event.detail || currentUser;
    const header = document.querySelector('main .mb-8');
    const profile = header?.querySelector('[class*="sm:block"]');
    const name = profile?.querySelector('p');
    const title = profile?.querySelector('p + p');
    const avatar = profile?.previousElementSibling;
    if (name) name.textContent = user.name;
    if (title) title.textContent = user.title;
    if (avatar) avatar.textContent = user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    const profileAvatar = document.querySelector('[data-profile-avatar]');
    if (profileAvatar) {
      const initials = profileAvatar.querySelector('[data-profile-initials]');
      if (initials) {
        initials.textContent = user.avatarData
          ? ''
          : user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
        applyProfileImage(initials, user.avatarData);
      }
      const identityName = profileAvatar.querySelector('[data-profile-name]');
      const identityEmail = profileAvatar.querySelector('[data-profile-email]');
      if (identityName) identityName.textContent = user.name;
      if (identityEmail) identityEmail.textContent = user.email || user.role;
    }
    const profileName = document.getElementById('profileDisplayName');
    const profileMeta = document.getElementById('profileDisplayMeta');
    if (profileName) profileName.textContent = user.name;
    if (profileMeta) profileMeta.textContent = [user.title, user.office].filter(Boolean).join(' · ') || user.role;
    document.querySelector('[data-profile-field="username"]')?.replaceChildren(user.username);
    document.querySelector('[data-profile-field="role"]')?.replaceChildren(user.role);
    document.querySelector('[data-profile-field="email"]')?.replaceChildren(user.email || '');
    document.querySelector('[data-profile-field="employeeId"]')?.replaceChildren(user.employeeId || '');
    document.querySelector('[data-profile-field="office"]')?.replaceChildren(user.office || '');
  });
  function updatePendingCount() {
    const badge = document.querySelector('#sidebar nav a[href="stock_request.html"] span');
    if (badge) badge.textContent = String(getLocalRecords('requests').filter(request => request.status === 'Pending').length);
  }
  window.addEventListener('ims:records-updated', updatePendingCount);
  updatePendingCount();
  applyPreferences();
  window.addEventListener('ims:edit-request', event => {
    const requestId = event.detail?.requestId;
    const request = getLocalRecords('requests').find(entry => entry.id === requestId);
    if (!pageModal || pageModal.id !== 'requestModal' || currentUser.role !== 'end-user'
      || !request || request.status !== 'Pending'
      || String(request.requesterId) !== String(currentUser.id)
      || String(request.office || '').trim().toLowerCase()
        !== String(currentUser.office || '').trim().toLowerCase()) {
      return showToast('Only your own pending requests for your office can be edited.');
    }

    const classificationKey = Object.keys(requestClassifications).find(key =>
      requestClassifications[key].label.toLowerCase()
        === String(request.supplyClassification || '').trim().toLowerCase());
    if (!classificationKey) return showToast('This request has an unsupported supply classification.');

    openModal(event.detail?.opener);
    const form = pageModal.querySelector('#requestForm');
    form.dataset.editingRequest = request.id;
    selectRequestClassification(classificationKey);
    form.querySelector('#requestId').value = request.id;
    form.querySelector('#requestDate').value = request.date || '';
    form.querySelector('#requestOffice').value = currentUser.office || request.office || '';
    form.querySelector('#requestRecipient').value = currentUser.name || request.recipient || '';
    form.querySelector('#requestEmployeeId').value = request.employeeId || currentUser.employeeId || '';
    form.querySelector('#requestEmployeeId').readOnly = true;
    form.querySelector('#requestItem').value = request.itemId;
    form.querySelector('#requestItem').dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelector('#requestQuantity').value = getRequestQuantity(request.quantity) || '';
    form.querySelector('#requestRemarks').value = request.remarks || '';

    const details = request.classificationDetails || {};
    const detailFields = {
      '#requestIcsSpecifications': details.specifications,
      '#requestUsefulLife': details.estimatedUsefulLifeYears,
      '#requestIcsUnitCost': details.unitCost,
      '#requestIcsSupplier': getLocalRecords('suppliers')
        .find(supplier => supplier.name === details.supplier)?.id || '',
      '#requestIcsDeliveryReceiptDate': details.deliveryReceiptDate,
      '#requestIcsPurchaseOrderNumber': details.purchaseOrderNumber,
      '#requestIcsPurchaseOrderDate': details.purchaseOrderDate,
      '#requestIcsIarNumber': details.iarNumber,
      '#requestIcsIarDate': details.iarDate,
      '#requestSpecifications': details.specifications,
      '#requestParPropertyNumber': details.propertyNumber,
      '#requestParDateAcquired': details.dateAcquired,
      '#requestParAmount': details.amount,
      '#requestParSupplier': getLocalRecords('suppliers')
        .find(supplier => supplier.name === details.supplier)?.id || ''
    };
    Object.entries(detailFields).forEach(([selector, value]) => {
      const field = form.querySelector(selector);
      if (field) field.value = value ?? '';
    });

    const heading = pageModal.querySelector('[data-request-dialog-title]');
    if (heading) heading.textContent = 'Edit pending request';
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.textContent = 'Save changes';
  });
  setupActions();
  setupForms();
  const requestForm = document.querySelector('#requestForm');
  requestForm?.addEventListener('input', updateRequestLimitHint);
  requestForm?.addEventListener('change', updateRequestLimitHint);
  window.addEventListener('ims:records-updated', updateRequestLimitHint);
  if (new URLSearchParams(location.search).has('newRequest')) {
    window.setTimeout(() => openModal(), 0);
  }
  window.IMS.pageFeatures.forEach(initialize => initialize());
  updateRequestLimitHint();
})();
});
