/* Dark/light switch for every page. Loaded in <head> so the saved choice
   is applied before anything is drawn. */
(function () {
  var root = document.documentElement, KEY = 'theme';

  function saved() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  function apply(mode) {
    if (root.getAttribute('data-theme') === mode) return;
    root.setAttribute('data-theme', mode);
    var b = document.querySelector('.theme-btn');
    if (b) label(b);
    // charts listen for this so they can redraw in the new colors
    document.dispatchEvent(new CustomEvent('themechange', { detail: mode }));
  }
  function label(b) {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    b.setAttribute('aria-label', 'Switch to ' + next + ' mode');
    b.title = 'Switch to ' + next + ' mode';
  }

  apply(saved());

  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-btn';
    b.innerHTML =
      '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>' +
      '<svg class="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8z"/></svg>';
    label(b);
    b.addEventListener('click', function (e) {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(KEY, next); } catch (err) {}
      apply(next);
      b.classList.add('turned');
      if (e.detail) b.blur(); // a mouse click shouldn't leave the space bar tied to this button in the games
    });
    var bar = document.querySelector('.top-navbar .container-fluid, .mini-bar, .r-nav');
    if (!bar) b.classList.add('float');
    (bar || document.body).appendChild(b);
  });

  // keep other open tabs, and pages reached with the Back button, in step
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(saved()); });
  window.addEventListener('pageshow', function () { apply(saved()); });
})();
