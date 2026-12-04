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

// ---- Hero text reacts to the pointer, letter by letter ----
// data-proximity="<max weight>,<radius px>": nearby letters get heavier (Source Serif 4 is variable, wght 200–900).
// data-repel="<max px>,<radius px>": nearby letters slide away from the pointer.
// Mouse/trackpad only; touch and reduced-motion keep plain text. Letter centres are measured at rest,
// so a moved or bolder letter doesn't feed back into the distances.
const reactEls = document.querySelectorAll('[data-proximity], [data-repel]');
if (reactEls.length && !reduced && matchMedia('(pointer: fine)').matches) {
  const REST = 400, chars = [];
  for (const el of reactEls) {
    const repel = el.hasAttribute('data-repel');
    const [max, radius] = (repel ? el.dataset.repel : el.dataset.proximity).split(',').map(Number);
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    for (const ch of text) {
      if (ch === ' ') { el.append(' '); continue; }
      const span = document.createElement('span');
      span.textContent = ch; span.setAttribute('aria-hidden', 'true');
      el.append(span);
      // v = [weight] or [dx, dy]; to = where v is easing toward
      chars.push({ el: span, repel, max, radius, x: 0, y: 0, v: repel ? [0, 0] : [REST], to: repel ? [0, 0] : [REST] });
    }
  }
  const measure = () => chars.forEach(c => { const r = c.el.getBoundingClientRect(); c.x = r.left + r.width / 2 + scrollX; c.y = r.top + r.height / 2 + scrollY; });
  let raf = 0;
  const tick = () => {
    let moving = false;
    for (const c of chars) {
      c.v = c.v.map((v, i) => { const n = v + (c.to[i] - v) * 0.18; if (Math.abs(c.to[i] - n) < 0.1) return c.to[i]; moving = true; return n; }); // eased follow and return
      if (c.repel) c.el.style.transform = `translate(${c.v[0].toFixed(1)}px, ${c.v[1].toFixed(1)}px)`;
      else c.el.style.fontWeight = Math.round(c.v[0]);
    }
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const aim = (px, py) => {
    for (const c of chars) {
      const dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, 1 - d / c.radius) ** 2;
      c.to = c.repel ? [dx / d * c.max * t, dy / d * c.max * t] : [REST + (c.max - REST) * t];
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
  document.fonts.ready.then(measure);
  addEventListener('resize', measure);
  addEventListener('pointermove', e => aim(e.pageX, e.pageY), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => aim(-1e4, -1e4));
}
