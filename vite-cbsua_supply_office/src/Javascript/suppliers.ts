window.IMS = window.IMS || {};
window.IMS.pageFeatures = window.IMS.pageFeatures || [];

window.IMS.pageFeatures.push(() => {
  const search = document.querySelector<HTMLInputElement>('#supplierSearch');
  const list = document.querySelector<HTMLElement>('#supplierCardList');
  const recordCount = document.querySelector<HTMLElement>('#supplierRecordCount');
  const emptyState = document.querySelector<HTMLElement>('#supplierSearchEmpty');
  if (!search || !list || !recordCount || !emptyState) return;

  function filterSuppliers() {
    const query = search.value.trim().toLocaleLowerCase();
    const cards = [...list.children].filter((card): card is HTMLElement => card instanceof HTMLElement);
    let visibleCount = 0;
    cards.forEach(card => {
      const matches = !query || card.innerText.toLocaleLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visibleCount++;
    });

    recordCount.textContent = query
      ? `${visibleCount} of ${cards.length} ${cards.length === 1 ? 'supplier' : 'suppliers'}`
      : `${cards.length} supplier records`;
    emptyState.hidden = visibleCount > 0;
    emptyState.textContent = cards.length === 0
      ? 'No supplier records have been added yet.'
      : `No suppliers match "${search.value.trim()}".`;
  }

  search.addEventListener('input', filterSuppliers);
  window.addEventListener('ims:records-updated', filterSuppliers);
  filterSuppliers();
});
