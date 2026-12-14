/* SNIVO Ion: one scroll loop drives every scene. Each scene gets a progress p from 0 to 1. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Some hosts (claude.ai among them) can stretch the frame to fit the whole page.
  // Then this page never scrolls itself and viewport units grow with the page without end,
  // so pin one viewport unit to the screen and show every scene finished.
  const root = document.documentElement;
  const screenH = () => Math.min(Math.max(screen.height || 0, screen.availHeight || 0) || 900, 1200);
  let framed = false, still = reduce;
  const H = () => (framed ? screenH() : innerHeight);
  function checkFrame() {
    // a stretched frame grows to thousands of px; a real window (even zoomed out) stays well below that
    if (framed || innerHeight <= Math.max(screenH() * 1.25 + 80, 2400)) return;
    framed = true; still = true;
    root.classList.add('framed');
    root.style.setProperty('--vh', screenH() / 100 + 'px');
    requestAnimationFrame(() => scenes.apartLayout && scenes.apartLayout());
  }
  checkFrame();
  const phone = matchMedia('(max-width: 820px)');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => cl((p - a) / (b - a));
  const out = (p) => 1 - Math.pow(1 - p, 3);
  const io = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const scene = (n) => $(`[data-scene="${n}"]`);

  /* ---------- Exploded shoe frames ---------- */
  const COUNT = 72, frames = [];
  const step = phone.matches ? 2 : 1;
  const order = [];
  for (let i = 0; i < COUNT; i += step) order.push(i);
  if (order.at(-1) !== COUNT - 1) order.push(COUNT - 1);
  // ends first, then fill in, so there is always something close to show
  const queue = [0, COUNT - 1, ...order.filter((i) => i % 8 === 0), ...order];
  const load = () => {
    const i = queue.shift();
    if (i == null) return;
    if (frames[i]) return load();
    const im = new Image();
    im.onload = () => { frames[i] = im; wake(); load(); };
    im.onerror = load;
    im.src = `assets/seq/${String(i).padStart(3, '0')}.webp`;
  };
  function drawFrame(cv, f) {
    const want = Math.round(f);
    let k = -1;
    for (let d = 0; d < COUNT; d++) {
      if (frames[want - d]) { k = want - d; break; }
      if (frames[want + d]) { k = want + d; break; }
    }
    if (k < 0 || cv._k === k) return;
    cv._k = k;
    cv.getContext('2d').drawImage(frames[k], 0, 0, cv.width, cv.height);
  }

  /* ---------- Scenes ---------- */
  const scenes = {};

  { // 1 scattered letters glide into the wordmark
    const s = scene('logo'), L = $$('.wordmark span', s), lines = $$('.hero-outline path', s);
    const off = [[-.07, -.30], [.17, -.17], [.22, -.31], [-.26, .25], [-.06, .31]];
    scenes.logo = (p) => {
      const g = io(seg(p, .02, .55)), w = innerWidth, h = H();
      L.forEach((e, i) => { e.style.transform = `translate(${off[i][0] * w * (1 - g)}px, ${off[i][1] * h * (1 - g)}px)`; });
      lines.forEach((e, i) => { e.style.strokeDashoffset = 1 - seg(p, .25 + i * .12, .85); });
      $('.hero-line', s).style.opacity = seg(p, .6, .75);
      $('.cue', s).style.opacity = 1 - seg(p, 0, .12);
    };
  }

  { // 3 the shoe comes apart, then each part is named
    const s = scene('apart'), cv = $('canvas', s), rig = $('.rig', s), dot = $('.dot', s);
    const items = $$('.parts li', s), svg = $('.leaders', s), num = $('.apart-count b', s);
    const NS = 'http://www.w3.org/2000/svg';
    const lines = items.map(() => { const a = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); a.setAttribute('pathLength', 1); c.setAttribute('r', 4); svg.append(a, c); return [a, c]; });
    scenes.apartLayout = () => {
      if (phone.matches) return;
      const st = $('.stage', s).getBoundingClientRect(), r = rig.getBoundingClientRect();
      items.forEach((li, i) => {
        const x = r.left - st.left + li.dataset.x * r.width, y = r.top - st.top + li.dataset.y * r.height;
        const ul = li.parentElement, lx = ul.offsetLeft - 14, ly = ul.offsetTop - ul.offsetHeight / 2 + li.offsetTop + 11;
        const kx = Math.max(x + 20, Math.min(lx - 30, r.right - st.left + 12));
        lines[i][0].setAttribute('d', `M${x} ${y} L${kx} ${ly} L${lx} ${ly}`);
        lines[i][1].setAttribute('cx', x); lines[i][1].setAttribute('cy', y);
      });
    };
    scenes.apart = (p) => {
      drawFrame(cv, io(seg(p, .05, .52)) * (COUNT - 1));
      const n = Math.round(seg(p, .5, .93) * 8);
      items.forEach((li, i) => { const on = i < n; li.classList.toggle('on', on); li.classList.toggle('now', i === n - 1); lines[i].forEach((e) => e.classList.toggle('on', on)); });
      num.textContent = n;
      dot.style.opacity = n ? 1 : 0;
      if (n) { dot.style.left = items[n - 1].dataset.x * 100 + '%'; dot.style.top = items[n - 1].dataset.y * 100 + '%'; }
    };
  }

  { // 5 the same frames in reverse
    const s = scene('together'), cv = $('canvas', s), rig = $('.rig', s), [a, b] = $$('.split span', s);
    scenes.together = (p) => {
      drawFrame(cv, (1 - io(seg(p, .05, .62))) * (COUNT - 1));
      const z = 1 + (phone.matches ? .12 : .45) * io(seg(p, .45, .8));
      rig.style.transform = `translate(-50%, -50%) scale(${z})`;
      const t = out(seg(p, .52, .8));
      a.style.transform = `translateX(${(1 - t) * -110}%)`;
      b.style.transform = `translateX(${(1 - t) * 110}%)`;
    };
  }

  { // 6 weight counts down
    const n = $('.num', scene('weight'));
    scenes.weight = (p) => { n.textContent = Math.round(260 - 62 * out(seg(p, .15, .42))); };
  }

  { // 7 Run / lighter, then the x-ray lens
    const s = scene('look'), st = $('.stage', s), [a, b] = $$('.claim span', s), shoe = $('.look-shoe', s), lens = $('.lens', s), hint = $('.look-hint', s);
    let mouse = null;
    st.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = st.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; wake(); } });
    st.addEventListener('pointerleave', () => { mouse = null; wake(); });
    scenes.look = (p) => {
      const t = out(seg(p, 0, .34));
      a.style.transform = `translateX(${(1 - t) * -70}vw)`;
      b.style.transform = `translateX(${(1 - t) * 70}vw)`;
      shoe.style.transform = `translate(-50%, calc(-50% + ${(1 - t) * 40 * H() / 100}px))`;
      const show = seg(p, .38, .48);
      lens.style.opacity = show; hint.style.opacity = show;
      // without a mouse the lens sweeps heel to toe with the scroll
      const q = seg(p, .42, .97), w = shoe.offsetWidth, x = innerWidth / 2 + (q - .5) * w * .95, y = st.offsetHeight / 2 + Math.sin(q * Math.PI * 2) * w * .05;
      const [lx, ly] = mouse && show > .5 ? mouse : [x, y];
      lens.style.transform = `translate(${lx}px, ${ly}px)`;
    };
  }

  { // 8 STRIDE letters settle into line
    const L = $$('.stride span', scene('stride'));
    const off = [[-40, 120], [60, -90], [-90, 190], [30, 240], [-60, 100], [80, 200]];
    scenes.stride = (p) => { const g = 1 - out(seg(p, .08, .42)); L.forEach((e, i) => { e.style.transform = `translate(${off[i][0] * g}px, ${off[i][1] * g}px)`; }); };
  }

  { // 9 price rolls into place
    const R = $$('.reel');
    R.forEach((r) => { r.innerHTML = `<i aria-hidden="true">${[...Array(10).keys()].map((k) => `<b>${k}</b>`).join('')}</i>`; });
    scenes.price = (p) => R.forEach((r, i) => { const on = p > .3; r.firstChild.style.transitionDelay = i * 90 + 'ms'; r.firstChild.style.transform = `translateY(${-(on ? +r.dataset.n : (i * 3 + 6) % 10) * 10}%)`; });
  }

  { // 11 footer outline
    const lines = $$('.foot-outline path');
    scenes.foot = (p) => lines.forEach((e, i) => { e.style.strokeDashoffset = 1 - seg(p, .1 + i * .08, .5); });
  }

  /* ---------- Loop ---------- */
  const tracked = $$('[data-scene]').map((el) => ({ el, fn: scenes[el.dataset.scene], pin: el.classList.contains('pin'), p: null }));
  const drifts = $$('[data-drift]').map((el) => ({ el, k: +el.dataset.drift }));
  const toned = $$('[data-tone]:not(.bar)');
  const bar = $('.bar'), prog = $('.progress i');
  let raf = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0;
    checkFrame();
    const vh = H();
    let moving = false;
    for (const t of tracked) {
      const r = t.el.getBoundingClientRect();
      let goal;
      if (still) goal = 1;
      else if (t.pin) goal = cl(-r.top / Math.max(1, r.height - vh));
      else goal = cl((vh - r.top) / (vh + r.height));
      const near = r.bottom > -vh && r.top < vh * 2;
      if (t.p === null || !near) t.p = goal; else t.p += (goal - t.p) * .22;
      if (Math.abs(goal - t.p) < .0004) t.p = goal; else moving = true;
      if (near || t.done !== t.p) t.fn(t.p);
      t.done = t.p;
    }
    if (!still) for (const d of drifts) {
      const r = d.el.parentElement.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) d.el.style.translate = `0 ${(r.top + r.height / 2 - vh / 2) * d.k}px`;
    }
    const max = document.documentElement.scrollHeight - vh;
    prog.style.transform = `scaleX(${cl(scrollY / max)})`;
    const under = toned.find((e) => { const r = e.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
    if (under) bar.dataset.tone = under.dataset.tone;
    if (moving) wake();
  }
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { scenes.apartLayout(); wake(); });
  document.fonts.ready.then(() => { scenes.apartLayout(); wake(); });
  scenes.apartLayout();
  for (let i = 0; i < 4; i++) load();
  wake();

  /* ---------- Stores: PLACEHOLDERS, replace with real ones ---------- */
  const STORES = [
    ['New York', 'Store name', 'Street address, New York'],
    ['New York', 'Store name', 'Street address, Brooklyn'],
    ['Los Angeles', 'Store name', 'Street address, Los Angeles'],
    ['London', 'Store name', 'Street address, London'],
    ['Tel Aviv', 'Store name', 'Street address, Tel Aviv'],
    ['Tel Aviv', 'Store name', 'Street address, Jaffa'],
  ];
  const list = $('.store-list'), filters = $('.filters');
  list.innerHTML = STORES.map(([c, n, a]) => `<li data-city="${c}"><span class="tag">Sample store</span><h3>${n}</h3><p>${a}</p></li>`).join('');
  ['All', ...new Set(STORES.map((s) => s[0]))].forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pill'; b.textContent = c; b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', x === b));
      $$('li', list).forEach((li) => { li.hidden = c !== 'All' && li.dataset.city !== c; });
      wake();
    };
    filters.append(b);
  });
  $('#shop').onclick = () => { $('#shop-msg').textContent = 'This is a concept site, so the online shop is not connected yet.'; };
})();
