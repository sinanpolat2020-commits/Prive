(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  // Header: transparent over dark hero, solid after scrolling
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('solid', window.scrollY > 40 || body.classList.contains('menu-open'));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.classList.toggle('menu-open', open);
      btn.textContent = open ? '\u2715' : label;
      onScroll();
    });
    nav.addEventListener('click', function (ev) {
      if (ev.target.tagName === 'A' && nav.classList.contains('open')) {
        nav.classList.remove('open'); body.classList.remove('menu-open');
        btn.setAttribute('aria-expanded', 'false'); btn.textContent = label;
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && nav.classList.contains('open')) btn.click();
    });
  }

  // Language menu
  var dd = document.querySelector('.lang-dd');
  if (dd) {
    var lb = dd.querySelector('.lang-btn');
    function setDD(open) { dd.classList.toggle('open', open); lb.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    lb.addEventListener('click', function (ev) { ev.stopPropagation(); setDD(!dd.classList.contains('open')); });
    document.addEventListener('click', function (ev) { if (!dd.contains(ev.target)) setDD(false); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && dd.classList.contains('open')) { setDD(false); lb.focus(); } });
    dd.addEventListener('focusout', function (ev) { if (!dd.contains(ev.relatedTarget)) setDD(false); });
  }

  // Language: remember the visitor's choice, and suggest the other language once
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  document.querySelectorAll('[data-setlang]').forEach(function (a) {
    a.addEventListener('click', function () { store('ph-lang', a.getAttribute('data-setlang')); });
  });
  var hint = document.querySelector('.lang-hint');
  if (hint && !store('ph-lang') && !store('ph-lang-hint')) {
    var langs = (navigator.languages || [navigator.language || '']).map(function (l) { return String(l).toLowerCase(); });
    var prefersFr = langs.length && langs[0].indexOf('fr') === 0;
    var show = hint.getAttribute('data-for') === 'fr' ? prefersFr : !prefersFr;
    if (show) {
      setTimeout(function () { hint.hidden = false; }, 1200);
      hint.querySelector('button').addEventListener('click', function () { hint.hidden = true; store('ph-lang-hint', '1'); });
    }
  }

  // Photo zoom (tap or click to view full screen)
  var zoom = document.querySelector('.zoom');
  if (zoom) {
    var zimg = zoom.querySelector('img'), lastFocus = null;
    function openZoom(el) {
      lastFocus = el; zimg.src = el.getAttribute('data-zoom'); zimg.alt = el.alt || '';
      zoom.hidden = false; body.classList.add('menu-open-lock'); document.documentElement.style.overflow = 'hidden';
      zoom.querySelector('.zoom-close').focus();
    }
    function closeZoom() {
      zoom.hidden = true; document.documentElement.style.overflow = ''; zimg.removeAttribute('src');
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('img[data-zoom]').forEach(function (el) {
      el.addEventListener('click', function () { openZoom(el); });
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openZoom(el); } });
    });
    zoom.addEventListener('click', closeZoom);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !zoom.hidden) closeZoom(); });
  }

  // Background videos
  function startVideo(v) {
    if (!v || reduce) return;
    var src = (window.innerWidth < 768 && v.dataset.sm) ? v.dataset.sm : v.dataset.lg;
    if (!src) return;
    if (!v.src) v.src = src;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  var hero = document.getElementById('hero-video');
  var toggle = document.querySelector('.video-toggle');
  if (hero && !reduce) {
    startVideo(hero);
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', function () {
        if (hero.paused) {
          hero.play(); toggle.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.5" height="12" fill="currentColor"/><rect x="8.5" y="1" width="3.5" height="12" fill="currentColor"/></svg>';
          toggle.setAttribute('aria-label', toggle.dataset.pause);
        } else {
          hero.pause(); toggle.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1l10 6-10 6z" fill="currentColor"/></svg>';
          toggle.setAttribute('aria-label', toggle.dataset.play);
        }
      });
    }
  }

  // Chart course length for the drawing animation
  document.querySelectorAll('.chart .course').forEach(function (p) {
    try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) {}
  });

  // Reveal on view
  var targets = document.querySelectorAll('.timeline, .chart, .figures');
  var bands = document.querySelectorAll('.band-video');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.25 });
    targets.forEach(function (t) { io.observe(t); });

    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) startVideo(v); else if (!v.paused) v.pause();
      });
    }, { rootMargin: '200px 0px' });
    bands.forEach(function (v) { vo.observe(v); });
    if (hero) {
      var ho = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (reduce) return;
          if (!en.isIntersecting && !hero.paused) { hero.pause(); hero.dataset.auto = '1'; }
          else if (en.isIntersecting && hero.dataset.auto === '1') { hero.dataset.auto = ''; hero.play().catch(function () {}); }
        });
      });
      ho.observe(hero);
    }
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
    bands.forEach(startVideo);
  }
})();
