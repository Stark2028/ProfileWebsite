(() => {
  'use strict';

  const field = document.querySelector('.hero-field');
  const contours = document.querySelector('#heroContours');
  const trace = document.querySelector('#heroTrace');
  const control = document.querySelector('.map-motion');
  const terrain = contours.getContext('2d');
  const signal = trace.getContext('2d');
  if (!terrain || !signal) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const plates = [...document.querySelectorAll('.contour-inset')];
  let enabled = !reduced.matches;
  let visible = false;
  let frame = 0;
  let lastPaint = 0;
  let progress = .08;
  let route = [];
  let accent;

  function sizeCanvas(canvas, context) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.setTransform(scale, 0, 0, scale, 0, 0);
    return { width, height };
  }

  // The same elevation field is printed at different scales on each surface.
  // Sample rings only on resize or a palette change. The tracer has its own layer.
  function drawContours(ctx, width, height, ink, inset) {
    const cx = width * (inset ? .93 : .69);
    const cy = height * (inset ? .13 : .43);
    const radius = Math.max(width * .57, height * .55);
    const fade = ctx.createLinearGradient(0, 0, width, 0);
    fade.addColorStop(0, 'rgba(' + ink + ',.035)');
    fade.addColorStop(.24, 'rgba(' + ink + ',.09)');
    fade.addColorStop(.56, 'rgba(' + ink + ',.45)');
    fade.addColorStop(1, 'rgba(' + ink + ',.59)');
    ctx.strokeStyle = fade;
    const count = Math.max(18, Math.min(42, Math.round(radius / 16)));
    for (let ring = 1; ring <= count; ring++) {
      const level = ring / count;
      ctx.beginPath();
      for (let step = 0; step < 180; step++) {
        const angle = step * Math.PI / 90;
        const ridge = 1 + .19 * Math.sin(3 * angle + level * 1.8)
          + .09 * Math.cos(5 * angle - level) + .045 * Math.sin(8 * angle + .4);
        const x = cx + radius * level * (1.17 * ridge * Math.cos(angle) - .24 * Math.sin(angle));
        const y = cy + radius * level * (.72 * ridge * Math.sin(angle) - .2 * Math.cos(angle));
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.lineWidth = ring % 5 === 0 ? 1.3 : .7;
      ctx.stroke();
    }
  }

  function drawHero() {
    const { width, height } = sizeCanvas(contours, terrain);
    sizeCanvas(trace, signal);
    if (!width || !height) return;
    const style = getComputedStyle(field);
    drawContours(terrain, width, height, style.getPropertyValue('--map-ink').trim(), false);
    accent = style.getPropertyValue('--olive').trim();
    const stops = width > 960
      ? [[-.03,.84],[.08,.88],[.16,.85],[.24,.93],[.32,.90],[.365,.78],
        [.42,.75],[.47,.59],[.465,.46],[.51,.36],[.58,.34],[.67,.105],[.78,.07],[.84,-.04]]
      : [[.69,-.03],[.75,.07],[.84,.105],[.89,.19],[.85,.28],[.91,.34],
        [.82,.42],[.83,.49],[.74,.54],[.66,.64],[.53,.68],[.40,.83],[.30,1.03]];
    let distance = 0;
    route = stops.map(([u, v], index) => {
      const x = u * width;
      const y = v * height;
      if (index) distance += Math.hypot(x - stops[index - 1][0] * width, y - stops[index - 1][1] * height);
      return { x, y, distance };
    });
    terrain.beginPath();
    terrain.moveTo(route[0].x, route[0].y);
    for (const point of route.slice(1)) terrain.lineTo(point.x, point.y);
    terrain.strokeStyle = accent;
    terrain.lineWidth = 1.4;
    terrain.globalAlpha = .48;
    terrain.setLineDash([4, 4]);
    terrain.stroke();
    terrain.setLineDash([]);
    terrain.globalAlpha = .88;
    for (const index of [2, 5, 8, 11]) {
      const { x, y } = route[index];
      terrain.beginPath();
      terrain.arc(x, y, 3, 0, Math.PI * 2);
      terrain.fillStyle = style.getPropertyValue('--map-paper').trim();
      terrain.fill();
      terrain.stroke();
    }
    terrain.globalAlpha = 1;
    paintSignal();
  }

  function paintSignal() {
    if (!route.length) return;
    signal.clearRect(0, 0, trace.clientWidth, trace.clientHeight);
    const distance = progress * route[route.length - 1].distance;
    const index = route.findIndex((point, i) => i > 0 && point.distance >= distance);
    const next = route[index];
    const prev = route[index - 1];
    const part = (distance - prev.distance) / (next.distance - prev.distance);
    const x = prev.x + (next.x - prev.x) * part;
    const y = prev.y + (next.y - prev.y) * part;
    signal.fillStyle = accent;
    signal.globalAlpha = .14;
    signal.beginPath();
    signal.arc(x, y, 10, 0, Math.PI * 2);
    signal.fill();
    signal.globalAlpha = 1;
    signal.beginPath();
    signal.arc(x, y, 3.5, 0, Math.PI * 2);
    signal.fill();
  }

  function animate(now) {
    if (!lastPaint) lastPaint = now;
    const delta = now - lastPaint;
    if (delta >= 1000 / 30) {
      progress = (progress + Math.min(delta, 100) / 16000) % 1;
      paintSignal();
      lastPaint = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    lastPaint = 0;
    control.setAttribute('aria-pressed', String(enabled));
    if (enabled && visible && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function drawPlate(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = sizeCanvas(canvas, ctx);
    if (width && height) drawContours(ctx, width, height, '168,153,212', true);
  }

  const sizes = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (target === field) drawHero();
      else drawPlate(target);
    }
  });
  sizes.observe(field);
  plates.forEach(plate => sizes.observe(plate));
  new MutationObserver(drawHero).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(field);
  reduced.addEventListener('change', () => { enabled = !reduced.matches; syncPlayback(); });
  document.addEventListener('visibilitychange', syncPlayback);
  control.addEventListener('click', () => { enabled = !enabled; syncPlayback(); });
  control.setAttribute('aria-pressed', String(enabled));
  control.hidden = false;
})();
