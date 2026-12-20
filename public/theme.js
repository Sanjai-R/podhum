/*
 * Runs before the page paints: applies the theme saved by src/shared/theme.ts, so extension pages
 * never flash the wrong colours. A plain script, because extension pages cannot run inline ones.
 */
(function () {
  function savedTheme() {
    try {
      return localStorage.getItem('podhum-theme');
    } catch {
      return null;
    }
  }
  var saved = savedTheme();
  var light =
    saved === 'light' ||
    (saved !== 'dark' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
})();
