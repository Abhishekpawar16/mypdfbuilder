(() => {
  const key = 'mypdfbuilder_theme_v1';
  let dark = false;
  try {
    const saved = localStorage.getItem(key);
    dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {}
  const apply = () => {
    document.documentElement.classList.toggle('dark', dark);
    const button = document.querySelector('[data-theme-toggle]');
    if (button) {
      button.textContent = dark ? '☀' : '☾';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  };
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
      dark = !dark;
      try { localStorage.setItem(key, dark ? 'dark' : 'light'); } catch {}
      apply();
    });
  });
})();
