// Applies the saved theme before first paint. External because the CSP blocks inline scripts.
try {
  var savedTheme = localStorage.getItem('mypdfbuilder_theme_v1');
  if (savedTheme === 'dark' || (!savedTheme && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
} catch {}
