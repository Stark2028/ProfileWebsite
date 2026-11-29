/* Portfolio navigation, intro, reveal effects, theme, and project interactions. */

(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);

  /* ---------- DOM refs ---------- */
  const loader = $('#loader');
  const loaderSkip = $('#loaderSkip');
  const scrollProgress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  const themeToggle = $('#themeToggle');
  const header = $('#siteHeader');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ==========================================
     LOADING SCREEN
     ========================================== */
  function initLoader() {
    if (reducedMotion.matches || location.hash) {
      initPage();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(dismiss, 1000);

    function dismiss() {
      const returnFocus = document.activeElement === loaderSkip;
      clearTimeout(timer);
      controller.abort();
      loader.classList.add('is-dismissed');
      loader.inert = true;
      document.body.style.overflow = '';
      if (returnFocus) $('.skip-link').focus({ preventScroll: true });
      initPage();
    }

    loader.hidden = false;
    document.body.style.overflow = 'hidden';
    on(loaderSkip, 'click', dismiss, { signal });
    on(document, 'keydown', (event) => {
      if (event.key === 'Tab' || event.key === 'Escape') dismiss();
    }, { signal });
    initLoaderCanvas(signal);
  }

  function initPage() {
    if (!reducedMotion.matches) initRevealObserver();
  }

  /* ==========================================
     REVEAL ON SCROLL
     ========================================== */
  function initRevealObserver() {
    const els = $$('.reveal-el');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const delay = entry.target.dataset.delay || 0;
        setTimeout(() => entry.target.classList.add('visible'), parseInt(delay));
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    els.forEach((el, i) => {
      el.dataset.delay = (i % 5) * 80;
      observer.observe(el);
    });
    document.documentElement.classList.add('reveal-ready');
  }

  /* ==========================================
     SCROLL PROGRESS & BACK TO TOP
     ========================================== */
  function onScroll() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    scrollProgress.style.width = progress + '%';

    if (scrollTop > 500) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }

    // Header shadow on scroll
    if (scrollTop > 10) {
      header.style.boxShadow = '0 1px 12px rgba(0,0,0,.06)';
    } else {
      header.style.boxShadow = 'none';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  on(backToTop, 'click', () => window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' }));

  /* ==========================================
     MAGNETIC BUTTONS
     ========================================== */
  function initMagnetic() {
    if (window.matchMedia('(hover: none)').matches) return;
    $$('.magnetic').forEach(el => {
      on(el, 'mousemove', (e) => {
        if (reducedMotion.matches) return;
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        el.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
      });
      on(el, 'mouseleave', () => {
        el.style.transform = '';
        el.style.transition = 'transform .4s cubic-bezier(.2,.7,.25,1)';
        setTimeout(() => { el.style.transition = ''; }, 400);
      });
    });
  }
  initMagnetic();

  /* ==========================================
     3D TILT CARDS
     ========================================== */
  function initTiltCards() {
    if (window.matchMedia('(hover: none)').matches) return;
    $$('.tilt-card').forEach(card => {
      on(card, 'mousemove', (e) => {
        if (reducedMotion.matches) return;
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const tiltX = (y - 0.5) * -2;
        const tiltY = (x - 0.5) * 2;
        card.style.transform = `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-2px)`;
      });
      on(card, 'mouseleave', () => {
        card.style.transform = '';
        card.style.transition = 'transform .5s cubic-bezier(.2,.7,.25,1)';
        setTimeout(() => { card.style.transition = ''; }, 500);
      });
    });
  }
  initTiltCards();

  /* ==========================================
     THEME TOGGLE
     ========================================== */
  function initTheme() {
    let saved = 'light';
    try {
      if (localStorage.getItem('portfolio-theme') === 'dark') saved = 'dark';
    } catch { /* The switch still works if storage is unavailable. */ }
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeMeta(saved);

    on(themeToggle, 'click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('portfolio-theme', next); } catch { /* Session-only theme. */ }
      updateThemeMeta(next);
    });
  }

  function updateThemeMeta(theme) {
    themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    const meta = $('#theme-color-meta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f0f1a' : '#faf9f7');
  }

  initTheme();

  /* ==========================================
     LOADER CANVAS (animated grid)
     ========================================== */
  function initLoaderCanvas(signal) {
    const canvas = $('#loaderCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w, h, cols, rows;
    const cellSize = 28;
    let cells = [];
    let time = 0;

    function resize() {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
      cols = Math.ceil(w / cellSize);
      rows = Math.ceil(h / cellSize);
      cells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          cells.push({
            col: c,
            row: r,
            active: false,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }
    resize();
    window.addEventListener('resize', resize, { signal });

    function draw() {
      if (signal.aborted) return;
      time += 0.02;
      ctx.clearRect(0, 0, w, h);

      cells.forEach((cell) => {
        const distFromCenter = Math.hypot(
          cell.col - cols / 2,
          cell.row - rows / 2
        );
        const wave = Math.sin(time - distFromCenter * 0.3 + cell.phase);
        cell.active = wave > 0.3;

        const x = cell.col * cellSize + cellSize / 2;
        const y = cell.row * cellSize + cellSize / 2;

        ctx.beginPath();
        ctx.arc(x, y, cell.active ? 1.5 : 0.4, 0, Math.PI * 2);
        ctx.fillStyle = cell.active
          ? `rgba(167,139,250,${0.35 + wave * 0.45})`
          : 'rgba(124,58,237,0.05)';
        ctx.fill();
      });

      requestAnimationFrame(draw);
    }
    draw();
  }

  /* ==========================================
     ACTIVE NAV LINK
     ========================================== */
  function initActiveNav() {
    const links = $$('.site-header a[href^="#"]:not(.wordmark)');
    const sections = links.map(a => $(a.hash));
    const contact = $('#contact');

    function update() {
      const scrollY = window.scrollY + header.offsetHeight + 100;
      let current = null;

      sections.forEach(sec => {
        if (sec && sec.offsetTop <= scrollY) current = sec;
      });

      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50;
      if (atBottom && contact) {
        const linkedSection = sections.find(section => '#' + section.id === location.hash);
        current = linkedSection && linkedSection.getBoundingClientRect().bottom > header.offsetHeight
          ? linkedSection
          : contact;
      }

      links.forEach((link, i) => {
        if (sections[i] === current) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('hashchange', update);
    update();
  }
  initActiveNav();

  initLoader();

})();
