(() => {
'use strict';
document.documentElement.classList.add('js');

/* ---------- CONFIG ---------- */
// Logical px and seconds. / 단위: 논리 픽셀, 초.
const CONFIG = {
  height: 200, ground: 168,
  speed: 280, gravity: 2200, jump: 640, jumpBuffer: 0.1,
  step: 1 / 120, maxFrame: 0.1,
  firstItem: 1.5, nextItem: 2, retryItem: 1.5, hintAfter: 2,
  // High enough that a full jump (93px) can't sail over an item. / 최고 점프(93px)로도 아이템을 넘어가지 않는 높이.
  itemHeights: [80, 86, 82, 88], bob: 3, bobPeriod: 1.2,
  collectPause: 0.55,  // hero changes before the popup / 팝업 전에 캐릭터가 바뀌는 시간
  openGuard: 350,      // ms, a mashed jump must not close a new popup / 연타가 새 팝업을 닫지 않게
  closeGuard: 0.3,     // s, the closing input must not become a jump / 닫기 입력이 점프가 되지 않게
};

const PAPER = '#f7f7f7', INK = '#535353', SOFT = '#acacac', HERO = '#f2512c', COBALT = '#2a4bd7';

/* ---------- SPRITES ---------- */
// H for Han. o outline · u face · a side · h light · k shade · f frame · e lens · w glint
// Han의 H. o 외곽선 · u 앞면 · a 옆면 · h 밝은 면 · k 그늘 · f 안경테 · e 렌즈 · w 반짝임
const HERO_MAP = [
  '...oooooooooo....oooooooooo.',
  '..oohhhhhhhho...oohhhhhhhho.',
  '.ooahuuuuuuuo..ooahuuuuuuuo.',
  '.oaahuuuuuuuo..oaahuuuuuuuo.',
  '.oaaffffffffffffffffffffffff',
  '.oaafeewweeeeeffffeewweeeeef',
  '.oaafewweeeeeefoafewweeeeeef',
  '.oaafeeeeeeeeefoafeeeeeeeeef',
  '.oaaffeeeeeeeffoaffeeeeeeeff',
  '.oaahfffffffff.oaafffffffff.',
  '.oaahuuuuuuuooooaahuuuuuuuo.',
  '.oaauuuuuuuuuuuuuuuuuuuuuuo.',
  '.oaauuuuuuuuuuuuuuuuuuuuuuo.',
  '.oaauuuuuuuuuuuuuuuuuuuuuuo.',
  '.oaauuuuuuuukkkkkkuuuuuuuuo.',
  '.oaauuuuuuuuaaaaaauuuuuuuuo.',
  '.oaauuuuuuuuaaaaaauuuuuuuuo.',
  '.oaauuuuuuuuooooaauuuuuuuuo.',
  '.oaauuuuuuuuo..oaauuuuuuuuo.',
  '.oaakkkkkkkko..oaakkkkkkkko.',
  '.oaakkkkkkkko..oaakkkkkkkko.',
  '.oaaaaaaaaaoo..oaaaaaaaaaoo.',
  '.oaaaaaaaaoo...oaaaaaaaaoo..',
  '.oooooooooo....oooooooooo...',
];
// Five stages, one per answer: sketch, line, colour, depth, finished.
// 답변마다 한 단계씩: 스케치, 선화, 색, 입체, 완성.
const flat = (c) => ({ u: c, h: c, k: c });
const STAGES = [
  { o: '#8a8a8a', f: '#8a8a8a', sketch: true },
  { o: INK, f: INK },
  { o: INK, f: '#2b2b2b', e: INK, w: INK, ...flat(HERO) },
  { o: INK, f: '#2b2b2b', e: INK, w: INK, ...flat(HERO), a: COBALT },
  { o: '#2b2b2b', f: '#1c1c1c', e: '#1c1c1c', w: '#fff', u: HERO, h: '#ff9a7a', k: '#c93a18', a: COBALT },
];

// Items: o outline · m main · w light · x detail / 아이템: o 외곽선 · m 본색 · w 밝은 면 · x 세부
const ITEMS = [
  { colours: { m: '#e23b3b', w: '#ff9d8f', x: '#3f9a4a' }, map: [
    '..........oo......',
    '.........oo.ooo...',
    '.........ooxxxo...',
    '........oooxxo....',
    '...oooo.o.ooooo...',
    '..ommmmooommmmmo..',
    '.ommmmmmmmmmmmmmo.',
    '.omwwmmmmmmmmmmmo.',
    'omwwmmmmmmmmmmmmmo',
    'omwmmmmmmmmmmmmmmo',
    'omwmmmmmmmmmmmmmmo',
    'ommmmmmmmmmmmmmmmo',
    'ommmmmmmmmmmmmmmmo',
    '.ommmmmmmmmmmmmmo.',
    '.ommmmmmmmmmmmmmo.',
    '..ommmmmmmmmmmmo..',
    '...ommmmoommmmo...',
    '....oooo..oooo....'] },
  { colours: { m: '#f0a03c', w: '#ffd28c', x: '#2a4bd7' }, map: [
    '.oooooooooooooooooo.',
    'owwwwwwwwwwwwwwwwwwo',
    'owwwwwwwwwwwwwwwwwwo',
    'owwwwwwwwwwwwwwwwwwo',
    'oooooooooooooooooooo',
    '.ommmmmmmmmmmmmmmmo.',
    '.ommxxmmmmmmmmmmmmo.',
    '.ommxxxmmmmmmmmmmmo.',
    '.ommxxxxxmmmmooommo.',
    '.ommxxxxxxxmmmmmmmo.',
    '.ommxxxxxxxmmooommo.',
    '.ommmmmmmmmmmmmmmmo.',
    '.ommmmmmmmmmmmmmmmo.',
    '.oooooooooooooooooo.'] },
  { colours: { m: '#ffcf3f', w: '#fff3c0', x: '#b07a12' }, map: [
    '.....oooooo.....',
    '...oommmmmmoo...',
    '..ommwwmmmmmmo..',
    '.ommwwmmmmmmmmo.',
    '.omwwmmmmmmmmmo.',
    '.omwmmmmmmmmmmo.',
    '.ommmmxmmxmmmmo.',
    '.ommmmxxxxmmmmo.',
    '..ommmmxxmmmmo..',
    '...ommmxxmmmo...',
    '....ommxxmmo....',
    '....oooooooo....',
    '....owwwwwwo....',
    '....oooooooo....',
    '....owwwwwwo....',
    '....oooooooo....',
    '......oooo......'] },
  { colours: { m: '#ffffff', w: '#e23b3b', x: '#7f97ee' }, map: [
    '...oooooooooooooo.',
    '.oooommmmmmmmmmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxxxxmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxxxxmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxxmmmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxxxxmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxmmmmmo.',
    '...owmmmmmmmmmmmo.',
    '.ooowmxxxxxxxxmmo.',
    '...owmmmmmmmmmmmo.',
    '.oooommmmmmmmmmmo.',
    '...oooooooooooooo.'] },
];
const GREY = { m: '#d9d9d9', w: '#fff', x: '#8a8a8a' };
const CLOUD = [
  '...............ooooo..............',
  '............ooo.....oo............',
  '......oooooo..........ooo.........',
  '....oo...................ooo......',
  '..oo........................oooo..',
  'oo..............................oo',
  '..oooooooooooooooooooooooooooooo..',
];

function bake(map, palette) {
  const c = document.createElement('canvas');
  c.width = Math.max(...map.map((r) => r.length));
  c.height = map.length;
  const g = c.getContext('2d');
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    if (palette.sketch && 'of'.includes(ch) && (x + y) % 4 === 0) return; // broken pencil line / 끊긴 연필선
    g.fillStyle = palette[ch] || '#fff';
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}
const heroes = STAGES.map((p) => bake(HERO_MAP, p));
const itemsGrey = ITEMS.map((i) => bake(i.map, { o: INK, ...GREY }));
const itemsColour = ITEMS.map((i) => bake(i.map, { o: '#2b2b2b', ...i.colours }));
const cloud = bake(CLOUD, { o: '#cfcfcf' });

// A static, crisp copy for the popup. / 팝업에 쓰는 선명한 정지 이미지.
function picture(sprite, scale) {
  const c = document.createElement('canvas');
  c.width = sprite.width; c.height = sprite.height;
  c.style.width = sprite.width * scale + 'px';
  c.getContext('2d').drawImage(sprite, 0, 0);
  return c;
}

addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d'), stageEl = $('stage');
  const main = document.querySelector('main'), hud = $('hud'), live = $('live'), skip = $('skip');
  const popup = $('popup'), popupArt = $('popup-art'), popupBody = $('popup-body'), popupGo = $('popup-go');
  const answers = [...document.querySelectorAll('[data-answer]')];
  const closing = document.querySelector('[data-closing]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const debug = new URLSearchParams(location.search).has('debug');

  /* ---------- State ---------- */
  const HERO_W = 28, HERO_H = HERO_MAP.length, LEGS = 9, SIGN_W = 156;
  let W = 480, K = 2;
  const game = { state: 'title', got: 0, scroll: 0, clock: 0, listed: false, opened: [] };
  const runner = { x: 64, y: 0, vy: 0, buffer: 0, lock: 0 };
  const sign = { x: 0 };
  const item = { on: false, x: 0, misses: 0, timer: Infinity };
  const flag = { on: false, x: 0, timer: Infinity };
  let pause = 0, shownAt = 0, finishing = false;

  function reset() {
    Object.assign(game, { state: 'title', got: 0, scroll: 0, clock: 0 });
    Object.assign(runner, { y: 0, vy: 0, buffer: 0, lock: 0 });
    Object.assign(item, { on: false, misses: 0, timer: Infinity });
    Object.assign(flag, { on: false, timer: Infinity });
    sign.x = runner.x + HERO_W + 24;
    updateHud();
  }
  function updateHud() { hud.textContent = `Answers ${game.got}/${answers.length}`; }

  /* ---------- Input ---------- */
  function press() {
    if (game.listed) return;
    if (game.state === 'title') {
      game.state = 'running';
      canvas.focus({ preventScroll: true });
    } else if (game.state === 'running' && runner.lock <= 0) {
      runner.buffer = CONFIG.jumpBuffer;
    }
  }
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0) press(); });
  // While running, a tap anywhere outside controls also jumps. / 달리는 동안은 화면 어디를 탭해도 점프.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && game.state === 'running' && !e.target.closest('canvas, a, button, dialog')) press();
  });
  document.addEventListener('keydown', (e) => {
    if (popup.open || game.listed || e.ctrlKey || e.metaKey || e.altKey) return;
    const free = e.target === canvas || e.target === document.body;
    const starts = e.code === 'Enter' && game.state === 'title';
    if (!free || !(e.code === 'Space' || e.code === 'ArrowUp' || starts)) return;
    e.preventDefault();
    if (!e.repeat) press();
  });

  /* ---------- World ---------- */
  function update(dt) {
    if (game.state === 'collect') {
      if ((pause -= dt) <= 0) openAnswer(game.got - 1);
      return;
    }
    if (game.state === 'arrive') {
      fall(dt);
      if ((pause -= dt) <= 0) openClosing();
      return;
    }
    if (game.state !== 'running') return;

    const move = CONFIG.speed * dt;
    game.clock += dt;
    game.scroll += move;
    if (runner.lock > 0) runner.lock -= dt;
    if (runner.buffer > 0) {
      if (runner.y === 0) { runner.vy = CONFIG.jump; runner.buffer = 0; } else runner.buffer -= dt;
    }
    fall(dt);

    const before = sign.x + SIGN_W;
    sign.x -= move;
    if (before > runner.x && sign.x + SIGN_W <= runner.x) item.timer = CONFIG.firstItem;

    if ((item.timer -= dt) <= 0) { item.on = true; item.x = W + 4; item.timer = Infinity; }
    if (item.on) {
      item.x -= move;
      if (touching()) collect();
      else if (item.x < -24) { item.on = false; item.misses++; item.timer = CONFIG.retryItem; }
    }

    if ((flag.timer -= dt) <= 0) { flag.on = true; flag.x = W + 4; flag.timer = Infinity; }
    if (flag.on) {
      flag.x -= move;
      if (flag.x <= runner.x + HERO_W + 12) { game.state = 'arrive'; pause = 0.9; }
    }
  }
  function fall(dt) {
    if (runner.y === 0 && runner.vy === 0) return;
    runner.vy -= CONFIG.gravity * dt;
    runner.y += runner.vy * dt;
    if (runner.y <= 0) { runner.y = 0; runner.vy = 0; }
  }
  function itemBox() {
    const s = itemsGrey[game.got], wave = calm.matches ? 0 : Math.sin(game.clock / CONFIG.bobPeriod * Math.PI * 2) * CONFIG.bob;
    return { x: item.x, y: Math.round(CONFIG.ground - CONFIG.itemHeights[game.got] - s.height / 2 + wave), w: s.width, h: s.height };
  }
  function runnerBox() { return { x: runner.x, y: CONFIG.ground - LEGS - HERO_H - runner.y, w: HERO_W, h: HERO_H + LEGS }; }
  function touching() {
    const a = runnerBox(), b = itemBox(); // runner 2px smaller, item 4px larger / 러너는 2px 작게, 아이템은 4px 크게
    return a.x + 2 < b.x + b.w + 4 && a.x + a.w - 2 > b.x - 4 && a.y + 2 < b.y + b.h + 4 && a.y + a.h - 2 > b.y - 4;
  }
  const burst = { x: 0, y: 0 };
  function collect() {
    const b = itemBox();
    burst.x = b.x + b.w / 2; burst.y = b.y + b.h / 2;
    item.on = false; item.misses = 0;
    game.got++;
    game.state = 'collect';
    pause = calm.matches ? 0 : CONFIG.collectPause;
    updateHud();
    live.textContent = `Answer ${game.got} of ${answers.length} unlocked`;
  }

  /* ---------- Popup ---------- */
  function show(source, art, label) {
    popupArt.replaceChildren(...art);
    popupBody.replaceChildren(...source.cloneNode(true).childNodes);
    popupBody.querySelector('h2').id = 'popup-title';
    popupGo.textContent = label;
    shownAt = performance.now();
    popup.showModal();
    popup.scrollTop = 0;
    popupGo.focus({ preventScroll: true });
  }
  function openAnswer(i) {
    game.state = 'popup';
    game.opened.push(i + 1);
    finishing = false;
    show(answers[i], [picture(itemsColour[i], 2), picture(heroes[i + 1], 3)], 'Continue');
  }
  function openClosing() {
    game.state = 'finish';
    finishing = true;
    show(closing, heroes.map((s) => picture(s, 2)), 'Play again');
  }
  const guarded = () => performance.now() - shownAt < CONFIG.openGuard;
  popup.addEventListener('keydown', (e) => {
    if ((e.repeat || guarded()) && ['Space', 'Enter', 'Escape'].includes(e.code)) e.preventDefault();
  });
  popup.addEventListener('cancel', (e) => { if (guarded()) e.preventDefault(); });
  popupGo.addEventListener('click', () => { if (!guarded()) popup.close(); });
  popup.addEventListener('click', (e) => {
    if (e.target !== popup || guarded()) return;
    const r = popup.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) popup.close();
  });
  popup.addEventListener('close', () => {
    if (finishing) reset();
    else {
      game.state = 'running';
      runner.lock = CONFIG.closeGuard;
      runner.buffer = 0;
      if (game.got < answers.length) item.timer = CONFIG.nextItem; else flag.timer = CONFIG.nextItem;
    }
    canvas.focus({ preventScroll: true });
  });

  // Insight card: works in the popup and in the list. / 인사이트 카드: 팝업과 목록 양쪽에서 동작.
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-correct], [data-undo]');
    if (!button) return;
    const card = button.closest('[data-insight]'), corrected = button.matches('[data-correct]');
    card.querySelector('[data-when="first"]').hidden = corrected;
    card.querySelector('[data-when="corrected"]').hidden = !corrected;
    const fix = card.querySelector('[data-correct]'), undo = card.querySelector('[data-undo]');
    fix.hidden = fix.previousElementSibling.hidden = corrected; undo.hidden = !corrected;
    (corrected ? undo : fix).focus();
  });

  skip.addEventListener('click', () => {
    game.listed = !game.listed;
    main.classList.toggle('show-answers', game.listed);
    skip.textContent = game.listed ? 'Back to the game' : 'Skip to answers';
    hud.hidden = game.listed;
    if (game.listed) $('answers').focus({ preventScroll: true });
    else { fit(); canvas.focus({ preventScroll: true }); }
  });

  /* ---------- Render ---------- */
  // One logical px is always a whole number of device px; the view gets wider or narrower instead.
  // 논리 1px은 항상 기기 픽셀의 정수배. 남는 폭은 보이는 월드의 폭으로 흡수한다.
  function fit() {
    const box = stageEl.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    if (!box.width) return;
    K = Math.max(1, Math.round((box.width >= 800 ? 2 : box.width >= 560 ? 1.5 : 1.34) * dpr));
    const offset = (Math.ceil(box.left * dpr - 0.01) - box.left * dpr) / dpr; // snap to the device grid / 기기 픽셀에 맞춤
    W = Math.floor((box.width - Math.max(0, offset)) * dpr / K);
    canvas.width = W * K;
    canvas.height = CONFIG.height * K;
    canvas.style.width = canvas.width / dpr + 'px';
    canvas.style.height = canvas.height / dpr + 'px';
    canvas.style.marginLeft = Math.max(0, offset) + 'px';
    runner.x = W < 360 ? 32 : 64;
    if (game.state === 'title') sign.x = runner.x + HERO_W + 24;
    render(0);
  }
  const snap = (v) => Math.round(v * K) / K;
  const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  function text(s, x, y, size, align, colour) {
    ctx.font = `${size}px Silkscreen, ui-monospace, monospace`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = colour || INK;
    const w = align ? ctx.measureText(s).width : 0;
    ctx.fillText(s, Math.round(align === 'right' ? x - w : x - w / 2), y);
  }

  function render(ahead) {
    const moving = game.state === 'running' ? CONFIG.speed * ahead : 0, G = CONFIG.ground;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.imageSmoothingEnabled = false;
    rect(PAPER, 0, 0, W, CONFIG.height);

    const scroll = game.scroll + moving, drift = calm.matches ? 0 : scroll * 0.15, span = W + 120;
    for (let i = 0; i < 3; i++) {
      const x = ((i * span / 3 + 130 - drift) % span + span) % span - 60;
      ctx.drawImage(cloud, snap(x), [52, 64, 14][i]);
    }

    rect(INK, 0, G - 3, W, 1);
    for (let n = Math.floor(scroll / 22); n <= (scroll + W) / 22; n++) { // pebbles / 자갈
      const r = ((n * 7919) % 97 + 97) % 97;
      rect(r % 3 ? SOFT : INK, snap(n * 22 + r % 17 - scroll), G + 2 + r % 13, 1 + r % 4, 1);
      if (r % 11 === 0) { rect(PAPER, snap(n * 22 - scroll), G - 3, 8, 1); rect(INK, snap(n * 22 - scroll), G - 4, 8, 1); }
    }

    const sx = snap(sign.x - moving);
    if (sx > -SIGN_W - 4) {
      rect(INK, sx + 20, G - 40, 4, 40); rect(INK, sx + SIGN_W - 24, G - 40, 4, 40);
      rect(INK, sx, G - 86, SIGN_W, 50); rect('#fff', sx + 2, G - 84, SIGN_W - 4, 46);
      ctx.save(); ctx.translate(sx, 0);
      text('Why', SIGN_W / 2, G - 66, 16, 'center'); text('MakerSights?', SIGN_W / 2, G - 46, 16, 'center');
      ctx.restore();
    }

    if (flag.on) drawFlag(snap(flag.x - moving), G);
    if (item.on) {
      const b = itemBox();
      ctx.drawImage(itemsGrey[game.got], snap(b.x - moving), b.y);
      if (item.misses >= CONFIG.hintAfter) drawHint(snap(b.x + b.w / 2 - moving), G);
    }
    drawRunner(ahead, G);
    if (game.state === 'collect') drawBurst();
    if (game.state === 'title') text('Click, tap, or press Space to start', W / 2, 40, 8, 'center');
    if (debug) drawDebug();
  }

  function drawRunner(ahead, G) {
    const x = runner.x, air = runner.y > 0, going = game.state === 'running';
    const y = snap(runner.y + (air && going ? runner.vy * ahead : 0));
    const foot = G - Math.max(0, y), top = foot - LEGS - HERO_H;
    const step = Math.floor(game.scroll / 26) % 2;
    const bounce = going && !air && step ? 1 : 0;
    const leg = STAGES[game.got].o;
    const L = (lx, len, fx) => { rect(leg, lx, foot - LEGS, 3, len); rect(leg, fx, foot - LEGS + len - 2, 6, 2); };
    if (air) { L(x + 6, 5, x + 6); L(x + 20, 7, x + 20); }
    else if (!going) { L(x + 6, LEGS, x + 6); L(x + 20, LEGS, x + 20); }
    else if (step) { L(x + 6, 5, x + 3); L(x + 20, LEGS, x + 20); }
    else { L(x + 6, LEGS, x + 6); L(x + 20, 5, x + 17); }
    ctx.drawImage(heroes[game.got], x, top + bounce);
  }
  function drawFlag(x, G) {
    rect(INK, x, G - 92, 3, 92);
    rect(COBALT, x + 3, G - 90, 92, 26); rect(PAPER, x + 91, G - 80, 4, 6);
    ctx.save(); ctx.translate(x, 0); text("That's why.", 48, G - 74, 8, 'center', '#fff'); ctx.restore();
  }
  function drawHint(x, G) { // dotted up arrow under the item / 아이템 아래 점선 화살표
    for (let i = 0; i < 4; i++) rect(INK, x - 1, G - 10 - i * 5, 2, 3);
    rect(INK, x - 3, G - 27, 6, 2); rect(INK, x - 1, G - 29, 2, 2); rect(INK, x - 5, G - 25, 2, 2); rect(INK, x + 3, G - 25, 2, 2);
  }
  function drawBurst() {
    const f = Math.min(3, Math.floor((1 - pause / CONFIG.collectPause) * 5)), r = 8 + f * 5, size = 4 - f;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      rect(i % 2 ? COBALT : HERO, Math.round(burst.x + Math.cos(a) * r - size / 2), Math.round(burst.y + Math.sin(a) * r - size / 2), size, size);
    }
  }
  let fps = 0;
  function drawDebug() {
    ctx.strokeStyle = '#e0007a'; ctx.lineWidth = 1;
    const a = runnerBox(); ctx.strokeRect(a.x + 2.5, a.y + 2.5, a.w - 5, a.h - 5);
    if (item.on) { const b = itemBox(); ctx.strokeRect(b.x - 3.5, b.y - 3.5, b.w + 7, b.h + 7); }
    text(`${Math.round(fps)} fps ${game.state}`, W - 4, 12, 8, 'right');
  }

  /* ---------- Loop ---------- */
  let last = 0, acc = 0;
  function advance(seconds) {
    acc += seconds;
    while (acc >= CONFIG.step) { update(CONFIG.step); acc -= CONFIG.step; }
  }
  function frame(now) {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (dt > 0) fps += (1 / dt - fps) * 0.1;
    if (!game.listed) {
      if (dt < CONFIG.maxFrame) advance(dt); // drop long gaps / 긴 공백은 버린다
      render(acc);
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { last = 0; });

  reset();
  fit();
  new ResizeObserver(fit).observe(stageEl);
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.load('16px Silkscreen').catch(() => {});
  requestAnimationFrame(frame);

  if (debug) window.__game = { game, runner, item, flag, press, advance, CONFIG, view: () => ({ W, K }) };
});
})();
