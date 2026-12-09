window.IMS.pageFeatures.push(() => {
  const { getLocalRecords, showToast } = window.IMS;
  const form = document.getElementById('receiveForm');
  if (!form) return;

  const supplierSelect = form.querySelector('#receiveSupplier');
  const addSupplierControl = document.createElement('button');
  addSupplierControl.type = 'button';
  addSupplierControl.dataset.openModal = '';
  addSupplierControl.hidden = true;
  form.append(addSupplierControl);
  const itemSelect = form.querySelector('#receiveItem');
  const quantityInput = form.querySelector('#receiveQuantity');
  const newItemFields = form.querySelector('[data-new-item-fields]');
  const newItemControls = [...(newItemFields?.querySelectorAll('input, select, textarea') || [])];
  const newItemName = form.querySelector('#receiveNewItemName');
  const newItemUnit = form.querySelector('#receiveNewItemUnit');
  const newItemCategoryList = form.querySelector('#receiveItemCategories');
  const receiptUpload = form.querySelector('#receiptUpload');
  const uploadZone = receiptUpload?.closest('.upload-zone');
  const uploadLabel = uploadZone?.querySelector('p');
  const previewCard = [...document.querySelectorAll('.stat-card')]
    .find(card => card.querySelector('h5')?.textContent.trim() === 'Stock balance preview');
  const readyCard = [...document.querySelectorAll('.stat-card')]
    .find(card => card.querySelector('h5')?.textContent.trim() === 'Ready to record');
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  form.querySelector('#receivedDate').value = today.toISOString().slice(0, 10);
  form.querySelector('#receivedBy').value = `${window.IMS.currentUser.name} — ${window.IMS.currentUser.title}`;

  function populateOptions(select, entries, valueFor, labelFor, emptyText) {
    const previousValue = select.value;
    select.replaceChildren();
    entries.forEach(entry => {
      const option = document.createElement('option');
      option.value = valueFor(entry);
      option.textContent = labelFor(entry);
      select.append(option);
    });
    if (!entries.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = emptyText;
      select.append(option);
      select.disabled = true;
      return;
    }
    select.disabled = false;
    if (entries.some(entry => valueFor(entry) === previousValue)) select.value = previousValue;
  }

  function updatePreview() {
    const item = getLocalRecords('items').find(record => record.id === itemSelect.value);
    const receivingNewItem = itemSelect.value === '__new_item__';
    const received = Number(quantityInput.value) || 0;
    const before = item ? Number(item.quantity) || 0 : 0;
    const unit = item?.unit || (receivingNewItem ? newItemUnit.value.trim() : '') || '';
    const itemName = item
      ? `${item.id} — ${item.name}`
      : receivingNewItem
        ? `New item — ${newItemName.value.trim() || 'item details required'}`
        : 'Choose an inventory item';
    const receiptReference = window.IMS.nextRecordId(
      'receipts', `RCV-${new Date().getFullYear()}-`, 0
    );
    form.querySelector('#receiveReference').value = receiptReference;
    const readyValues = [...(readyCard?.querySelectorAll('.flex.justify-between span:last-child') || [])];
    if (readyValues[0]) readyValues[0].textContent = receiptReference;
    document.getElementById('receiptReference').textContent = receiptReference;
    if (readyValues[1]) readyValues[1].textContent = supplierSelect.selectedOptions[0]?.textContent || '—';
    if (readyValues[2]) readyValues[2].textContent = window.IMS.currentUser.name;
    if (readyValues[3]) readyValues[3].textContent = form.dataset.attachmentName || 'No attachment selected';
    if (!previewCard) return;
    const name = previewCard.querySelector('p.text-sm');
    const total = previewCard.querySelector('.text-4xl');
    const rows = [...previewCard.querySelectorAll('.flex.justify-between')];
    if (name) name.textContent = itemName;
    if (total) total.textContent = String(before + received);
    [before, `+${received}`, before + received].forEach((value, index) => {
      const output = rows[index]?.querySelector('span:last-child');
      if (output) output.textContent = `${value} ${unit}`.trim();
    });
    const unitLabel = previewCard.querySelector('.text-center p.text-sm');
    if (unitLabel) unitLabel.textContent = unit
      ? `${unit} after saving this receipt`
      : 'after saving this receipt';
    const previewNote = previewCard.querySelector('p.text-xs');
    if (previewNote) {
      previewNote.textContent = item
        ? `Preview only — Inventory currently shows ${before} ${unit}.`
        : receivingNewItem
          ? 'The new item and this delivery are saved together. Inventory updates only after the receipt succeeds.'
          : 'Select an item or choose “Receive a new item” to preview this delivery.';
    }
  }

  function updateNewItemFields() {
    const enabled = itemSelect.value === '__new_item__';
    if (newItemFields) newItemFields.hidden = !enabled;
    newItemControls.forEach(control => { control.disabled = !enabled; });
    updatePreview();
  }

  function refreshOptions() {
    const previousSupplier = supplierSelect.value;
    supplierSelect.replaceChildren();
    const supplierPlaceholder = document.createElement('option');
    supplierPlaceholder.value = '';
    supplierPlaceholder.textContent = 'Choose a supplier';
    supplierSelect.append(supplierPlaceholder);
    getLocalRecords('suppliers').forEach(entry => {
      const option = document.createElement('option');
      option.value = entry.id;
      option.textContent = entry.name;
      supplierSelect.append(option);
    });
    const addSupplierOption = document.createElement('option');
    addSupplierOption.value = '__add_supplier__';
    addSupplierOption.textContent = 'Add Supplier';
    supplierSelect.append(addSupplierOption);
    supplierSelect.disabled = false;
    if ([...supplierSelect.options].some(option => option.value === previousSupplier)) {
      supplierSelect.value = previousSupplier;
    }
    const previousItem = itemSelect.value;
    itemSelect.replaceChildren();
    const itemPlaceholder = document.createElement('option');
    itemPlaceholder.value = '';
    itemPlaceholder.textContent = 'Choose an inventory item or receive a new item';
    itemSelect.append(itemPlaceholder);
    const newItemOption = document.createElement('option');
    newItemOption.value = '__new_item__';
    newItemOption.textContent = 'Receive a new item';
    itemSelect.append(newItemOption);
    getLocalRecords('items').forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `${item.id} — ${item.name}`;
      itemSelect.append(option);
    });
    if ([...itemSelect.options].some(option => option.value === previousItem)) {
      itemSelect.value = previousItem;
    }
    newItemCategoryList.replaceChildren();
    getLocalRecords('categories').forEach(category => {
      const option = document.createElement('option');
      option.value = category.name;
      newItemCategoryList.append(option);
    });
    const currentDate = new Date();
    currentDate.setMinutes(currentDate.getMinutes() - currentDate.getTimezoneOffset());
    form.querySelector('#receivedDate').value = currentDate.toISOString().slice(0, 10);
    form.querySelector('#receivedBy').value = `${window.IMS.currentUser.name} — ${window.IMS.currentUser.title}`;
    if (uploadLabel) uploadLabel.textContent = form.dataset.attachmentName
      ? `Selected: ${form.dataset.attachmentName}`
      : 'Drop delivery receipt here or browse files';
    updatePreview();
  }

  itemSelect.addEventListener('change', updateNewItemFields);
  supplierSelect.addEventListener('change', () => {
    if (supplierSelect.value === '__add_supplier__') {
      supplierSelect.value = '';
      addSupplierControl.click();
    }
    updatePreview();
  });
  quantityInput.addEventListener('input', updatePreview);
  [newItemName, newItemUnit].forEach(input => input.addEventListener('input', updatePreview));
  window.addEventListener('ims:records-updated', refreshOptions);
  refreshOptions();
  updateNewItemFields();

  function setAttachment(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      receiptUpload.value = '';
      delete form.dataset.attachmentName;
      return showToast('Choose a PDF, JPG, or PNG file under 10 MB.');
    }
    form.dataset.attachmentName = file.name;
    if (uploadLabel) uploadLabel.textContent = `Selected: ${file.name}`;
    showToast(`${file.name} selected.`);
  }
  receiptUpload?.addEventListener('change', () => setAttachment(receiptUpload.files[0]));
  uploadZone?.addEventListener('click', event => {
    if (event.target !== receiptUpload && !event.target.closest('button')) receiptUpload.click();
  });
  uploadZone?.addEventListener('dragover', event => {
    event.preventDefault();
    uploadZone.classList.add('ring-2', 'ring-cbsua-primary');
  });
  uploadZone?.addEventListener('dragleave', () => uploadZone.classList.remove('ring-2', 'ring-cbsua-primary'));
  uploadZone?.addEventListener('drop', event => {
    event.preventDefault();
    uploadZone.classList.remove('ring-2', 'ring-cbsua-primary');
    setAttachment(event.dataTransfer.files[0]);
  });
});
