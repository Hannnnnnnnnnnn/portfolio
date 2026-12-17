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

// ---- Hero text: letters slide away from the pointer, then ease back ----
// data-repel="<max px>,<radius px>". Transforms only, so nothing reflows or changes width.
// Words stay unbreakable (each letter is an inline-block, which would otherwise allow mid-word wraps).
// Mouse/trackpad only; touch and reduced-motion keep plain text. Letter centres are measured at rest.
const repelEls = document.querySelectorAll('[data-repel]');
if (repelEls.length && !reduced && matchMedia('(pointer: fine)').matches) {
  const chars = [];
  for (const el of repelEls) {
    const [max, radius] = el.dataset.repel.split(',').map(Number), text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(' ').forEach((word, i) => {
      if (i) el.append(' ');
      const w = document.createElement('span');
      w.className = 'repel-word'; w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const span = document.createElement('span');
        span.textContent = ch; w.append(span);
        chars.push({ el: span, max, radius, x: 0, y: 0, dx: 0, dy: 0, tx: 0, ty: 0 });
      }
      el.append(w);
    });
  }
  const measure = () => chars.forEach(c => { const r = c.el.getBoundingClientRect(); c.x = r.left + r.width / 2 - c.dx + scrollX; c.y = r.top + r.height / 2 - c.dy + scrollY; });
  let raf = 0;
  const tick = () => {
    let moving = false;
    for (const c of chars) {
      c.dx += (c.tx - c.dx) * 0.2; c.dy += (c.ty - c.dy) * 0.2; // eased follow, also eases letters home
      if (Math.abs(c.tx - c.dx) < 0.1 && Math.abs(c.ty - c.dy) < 0.1) { c.dx = c.tx; c.dy = c.ty; } else moving = true;
      c.el.style.transform = c.dx || c.dy ? `translate(${c.dx.toFixed(1)}px, ${c.dy.toFixed(1)}px)` : '';
    }
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const aim = (px, py) => {
    for (const c of chars) {
      const dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy) || 1, t = Math.max(0, 1 - d / c.radius);
      const push = c.max * Math.sqrt(t); // sqrt: letters well inside the radius are pushed nearly the full distance
      c.tx = dx / d * push; c.ty = dy / d * push;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
  document.fonts.ready.then(measure);
  addEventListener('resize', measure);
  addEventListener('pointermove', e => aim(e.pageX, e.pageY), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => aim(-1e4, -1e4));
}

// ---- Giant hand: the first project a visitor opens, a real hand reaches up and presses its Explore ----
// Mouse/trackpad only, once per browser session; any click or key during it skips to the page. Reduced motion,
// and modifier/middle clicks navigate as normal; a clip that hasn't started within 1.5s gives up.
// Clip: 320×720, transparent (WebM VP9 alpha for Chrome/Firefox, HEVC alpha for WebKit); the
// fingertip sits at (143,165) when the press lands, 1.27s in.
const HAND_ON = false; // hidden for now (Han, 2026-12-17); true brings it back / 당분간 숨김, true 로 바꾸면 다시 나온다
const handCards = document.querySelectorAll('a.card');
if (HAND_ON && handCards.length && !reduced && matchMedia('(pointer: fine)').matches && !sessionStorage.getItem('hand-shown')) { // desktop only: phones skip it (Han, 2026-12-04)
  const TIP_X = 143, TIP_Y = 165, CLIP_H = 720, RATE = 1.4, PRESS = 1270 / RATE, AFTER = 220; // ms; press lands 1.27s into the clip at 1×
  const base = new URL('../assets/video/hand-press', document.currentScript.src);
  const hand = document.createElement('video');
  hand.src = `${base}.${navigator.vendor.startsWith('Apple') ? 'mov' : 'webm'}`; // WebKit can't draw VP9 alpha
  Object.assign(hand, { muted: true, playsInline: true, preload: 'auto' });
  hand.className = 'hand__clip'; hand.setAttribute('aria-hidden', 'true');
  const layer = document.createElement('div');
  layer.className = 'hand'; layer.append(hand);
  document.body.append(layer); // in the DOM from the start (hidden) so the browser buffers and decodes it
  let going = false, skip = null;
  const go = href => { if (!going) { going = true; location.href = href; } };
  for (const card of handCards) card.addEventListener('click', e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || sessionStorage.getItem('hand-shown')) return;
    e.preventDefault();
    sessionStorage.setItem('hand-shown', '1');
    const btn = card.querySelector('.btn') || card, r = btn.getBoundingClientRect();
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    // giant: at least 2.2× the clip, more when the arm needs it to reach the bottom edge
    // phones: the hand (~175px wide in the clip) stays within 60% of the screen width
    const s = Math.min(4, innerWidth * 0.6 / 175, Math.max(2.2, (innerHeight - ty) / (CLIP_H - TIP_Y)));
    hand.style.cssText = `width:${320 * s}px;left:${tx - TIP_X * s}px;top:${ty - TIP_Y * s}px`;
    layer.classList.add('is-on');
    skip = () => go(card.href);
    layer.addEventListener('click', skip);
    addEventListener('keydown', skip, { once: true });
    hand.currentTime = 0; hand.playbackRate = RATE;
    const stall = setTimeout(skip, 1500); // clip never started: just go
    hand.play().then(() => { clearTimeout(stall); setTimeout(() => { btn.classList.add('is-pressed'); setTimeout(skip, AFTER); }, PRESS); }, skip);
  });
  // a page restored from the back/forward cache still shows the hand; clear it
  addEventListener('pageshow', e => { if (e.persisted) { layer.classList.remove('is-on'); going = false; removeEventListener('keydown', skip); document.querySelectorAll('.is-pressed').forEach(b => b.classList.remove('is-pressed')); } });
}
