let savedTheme = 'system';
try {
  savedTheme = JSON.parse(localStorage.getItem('cbsuaSupplyPreferences') || '{}').theme || 'system';
} catch {
  savedTheme = 'system';
}

const systemPrefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
document.documentElement.classList.toggle(
  'dark',
  savedTheme === 'dark' || (savedTheme !== 'light' && systemPrefersDark)
);
