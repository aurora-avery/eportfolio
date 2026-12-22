/* Puts the shared header (js/header.js) and footer (js/footer.js) on the page.
   They are drawn in their own shadow root, so the styles of a page or a game
   can't change them and they can't change the page. */
(function () {
  var ROOT = new URL('../', document.currentScript.src).href;

  var BASE = '*{box-sizing:border-box;}:host{display:block;font:500 16px/1.6 Quicksand,sans-serif;text-align:left;}' +
    'a,button{font:inherit;}:focus-visible{outline:2px solid #9dc15b;outline-offset:3px;}@media print{:host{display:none;}}';

  var HEADER_CSS = `
:host{position:sticky;top:0;z-index:9000;}
.bar{align-items:center;background:var(--chrome);box-shadow:0 0 18px rgba(0,0,0,.18);display:flex;min-height:93px;padding:12px 28px;}
.brand{display:block;line-height:0;margin-right:auto;}
.brand img{height:54px;width:206px;}
ul{display:flex;gap:40px;list-style:none;margin:0;padding:0;}
li{position:relative;}
nav a,nav button{background:none;border:0;color:#fff;cursor:pointer;display:block;letter-spacing:1px;padding:8px 0;position:relative;text-decoration:none;white-space:nowrap;}
/* three dots meet above the section you point at, and stay above the current one */
li::after,li>a::before,li>a::after,li>button::before,li>button::after{background:#fff;border-radius:50%;content:"";height:7px;opacity:0;position:absolute;top:-4px;transition:left .9s ease,right .9s ease,opacity .9s ease;width:7px;}
li::after{left:calc(50% - 3.5px);}
li>:is(a,button)::before{left:-10px;}
li>:is(a,button)::after{right:-10px;}
li:hover::after,li:has(>.here)::after,li:hover>:is(a,button)::before,li:hover>:is(a,button)::after,li>.here::before,li>.here::after{opacity:1;}
li:hover>:is(a,button)::before,li>.here::before{left:calc(50% - 17px);}
li:hover>:is(a,button)::after,li>.here::after{right:calc(50% - 17px);}
li>a:hover,li:hover>button,.here{color:#9dc15b;}
.drop div{background:var(--block);border-radius:0 0 8px 8px;box-shadow:0 14px 30px rgba(0,0,0,.35);left:-18px;min-width:230px;opacity:0;padding:8px 0;position:absolute;top:100%;transform:translateY(-8px);transition:opacity .18s ease-out,transform .18s ease-out,visibility .18s;visibility:hidden;}
.drop.open div{opacity:1;transform:none;visibility:visible;}
.drop div a{color:var(--text);letter-spacing:0;padding:7px 18px;}
.drop div a.here{color:var(--green);font-weight:700;}
.drop div a:hover{background:#9dc15b;color:#0c2022;}
.round,.burger{align-items:center;background:none;border:1px solid rgba(255,255,255,.35);border-radius:50%;color:#fff;cursor:pointer;display:inline-flex;flex:none;height:44px;justify-content:center;margin-left:28px;padding:0;width:44px;}
.round:hover,.burger:hover{border-color:#9dc15b;color:#9dc15b;}
.round svg{height:22px;width:22px;}
:host([motion=on]) .paused,:host([motion=off]) .moving{display:none;}
.theme-btn{margin-left:10px;}
.moving line{animation:trail 2.4s ease-in-out infinite;}
.moving line:nth-of-type(2){animation-delay:.15s;}
.moving line:nth-of-type(3){animation-delay:.3s;}
@keyframes trail{0%,55%,100%{stroke-dashoffset:0;}28%{stroke-dashoffset:9;}}
:host([mode=dark]) .moon,:host([mode=light]) .sun{display:none;}
.burger{border-radius:6px;display:none;margin-left:12px;}
@media (hover:hover) and (min-width:992px){.drop:hover div{opacity:1;transform:none;visibility:visible;}}
@media (min-width:992px) and (max-width:1199px){ul{gap:26px;}}
@media (max-width:991px){
  .bar{flex-wrap:wrap;padding:12px 16px;}
  .burger{display:inline-flex;}
  .motion-btn{margin-left:auto;}
  nav{display:none;flex:1 0 100%;max-height:calc(100vh - 93px);order:9;overflow:auto;padding:10px 0 6px;}
  nav.open{display:block;}
  ul{display:block;}
  nav a,nav button{padding:10px 0;text-align:left;width:100%;}
  li::after,li>a::before,li>a::after,li>button::after{display:none;}
  .drop div{background:rgba(255,255,255,.06);box-shadow:none;display:none;position:static;transform:none;}
  .drop.open div{display:block;}
  .drop div a{color:#e6f0ed;}
  .drop div a.here{color:#9dc15b;}
  .drop>button::before{background:none;content:"+";float:right;font-size:20px;height:auto;line-height:1.2;opacity:1;position:static;transition:none;width:auto;}
  .drop.open>button::before{content:"\\2212";}
}
@media (max-width:480px){.brand img{height:42px;width:160px;}.bar{padding:12px;}.theme-btn,.burger{margin-left:8px;}}
@media (max-width:350px){.brand img{height:32px;width:122px;}}
@media (prefers-reduced-motion:reduce){:host([motion=off]) *,:host([motion=off]) *::before,:host([motion=off]) *::after{transition:none !important;}}`;

  var FOOTER_CSS = `
footer{background:var(--footer) url(${ROOT}images/world-map.png) no-repeat center 40%;color:#a9bdb9;}
.cols{display:grid;gap:48px 33%;grid-template-columns:minmax(0,1fr) minmax(0,1fr);margin:0 auto;max-width:1140px;padding:84px 16px 72px;}
h2{color:#fff;font:700 22px/1.2 Quicksand,sans-serif;margin:0 0 26px;}
p{line-height:1.85;margin:0;}
a{color:inherit;overflow-wrap:anywhere;text-decoration:none;}
a:hover{color:#fff;}
a.green{color:#9dc15b;text-decoration:underline;}
ul{list-style:none;margin:0;padding:0;}
li+li{border-top:1px solid rgba(255,255,255,.12);}
li{padding:10px 0;}
li:first-child{padding-top:0;}
.copy{border-top:1px solid rgba(255,255,255,.12);color:#b3cbc6;margin:0 auto;max-width:1140px;padding:28px 16px;}
@media (max-width:991px){.cols{column-gap:48px;}}
@media (max-width:700px){.cols{grid-template-columns:minmax(0,1fr);padding:52px 20px 44px;}.copy{padding:24px 20px;}}`;

  var SUN = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
  var MOON = '<svg class="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8z"/></svg>';

  // a ball with speed lines while animations are on, a pause sign while they are off
  var MOVING = '<svg class="moving" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="9" aria-hidden="true"><circle cx="16.5" cy="12" r="5" fill="currentColor" stroke="none"/><line x1="9.5" y1="6.5" x2="4" y2="6.5"/><line x1="8" y1="12" x2="1.5" y2="12"/><line x1="9.5" y1="17.5" x2="4" y2="17.5"/></svg>';
  var PAUSED = '<svg class="paused" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/></svg>';

  // links are written from the main folder; make them work from any folder
  function fixLinks(root) {
    root.querySelectorAll('[href],[src]').forEach(function (el) {
      var k = el.hasAttribute('href') ? 'href' : 'src', v = el.getAttribute(k);
      if (!/^([a-z]+:|#|\/)/i.test(v)) el.setAttribute(k, ROOT + v);
    });
  }
  function clean(url) { return url.split(/[?#]/)[0].replace(/index\.html$/, ''); }

  customElements.define('site-header', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      var host = this, s = this.attachShadow({ mode: 'open' });
      s.innerHTML = '<style>' + BASE + HEADER_CSS + '</style><header class="bar">' + window.SITE_HEADER +
        '<button class="round motion-btn" type="button">' + MOVING + PAUSED + '</button>' +
        '<button class="round theme-btn" type="button">' + SUN + MOON + '</button>' +
        '<button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Menu"><svg width="22" height="16" viewBox="0 0 22 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M1 2h20M1 8h20M1 14h20"/></svg></button></header>';
      fixLinks(s);

      // highlight the current page
      s.querySelectorAll('nav a').forEach(function (a) {
        if (clean(a.href) !== clean(location.href)) return;
        a.classList.add('here');
        a.setAttribute('aria-current', 'page');
        var d = a.closest('.drop');
        if (d) d.querySelector('button').classList.add('here');
      });

      // drop downs and phone menu
      var drops = s.querySelectorAll('.drop'), nav = s.querySelector('nav'), burger = s.querySelector('.burger');
      function close(except) {
        drops.forEach(function (d) {
          if (d === except) return;
          d.classList.remove('open');
          d.firstElementChild.setAttribute('aria-expanded', 'false');
        });
      }
      close();
      drops.forEach(function (d) {
        d.firstElementChild.addEventListener('click', function () {
          close(d);
          this.setAttribute('aria-expanded', d.classList.toggle('open'));
        });
      });
      burger.addEventListener('click', function () { burger.setAttribute('aria-expanded', nav.classList.toggle('open')); });
      document.addEventListener('click', function (e) { if (e.target !== host) close(); });
      s.addEventListener('keydown', function (e) {
        e.stopPropagation(); // typing in the menu shouldn't play the games
        if (e.key === 'Escape') close();
      });

      // sun / moon
      var b = s.querySelector('.theme-btn');
      function show() {
        var mode = document.documentElement.getAttribute('data-theme'), next = mode === 'light' ? 'dark' : 'light';
        host.setAttribute('mode', mode);
        b.title = 'Switch to ' + next + ' mode';
        b.setAttribute('aria-label', b.title);
      }
      show();
      document.addEventListener('themechange', show);
      b.addEventListener('click', function (e) {
        window.toggleTheme();
        if (e.detail) b.blur(); // keep the space bar free for the games
      });

      // animations on / off
      var m = s.querySelector('.motion-btn');
      function showMotion() {
        var on = document.documentElement.classList.contains('motion');
        host.setAttribute('motion', on ? 'on' : 'off');
        m.title = on ? 'Turn animations off' : 'Turn animations on';
        m.setAttribute('aria-label', m.title);
      }
      showMotion();
      document.addEventListener('motionchange', showMotion);
      m.addEventListener('click', function (e) {
        window.toggleMotion();
        if (e.detail) m.blur();
      });
    }
  });

  customElements.define('site-footer', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      var s = this.attachShadow({ mode: 'open' });
      s.innerHTML = '<style>' + BASE + FOOTER_CSS + '</style><footer>' + window.SITE_FOOTER + '</footer>';
      fixLinks(s);
    }
  });

  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Quicksand:wght@400;500;700&display=swap';
  document.head.appendChild(font);
})();
