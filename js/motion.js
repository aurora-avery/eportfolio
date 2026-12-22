/* Page animations and the switch that turns them off.
   The styles are in css/motion.css and only apply while <html> has the class "motion".
   Starts on, unless the visitor's device asks for reduced motion. The choice is remembered. */
(function () {
  var root = document.documentElement, KEY = 'motion';

  // what fades in on scroll; css/motion.css hides the same list until it is seen
  var REVEAL = '.block,.blog-card,.message-box,.post-media,.stat-wrap,.section-title,.testimonial,.resume-paper,.contact-card,.page-intro,.course>h2,.dish,.wrap>.card,.cols>.card';

  function on() { return root.classList.contains('motion'); }
  function wanted() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    return saved ? saved === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function apply(yes) {
    if (!('IntersectionObserver' in window)) yes = false;
    if (yes === on()) return;
    root.classList.toggle('motion', yes);
    if (!yes) document.querySelectorAll('.stat_count[data-end]').forEach(function (el) { el.textContent = el.dataset.end; });
    // the header button and the home page slides listen for this
    document.dispatchEvent(new CustomEvent('motionchange', { detail: yes }));
  }

  apply(wanted());

  window.toggleMotion = function () {
    try { localStorage.setItem(KEY, on() ? 'off' : 'on'); } catch (e) {}
    apply(!on());
  };
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(wanted()); });
  window.addEventListener('pageshow', function () { apply(wanted()); });

  // no fade between pages while animations are off
  function skip(e) { if (e.viewTransition && !on()) e.viewTransition.skipTransition(); }
  window.addEventListener('pageswap', skip);
  window.addEventListener('pagereveal', skip);

  function countUp(el) {
    var end = parseInt(el.dataset.end, 10), start = performance.now(), ms = 900;
    (function step(now) {
      if (!on()) { el.textContent = end; return; }
      var t = Math.min(1, Math.max(0, (now - start) / ms));
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!('IntersectionObserver' in window)) return;
    document.querySelectorAll('.stat_count').forEach(function (el) { el.dataset.end = el.textContent; if (on()) el.textContent = '0'; });
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.style.setProperty('--wait', Math.min(n++, 5) * 70 + 'ms'); // things that arrive together follow one another
        e.target.classList.add('seen');
        e.target.querySelectorAll('.stat_count').forEach(countUp);
      });
    }, { rootMargin: '0px 0px -70px 0px' });
    document.querySelectorAll(REVEAL).forEach(function (el) { io.observe(el); });

    // the very bottom of a page can't scroll past the 70px line
    window.addEventListener('scroll', function () {
      if (innerHeight + scrollY < root.scrollHeight - 80) return;
      document.querySelectorAll(REVEAL).forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('seen'); });
    }, { passive: true });
  });
})();
