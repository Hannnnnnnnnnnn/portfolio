// Motion for the rebuilt portfolio. Values come from the original Figma Sites data
// (see PLAN.md → Behaviour). No dependencies.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Appear: replays every time a block re-enters the viewport ----
const blocks = document.querySelectorAll('[data-appear]');
if (!reduced && blocks.length) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) e.target.classList.toggle('is-in', e.isIntersecting);
  });
  // Blocks already on screen at load show without animating, like the original.
  for (const el of blocks) {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      el.classList.add('no-anim', 'is-in');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('no-anim')));
    }
    io.observe(el);
  }
}

// ---- Videos: play only while on screen (as the original's runtime does), so offscreen clips don't stream ----
const clips = document.querySelectorAll('video[data-autoplay]');
if (clips.length) {
  const vio = new IntersectionObserver(entries => {
    for (const e of entries) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  });
  clips.forEach(v => vio.observe(v));
}

// ---- Avatar: rotates 0→180° over page scroll, −30° on hover, both spring-smoothed ----
// Springs (mass, stiffness, damping) from the original: scroll 1/109.8/17.14, hover 1/600/15.
// Closed-form damped spring (same model the original's motion runtime uses); keeps velocity on retarget.
function spring(k, c, onUpdate, m = 1) {
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), wd = w0 * Math.sqrt(1 - z * z); // both springs are underdamped (z < 1)
  let from = 0, v0 = 0, target = 0, t0 = 0, x = 0, v = 0, raf = 0;
  const at = t => {
    const s = (t - t0) / 1000, d0 = from - target, B = (v0 + z * w0 * d0) / wd, e = Math.exp(-z * w0 * s), cos = Math.cos(wd * s), sin = Math.sin(wd * s);
    x = target + e * (d0 * cos + B * sin);
    v = e * ((B * wd - z * w0 * d0) * cos - (d0 * wd + z * w0 * B) * sin);
  };
  const step = t => {
    at(t);
    if (Math.abs(x - target) < 0.01 && Math.abs(v) < 0.01) { x = target; v = 0; raf = 0; }
    else raf = requestAnimationFrame(step);
    onUpdate();
  };
  return {
    get value() { return x; },
    set(to, instant) {
      const now = performance.now();
      if (raf) at(now);
      if (instant) { cancelAnimationFrame(raf); raf = 0; x = target = to; v = 0; onUpdate(); return; }
      from = x; v0 = v; target = to; t0 = now;
      if (!raf) raf = requestAnimationFrame(step);
    },
  };
}

const avatar = document.querySelector('.nav__avatar');
if (avatar && !reduced) {
  const render = () => { avatar.style.transform = `rotate(${scroll.value + hover.value}deg)`; };
  const scroll = spring(109.8, 17.14, render);
  const hover = spring(600, 15, render);
  const angle = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? 180 * scrollY / max : 0;
  };
  scroll.set(angle(), true);
  addEventListener('scroll', () => scroll.set(angle()), { passive: true });
  addEventListener('resize', () => scroll.set(angle()));
  const home = avatar.closest('a');
  home.addEventListener('pointerenter', () => hover.set(-30));
  home.addEventListener('pointerleave', () => hover.set(0));
}

// ---- Hero lead: letters near the pointer get heavier (Source Serif 4 is variable, wght 200–900) ----
// data-proximity="<max weight>,<radius px>". Mouse/trackpad only; touch and reduced-motion keep plain text.
// Letter centres are measured at rest weight, so a bolder letter nudging its neighbours doesn't feed back.
const fine = !reduced && matchMedia('(pointer: fine)').matches;
const splitLetters = el => {
  const text = el.textContent, spans = [];
  el.setAttribute('aria-label', text);
  el.textContent = '';
  for (const ch of text) {
    if (ch === ' ') { el.append(' '); continue; }
    const span = document.createElement('span');
    span.textContent = ch; span.setAttribute('aria-hidden', 'true');
    el.append(span); spans.push(span);
  }
  return spans;
};
const proxEls = document.querySelectorAll('[data-proximity]');
if (proxEls.length && fine) {
  const REST = 400, chars = [];
  for (const el of proxEls) {
    const [max, radius] = el.dataset.proximity.split(',').map(Number);
    for (const span of splitLetters(el)) chars.push({ el: span, max, radius, x: 0, y: 0, w: REST, to: REST });
  }
  const measure = () => chars.forEach(c => { const r = c.el.getBoundingClientRect(); c.x = r.left + r.width / 2 + scrollX; c.y = r.top + r.height / 2 + scrollY; });
  let raf = 0;
  const tick = () => {
    let moving = false;
    for (const c of chars) {
      c.w += (c.to - c.w) * 0.18; // eased follow, also eases letters back after the pointer leaves
      if (Math.abs(c.to - c.w) < 0.5) c.w = c.to; else moving = true;
      c.el.style.fontWeight = Math.round(c.w);
    }
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const aim = (px, py) => {
    for (const c of chars) {
      const t = Math.max(0, 1 - Math.hypot(px - c.x, py - c.y) / c.radius);
      c.to = REST + (c.max - REST) * t * t;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
  document.fonts.ready.then(measure);
  addEventListener('resize', measure);
  addEventListener('pointermove', e => aim(e.pageX, e.pageY), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => aim(-1e4, -1e4));
}

// ---- Hero title: the pointer drags square blocks of the lettering, which then settle back ----
// data-pixel="<cell px>,<radius px>". The heading is redrawn on a canvas laid over it (the real text
// stays in the DOM, transparent, for selection and screen readers). Each cell carries an offset that the
// pointer's velocity pushes and that decays every frame; a frame copies every cell from its offset.
const pixEl = document.querySelector('[data-pixel]');
if (pixEl && fine) {
  const [CELL, RADIUS] = pixEl.dataset.pixel.split(',').map(Number), PAD = 48, PUSH = 1.1, DECAY = 0.9;
  const spans = splitLetters(pixEl);
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const src = document.createElement('canvas'), sctx = src.getContext('2d');
  const ink = getComputedStyle(pixEl).color; // read before .is-pixel makes the DOM text transparent
  canvas.className = 'pixel-canvas'; canvas.setAttribute('aria-hidden', 'true');
  pixEl.classList.add('is-pixel'); pixEl.append(canvas);
  let W = 0, H = 0, cols = 0, rows = 0, off = new Float32Array(0), dpr = 1, raf = 0, last = null;
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 2, x = c * CELL, y = r * CELL;
      ctx.drawImage(src, x * dpr, y * dpr, CELL * dpr, CELL * dpr, x + Math.round(off[i]), y + Math.round(off[i + 1]), CELL, CELL); // whole px: no hairline seams
    }
  };
  const build = () => {
    const box = pixEl.getBoundingClientRect(), cs = getComputedStyle(pixEl);
    dpr = devicePixelRatio || 1; W = Math.ceil(box.width) + PAD * 2; H = Math.ceil(box.height) + PAD * 2;
    for (const cv of [canvas, src]) { cv.width = W * dpr; cv.height = H * dpr; }
    canvas.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${W}px;height:${H}px`;
    cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL); off = new Float32Array(cols * rows * 2);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, W, H);
    sctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; sctx.fillStyle = ink;
    const m = sctx.measureText('Hg'), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    for (const s of spans) { // each letter where the browser laid it out, so kerning/spacing match the DOM text
      const r = s.getBoundingClientRect();
      sctx.fillText(s.textContent, r.left - box.left + PAD, r.top - box.top + PAD + (r.height - asc - desc) / 2 + asc);
    }
    draw();
  };
  const tick = () => {
    let moving = false;
    for (let i = 0; i < off.length; i++) { off[i] *= DECAY; if (Math.abs(off[i]) < 0.05) off[i] = 0; else moving = true; }
    draw();
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('pointermove', e => {
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const prev = last; last = { x, y };
    if (!prev || x < -RADIUS || y < -RADIUS || x > W + RADIUS || y > H + RADIUS) return;
    const vx = x - prev.x, vy = y - prev.y;
    for (let r = Math.max(0, Math.floor((y - RADIUS) / CELL)); r < Math.min(rows, Math.ceil((y + RADIUS) / CELL)); r++)
      for (let c = Math.max(0, Math.floor((x - RADIUS) / CELL)); c < Math.min(cols, Math.ceil((x + RADIUS) / CELL)); c++) {
        const t = 1 - Math.hypot(c * CELL + CELL / 2 - x, r * CELL + CELL / 2 - y) / RADIUS;
        if (t <= 0) continue;
        const i = (r * cols + c) * 2;
        off[i] += vx * PUSH * t; off[i + 1] += vy * PUSH * t;
      }
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.fonts.ready.then(build);
  addEventListener('resize', build);
}

// ---- Giant hand: the first project a visitor opens, a real hand reaches up and presses its Explore ----
// Once per browser session; any click or key during it skips straight to the page. Reduced motion,
// modifier/middle clicks, and a clip that isn't ready yet all navigate as normal.
// Clip: 320×720, transparent (WebM VP9 alpha for Chrome/Firefox, HEVC alpha for WebKit); the
// fingertip sits at (143,165) when the press lands, 1.27s in.
const handCards = document.querySelectorAll('a.card');
if (handCards.length && !reduced && !sessionStorage.getItem('hand-shown')) {
  const TIP_X = 143, TIP_Y = 165, CLIP_H = 720, PRESS = 1270, AFTER = 220; // ms
  const base = new URL('../assets/video/hand-press', document.currentScript.src);
  const hand = document.createElement('video');
  hand.src = `${base}.${navigator.vendor.startsWith('Apple') ? 'mov' : 'webm'}`; // WebKit can't draw VP9 alpha
  Object.assign(hand, { muted: true, playsInline: true, preload: 'auto' });
  hand.className = 'hand__clip'; hand.setAttribute('aria-hidden', 'true');
  const layer = document.createElement('div');
  layer.className = 'hand'; layer.append(hand);
  let going = false, skip = null;
  const go = href => { if (!going) { going = true; location.href = href; } };
  for (const card of handCards) card.addEventListener('click', e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || hand.readyState < 3 || sessionStorage.getItem('hand-shown')) return;
    e.preventDefault();
    sessionStorage.setItem('hand-shown', '1');
    const btn = card.querySelector('.btn') || card, r = btn.getBoundingClientRect();
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    // arm reaches the bottom edge when it can; clamped so a low button still gets a big hand
    const s = Math.min(3.5, Math.max(1.6, (innerHeight - ty) / (CLIP_H - TIP_Y)));
    hand.style.cssText = `width:${320 * s}px;left:${tx - TIP_X * s}px;top:${ty - TIP_Y * s}px`;
    document.body.append(layer);
    skip = () => go(card.href);
    layer.addEventListener('click', skip);
    addEventListener('keydown', skip, { once: true });
    hand.currentTime = 0;
    hand.play().then(() => setTimeout(() => { btn.classList.add('is-pressed'); setTimeout(skip, AFTER); }, PRESS), skip);
  });
  // a page restored from the back/forward cache still shows the hand; clear it
  addEventListener('pageshow', e => { if (e.persisted) { layer.remove(); going = false; removeEventListener('keydown', skip); document.querySelectorAll('.is-pressed').forEach(b => b.classList.remove('is-pressed')); } });
}
