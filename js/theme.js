/* Dark/light mode for every page. Loaded in <head> so the saved choice is
   applied before anything is drawn. The button itself is in js/layout.js. */
(function () {
  var root = document.documentElement, KEY = 'theme';

  function saved() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  function apply(mode) {
    if (root.getAttribute('data-theme') === mode) return;
    root.setAttribute('data-theme', mode);
    // the header button and the charts listen for this
    document.dispatchEvent(new CustomEvent('themechange', { detail: mode }));
  }

  apply(saved());

  window.toggleTheme = function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, next); } catch (e) {}
    // soft fade between the two modes where the browser supports it
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(function () { apply(next); });
    else apply(next);
  };

  // keep other open tabs, and pages reached with the Back button, in step
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(saved()); });
  window.addEventListener('pageshow', function () { apply(saved()); });
})();
