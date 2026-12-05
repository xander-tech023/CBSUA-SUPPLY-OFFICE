window.IMS.pageFeatures.push(() => {
  const button = document.querySelector('[data-share-asset-scanner]');
  const { showToast } = window.IMS;
  if (!button) return;

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const response = await fetch(`/api/scanner-link?appUrl=${encodeURIComponent(location.origin)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Scanner API returned ${response.status}.`);

      if (navigator.share) {
        try {
          await navigator.share({ title: 'CBSUA asset scanner', url: result.url });
          showToast('Scanner link shared.');
        } catch (error) {
          if (error.name !== 'AbortError') throw error;
          showToast('Sharing canceled.');
        }
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.url);
        showToast('Scanner link copied to the clipboard.');
      } else {
        showToast('This browser cannot share or copy the scanner link.');
      }
    } catch (error) {
      showToast(`Could not create or share the scanner link: ${error.message}`);
      console.error('Scanner link request failed.', error);
    } finally {
      button.disabled = false;
    }
  });
});
