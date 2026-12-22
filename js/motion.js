/* Page animations: the styles are in css/motion.css.
   Blocks fade in as you scroll to them (once), and the home page counts go up.
   Visitors whose device asks for reduced motion see everything right away. */
(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // what fades in; css/motion.css hides the same list until it is seen
  var REVEAL = '.block,.blog-card,.message-box,.post-media,.stat-wrap,.section-title,.testimonial,.resume-paper,.contact-card,.page-intro,.course>h2,.dish,.wrap>.card,.cols>.card';
  document.documentElement.classList.add('motion');

  function countUp(el) {
    var end = parseInt(el.dataset.end, 10), start = performance.now(), ms = 900;
    (function step(now) {
      var t = Math.min(1, Math.max(0, (now - start) / ms));
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.stat_count').forEach(function (el) { el.dataset.end = el.textContent; el.textContent = '0'; });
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
      if (innerHeight + scrollY < document.documentElement.scrollHeight - 80) return;
      document.querySelectorAll(REVEAL).forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('seen'); });
    }, { passive: true });
  });
})();
