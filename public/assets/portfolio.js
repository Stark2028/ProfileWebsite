/* =============================================
   SAMEE PRASAD — PORTFOLIO JS
   All the magic: loader, cursor, particles,
   typewriter, counters, reveal, marquee,
   tilt cards, magnetic buttons, theme toggle
   ============================================= */

(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);

  /* ---------- DOM refs ---------- */
  const loader = $('#loader');
  const loaderSkip = $('#loaderSkip');
  const cursor = $('#cursor');
  const cursorDot = $('.cursor-dot');
  const cursorRing = $('.cursor-ring');
  const scrollProgress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  const themeToggle = $('#themeToggle');
  const heroTypewriter = $('#heroTypewriter');
  const bgCanvas = $('#bgCanvas');
  const header = $('#siteHeader');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let mouseX = 0, mouseY = 0;
  let cursorX = 0, cursorY = 0;
  let ringX = 0, ringY = 0;
  let isHovering = false;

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
    initCounters();
    initMarquee();
  }

  /* ==========================================
     CUSTOM CURSOR
     ========================================== */
  function initCursor() {
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

    const hoverTargets = 'a, button, .tilt-card, .magnetic, .highlight-card, .social-link, .project, .hero-feature, .tag, .marquee-item';

    on(document, 'mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    on(document, 'mouseover', (e) => {
      const target = e.target.closest(hoverTargets);
      if (target) {
        isHovering = true;
        cursor.classList.add('hover');
      }
    });
    on(document, 'mouseout', (e) => {
      const target = e.target.closest(hoverTargets);
      if (target && !target.contains(e.relatedTarget)) {
        isHovering = false;
        cursor.classList.remove('hover');
      }
    });

    function animateCursor() {
      cursorDot.style.left = mouseX + 'px';
      cursorDot.style.top = mouseY + 'px';
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;
      cursorRing.style.left = ringX + 'px';
      cursorRing.style.top = ringY + 'px';
      requestAnimationFrame(animateCursor);
    }
    animateCursor();
  }
  initCursor();

  /* ==========================================
     TYPEWRITER EFFECT
     ========================================== */
  function initTypewriter() {
    if (!heroTypewriter) return;
    const phrases = [
      'I build software for real-world constraints.',
      'Maps without signal. Systems that explain themselves.',
      'From offline navigation to serverless architecture.',
      'Engineering solutions under real constraints.',
    ];
    const cursorSpan = '<span class="typewriter-cursor" aria-hidden="true"></span>';
    let phraseIdx = 0, charIdx = 0, isDeleting = false, isPaused = false;

    function tick() {
      const current = phrases[phraseIdx];
      if (isPaused) {
        isPaused = false;
        isDeleting = true;
      } else if (isDeleting) {
        charIdx--;
        if (charIdx <= 0) {
          charIdx = 0;
          isDeleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          isPaused = true;
        }
      } else {
        charIdx++;
        if (charIdx >= current.length) {
          isPaused = true;
        }
      }
      const text = current.slice(0, charIdx);
      heroTypewriter.innerHTML = text + (isPaused && !isDeleting ? '' : cursorSpan);

      const speed = isDeleting ? 30 : (isPaused ? 1800 : 50 + Math.random() * 40);
      setTimeout(tick, speed);
    }
    setTimeout(tick, 1200);
  }
  initTypewriter();

  /* ==========================================
     COUNTERS
     ========================================== */
  function initCounters() {
    const counters = $$('.counter');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.target, 10);
        const duration = 1600;
        const start = performance.now();
        observer.unobserve(el);

        function step(now) {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = Math.round(eased * target);
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });

    counters.forEach(c => observer.observe(c));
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
     TECH MARQUEE
     ========================================== */
  function initMarquee() {
    const track = $$('.marquee-track');
    if (track.length < 2) return;
    const clone = track[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track[1].parentNode.appendChild(clone);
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
  on(backToTop, 'click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ==========================================
     MAGNETIC BUTTONS
     ========================================== */
  function initMagnetic() {
    if (window.matchMedia('(hover: none)').matches) return;
    $$('.magnetic').forEach(el => {
      on(el, 'mousemove', (e) => {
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
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const tiltX = (y - 0.5) * -6;
        const tiltY = (x - 0.5) * 6;
        card.style.transform = `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.01, 1.01, 1.01)`;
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
    const saved = localStorage.getItem('portfolio-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeMeta(saved);

    on(themeToggle, 'click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
      updateThemeMeta(next);

      // Toggle particle colors
      updateParticleColors(next);
    });
  }

  function updateThemeMeta(theme) {
    const meta = $('#theme-color-meta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f0f1a' : '#faf9f7');
  }

  function updateParticleColors(theme) {
    particleColor = theme === 'dark'
      ? { r: 167, g: 139, b: 250 }
      : { r: 124, g: 58, b: 237 };
  }

  initTheme();

  /* ==========================================
     PARTICLE BACKGROUND
     ========================================== */
  let particleColor = { r: 124, g: 58, b: 237 };

  function initParticles() {
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext('2d');
    let w, h, particles;

    function resize() {
      w = bgCanvas.width = bgCanvas.clientWidth;
      h = bgCanvas.height = bgCanvas.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(Math.floor((w * h) / 18000), 80);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.35 + 0.08,
      hue: Math.random(), // 0 = violet, 1 = cyan
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);

      // Color palette: violet (#7c3aed = 124,58,237) → cyan (#06b6d4 = 6,182,212)
      const violet = { r: 124, g: 58, b: 237 };
      const cyan = { r: 6, g: 182, b: 212 };

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        // Interpolate between violet and cyan
        const t = p.hue;
        const r = Math.round(violet.r + (cyan.r - violet.r) * t);
        const g = Math.round(violet.g + (cyan.g - violet.g) * t);
        const b = Math.round(violet.b + (cyan.b - violet.b) * t);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${p.alpha})`;
        ctx.fill();
      });

      // Draw connections (mixed color)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            const t = (particles[i].hue + particles[j].hue) / 2;
            const r = Math.round(124 + (6 - 124) * t);
            const g = Math.round(58 + (182 - 58) * t);
            const b = Math.round(237 + (212 - 237) * t);
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(${r},${g},${b},${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    }
    draw();
  }
  initParticles();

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
    const links = $$('.site-header nav a[href^="#"]');
    const sections = links.map(a => $(a.hash));
    const contact = $('#contact');

    function update() {
      const scrollY = window.scrollY + header.offsetHeight + 100;
      let current = sections[0];

      sections.forEach(sec => {
        if (sec && sec.offsetTop <= scrollY) current = sec;
      });

      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50;
      if (atBottom && contact) current = contact;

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

  /* ==========================================
     SMOOTH SCROLL FOR ANCHOR LINKS
     ========================================== */
  $$('a[href^="#"]').forEach(a => {
    on(a, 'click', (e) => {
      const target = $(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ==========================================
     STAGGERED HERO DELAYS (for reveal children)
     ========================================== */
  $$('.hero-copy .reveal-el, .hero-copy > *').forEach((el, i) => {
    if (!el.classList.contains('reveal-el')) el.classList.add('reveal-el');
    el.dataset.delay = (i * 120 + 600).toString();
  });

  initLoader();

})();
