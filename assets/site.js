/* Gerald Roi portfolio: shared behaviour for every page.
   Theme toggle, hero entrance, scroll reveal, progress bar, header state,
   active nav link, cursor glow on cards, count-up stats and back-to-top.
   Each feature skips itself when its elements are missing from a page. */
(function () {
  var root = document.documentElement;
  var motion = root.classList.contains('js-motion');

  // Theme toggle (#theme on creative pages, #navTheme on the main page)
  var meta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (meta) meta.setAttribute('content', t === 'light' ? '#F6F3EE' : '#0A0A0A');
    document.querySelectorAll('#theme, #navTheme').forEach(function (b) { b.setAttribute('aria-pressed', t === 'light'); });
  }
  document.querySelectorAll('#theme, #navTheme').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); });
  });
  applyTheme(root.getAttribute('data-theme') || 'dark');

  // Hero entrance (timer backup in case animation frames are paused)
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-loaded'); }); });
  setTimeout(function () { root.classList.add('is-loaded'); }, 120);

  // Scroll reveal, staggered within each parent. Selectors cover every page.
  var groups = [
    // main page
    '.section-header', '.about-layout > *', '.about-pillars > .pillar-card', '.cert-card', '.cred-grid > *',
    '.works-grid > *', '.awards', '.quotes > *', '.quotes-note', '.tools-grid > *', '.contact-card', '.belt-list > li', '.dmadv > li',
    // creative pages
    '.sec-head', 'main h3', 'main .grid > figure', '.link-cards > li', '.more', '.contact'
  ];
  var targets = [];
  groups.forEach(function (sel) {
    var count = new Map();
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.closest('.hero') || el.closest('.modal-backdrop') || el.hasAttribute('data-reveal')) return;
      var p = el.parentElement, i = count.get(p) || 0;
      count.set(p, i + 1);
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--d', Math.min(i, 6) * 0.08 + 's');
      targets.push(el);
    });
  });
  function show(el) {
    el.classList.add('is-visible');
    var d = parseFloat(el.style.getPropertyValue('--d')) || 0;
    setTimeout(function () { el.classList.add('reveal-done'); }, 1400 + d * 1000);
  }
  if (motion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  // Progress bar, header shadow, back-to-top; also reveal anything a jump skipped past
  var bar = document.querySelector('.scroll-progress');
  var header = document.querySelector('header');
  var toTop = document.getElementById('toTop');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--progress', h > 0 ? (y / h).toFixed(4) : 0);
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (toTop) toTop.classList.toggle('is-shown', y > window.innerHeight * 0.9);
    if (motion) targets = targets.filter(function (el) {
      if (el.classList.contains('is-visible')) return false;
      if (el.getBoundingClientRect().top < window.innerHeight) { show(el); return false; }
      return true;
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: motion ? 'smooth' : 'auto' }); });

  // Highlight the nav link for the section in view (same-page anchors only)
  var links = {};
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if (Object.keys(links).length && 'IntersectionObserver' in window) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle('is-active', k === e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('section[id]').forEach(function (s) { navIo.observe(s); });
  }

  // Cursor-following glow on cards (pointer devices only)
  if (window.matchMedia && matchMedia('(hover: hover)').matches) {
    var glowSel = '.work-item, .profile-card, .tool-column-card, .quote-card, .cred-item, .cert-card, .awards, .contact-card, .pillar-card';
    document.addEventListener('pointermove', function (ev) {
      var card = ev.target.closest && ev.target.closest(glowSel);
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    }, { passive: true });
  }

  // Phones: fold long card details behind a "Read more" button.
  // Built by script, so without JS (or on wider screens) everything stays visible.
  var moreRules = [
    { scope: '.works-grid > .work-item', hide: '.case-steps > div:not(.result), .work-desc, .tags-row, .case-shots:not(.case-shots--single) > .case-shot + .case-shot', label: 'Read more' },
    { scope: '.cert-card', hide: '.cert-text > .about-p, .dmadv, .belt-list div span', label: 'Details and how I apply DFSS' }
  ];
  var moreId = 0;
  moreRules.forEach(function (rule) {
    document.querySelectorAll(rule.scope).forEach(function (card) {
      var parts = card.querySelectorAll(rule.hide);
      if (!parts.length) return;
      var ids = [];
      parts.forEach(function (el) { el.classList.add('more-part'); if (!el.id) el.id = 'more-' + (++moreId); ids.push(el.id); });
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'more-toggle';
      btn.setAttribute('aria-controls', ids.join(' '));
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span>' + rule.label + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
      btn.addEventListener('click', function () {
        var open = card.classList.toggle('more-open');
        btn.setAttribute('aria-expanded', open);
        btn.firstChild.textContent = open ? 'Show less' : rule.label;
        if (!open) { var r = card.getBoundingClientRect(); if (r.top < 0) window.scrollBy({ top: r.top - 90, behavior: motion ? 'smooth' : 'auto' }); }
      });
      var footer = card.querySelector('.work-footer-links');
      if (footer) footer.parentNode.insertBefore(btn, footer); else card.appendChild(btn);
      card.classList.add('has-more');
    });
  });

  // Count up plain numbers: "97%", "3×", "13K+", "266K+", "20+"
  if (motion) {
    var numIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        numIo.unobserve(e.target);
        var el = e.target, m = el.textContent.trim().match(/^(\d+)(.*)$/);
        var end = +m[1], suffix = m[2], start = null;
        (function step(t) {
          if (start === null) start = t;
          var p = Math.min((t - start) / 1400, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('.proof-item strong, .awards-big, .proof strong').forEach(function (el) {
      if (/^\s*\d+\s*(%|×|K\+|\+)\s*$/.test(el.textContent)) numIo.observe(el);
    });
  }
})();
