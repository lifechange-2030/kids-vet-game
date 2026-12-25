// 빵집 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
const BASES = [{ name: '동그란 빵', T: 4.6 }, { name: '도넛', T: 3.6 }, { name: '컵케이크', T: 5.8 }, { name: '크루아상', T: 6.8 }];
const TARGETS = [.35, .6, .85];          // 크림 선: 조금, 중간, 가득
const CREAM_RATE = .42;                  // 1초 동안 차는 크림
const UPGRADES = { oven: [90, 200], plate: [120], care: [60, 120, 200], golden: [60, 120, 200] };
const freshUp = () => ({ oven: 0, plate: 0, care: 0, golden: 0 });

// gap: 손님 간격(초), wait: 기다리는 시간(초), max: 동시에 서는 손님, goal: 목표 금액
const DAYS = [
  { name: '첫 손님', time: 60, bases: 1, creams: 2, tops: 0, gap: 9, wait: 60, max: 2, goal: 45, hint: '반죽을 톡! 황금색일 때 꺼내요' },
  { name: '도넛 데이', time: 70, bases: 2, creams: 2, tops: 2, gap: 8.5, wait: 60, max: 2, goal: 70, hint: '토핑 개수도 똑같이!' },
  { name: '고양이 도둑', time: 75, bases: 3, creams: 3, tops: 2, cat: 22, gap: 8.5, wait: 60, max: 2, goal: 80, hint: '고양이가 오면 톡! 쫓아내요' },
  { name: '삼촌 결혼식', tower: 7, speed: .8, hint: '딱 맞을 때 톡! 케이크를 쌓아요' },
  { name: '성급한 아침', time: 80, bases: 4, creams: 3, tops: 2, cat: 24, rush: .2, gap: 8, wait: 58, max: 3, goal: 95, hint: '빨간 손님은 급해요!' },
  { name: '배고픈 친구들', time: 85, bases: 4, creams: 3, tops: 3, cat: 24, rush: .15, twin: .3, gap: 8.5, wait: 58, max: 3, goal: 115, hint: '두 개 시키는 손님이 와요' },
  { name: '평론가의 방문', time: 85, bases: 4, creams: 3, tops: 4, cat: 22, rush: .15, twin: .2, critic: .18, gap: 8, wait: 56, max: 3, goal: 125, hint: '별 안경 평론가는 완벽한 빵만!' },
  { name: '임금님 생일', tower: 9, speed: .9, hint: '더 높이! 더 빨리!' },
  { name: '점심 총출동', time: 90, bases: 4, creams: 3, tops: 4, cat: 20, rush: .2, twin: .25, critic: .15, gap: 7.2, wait: 54, max: 3, goal: 150, hint: '피버를 노려요!' },
  { name: '빵 축제', time: 100, bases: 4, creams: 3, tops: 4, cat: 20, rush: .2, twin: .3, critic: .2, gap: 6.8, wait: 54, max: 3, goal: 175, hint: '오늘은 축제! 온 동네가 와요' }
];
function dayOf(n) {
  if (n <= DAYS.length) return DAYS[n - 1];
  const k = n - DAYS.length;
  if (k % 4 === 0) return { name: `특별 케이크 ${k / 4}`, tower: Math.min(15, 9 + k / 4), speed: Math.min(1.3, .9 + k * .015), hint: '기록에 도전!' };
  return { ...DAYS[9], name: `끝없는 영업 ${k}`, gap: Math.max(5, 6.8 - k * .08), wait: Math.max(36, 54 - k * .6), goal: 175 + Math.min(125, k * 6), hint: '끝없는 영업 시작!' };
}

// ── 영업 ──
// ease: 같은 날 진 횟수. 질 때마다 목표가 낮아진다
function newDay(n, up = freshUp(), rng = Math.random, ease = 0) {
  const c = dayOf(n);
  return { n, cfg: { ...c, goal: Math.round(c.goal * (1 - Math.min(3, ease) * .15)) }, up, rng, t: 0, left: dayOf(n).time, money: 0, combo: 0, best: 0, fever: 0, feverT: 0, sold: 0, perfect: 0, lost: 0,
    ovens: Array.from({ length: 2 + up.oven }, () => null), plates: Array.from({ length: 2 + up.plate }, () => null), sel: 0, piping: null,
    seats: Array.from({ length: 4 }, () => null), nextT: .6, cat: null, catT: dayOf(n).cat || 1e9, ev: [], end: null };
}
const zone = s => { const w = s.up.golden * .035 + (s.feverT > 0 ? .1 : 0); return { ok: .75, lo: .9 - w, hi: 1.7 + w, dark: 2.5 + w }; };
function bakeOf(s, o) { const r = o.t / BASES[o.base].T, z = zone(s); return r < z.ok ? 'raw' : r < z.lo ? 'ok' : r <= z.hi ? 'gold' : r < z.dark ? 'dark' : 'burnt'; }
const pick = (s, a) => a[Math.floor(s.rng() * a.length)];

function makeOrder(s) {
  const c = s.cfg, base = Math.floor(s.rng() * c.bases), tops = [0, 0, 0, 0];
  let n = c.tops ? Math.floor(s.rng() * (c.tops > 2 ? 4 : 3)) : 0;
  const kinds = [Math.floor(s.rng() * (c.tops || 1)), Math.floor(s.rng() * (c.tops || 1))];
  while (n-- > 0) tops[pick(s, kinds)]++;
  const plain = c.tops > 0 && tops.some(v => v) && s.rng() < .15;
  return { base, cream: plain ? -1 : Math.floor(s.rng() * c.creams), target: pick(s, TARGETS), tops };
}
const priceOf = o => 9 + BASES[o.base].T * .8 + (o.cream >= 0 ? 4 : 0) + o.tops.reduce((a, b) => a + b) * 2;

function putDough(s, base) {
  const i = s.ovens.indexOf(null);
  if (i < 0 || base >= s.cfg.bases) { s.ev.push({ k: 'full' }); return false; }
  s.ovens[i] = { base, t: 0 }; s.ev.push({ k: 'dough', i, base }); return true;
}
function tapOven(s, i) {
  const o = s.ovens[i]; if (!o) return false;
  const b = bakeOf(s, o);
  if (b === 'raw') { s.ev.push({ k: 'raw', i }); return false; }
  if (b === 'burnt') { s.ovens[i] = null; s.money = Math.max(0, s.money - 3); s.combo = 0; s.ev.push({ k: 'burnt', i }); return false; }
  const p = s.plates.indexOf(null);
  if (p < 0) { s.ev.push({ k: 'noplate' }); return false; }
  s.plates[p] = { base: o.base, bake: b, cream: -1, level: 0, tops: [0, 0, 0, 0] }; s.ovens[i] = null;
  if (!s.piping) s.sel = p;
  s.ev.push({ k: 'take', i, p, bake: b }); return true;
}
function selectPlate(s, i) { if (!s.plates[i]) return false; creamStop(s); s.sel = i; s.ev.push({ k: 'sel' }); return true; }
function creamStart(s, c) {
  const d = s.plates[s.sel];
  if (!d || c >= s.cfg.creams) { s.ev.push({ k: 'full' }); return false; }
  if (d.cream >= 0 && d.cream !== c) { s.ev.push({ k: 'mixed' }); return false; } // 다른 맛은 섞지 못한다
  d.cream = c; s.piping = c; return true;
}
function creamStop(s) { if (s.piping === null) return; s.piping = null; s.ev.push({ k: 'piped', p: s.sel }); }
function addTop(s, k) {
  const d = s.plates[s.sel];
  if (!d || k >= s.cfg.tops || d.tops.reduce((a, b) => a + b) >= 4) { s.ev.push({ k: 'full' }); return false; }
  d.tops[k]++; s.ev.push({ k: 'top', p: s.sel, top: k }); return true;
}
function trash(s) { if (!s.plates[s.sel]) return false; creamStop(s); s.plates[s.sel] = null; reselect(s); s.ev.push({ k: 'trash' }); return true; }
function reselect(s) { if (!s.plates[s.sel]) { const i = s.plates.findIndex(Boolean); if (i >= 0) s.sel = i; } }

const matches = (d, o) => d.base === o.base && d.cream === o.cream && d.tops.every((v, i) => v === o.tops[i]);
// 크림이 선에 얼마나 가까운가
function creamQ(d, o) { if (o.cream < 0) return 1; const e = Math.abs(d.level - o.target); return e <= .1 ? 1 : e <= .2 ? .6 : .2; }
function serve(s, i) {
  const c = s.seats[i], d = s.plates[s.sel];
  if (!c || c.gone || !d) return false;
  creamStop(s);
  const o = c.orders[0], qb = { gold: 1, ok: .6, dark: .5 }[d.bake], qc = creamQ(d, o), q = (qb + qc) / 2;
  if (!matches(d, o) || c.type === 'critic' && q < .7) {
    c.left -= c.wait * .05; s.combo = 0; s.ev.push({ k: 'wrong', i, critic: matches(d, o) }); return false;
  }
  const full = q === 1, m = { critic: 2.2, rush: 1.5 }[c.type] || 1;
  s.combo = full ? s.combo + 1 : q >= .75 ? s.combo : 0; s.best = Math.max(s.best, s.combo);
  const pay = Math.round(priceOf(o) * (.35 + .65 * q) * m * (1 + Math.min(10, s.combo) * .06) * (s.feverT > 0 ? 2 : 1) + (c.left / c.wait > .5 ? 3 : 0));
  s.money += pay; s.sold++; if (full) s.perfect++;
  if (s.feverT <= 0) { s.fever = Math.min(100, s.fever + (full ? 24 : 6)); if (s.fever >= 100) { s.fever = 0; s.feverT = 9; s.ev.push({ k: 'fever' }); } }
  s.plates[s.sel] = null; reselect(s);
  s.ev.push({ k: 'sold', i, pay, full, qb, qc, combo: s.combo });
  c.orders.shift();
  if (!c.orders.length) { c.gone = .7; c.happy = true; } else c.left = Math.min(c.wait, c.left + c.wait * .35);
  return true;
}
function shoo(s) { if (!s.cat || s.cat.run) return false; s.cat.run = .8; s.money += 2; s.ev.push({ k: 'shoo' }); return true; }

function step(s, dt) {
  if (s.end) return;
  s.t += dt; s.left -= dt;
  if (s.feverT > 0) { s.feverT -= dt; if (s.feverT <= 0) s.ev.push({ k: 'cool' }); }
  s.ovens.forEach((o, i) => { if (!o) return; const a = bakeOf(s, o); o.t += dt; const b = bakeOf(s, o); if (a !== b) s.ev.push({ k: b, i, auto: true }); });
  if (s.piping !== null) {
    const d = s.plates[s.sel]; d.level += CREAM_RATE * dt;
    if (d.level > 1.08) { d.level = 1.08; s.ev.push({ k: 'over', p: s.sel }); creamStop(s); }
  }
  // 손님: 문 닫기 직전에는 새로 오지 않는다. 아무도 없으면 바로 온다
  s.nextT -= dt;
  const here = s.seats.filter(c => c && !c.gone).length;
  if (!here && s.nextT > .8) s.nextT = .8;
  if (s.nextT <= 0 && s.left > 9 && here < s.cfg.max) {
    const free = s.seats.map((c, i) => c ? -1 : i).filter(i => i >= 0 && i < Math.max(3, s.cfg.max));
    if (free.length) {
      const r = s.rng(), c = s.cfg, a = c.critic || 0, b = a + (c.rush || 0), t = b + (c.twin || 0), type = r < a ? 'critic' : r < b ? 'rush' : r < t ? 'twin' : 'normal';
      const wait = c.wait * { critic: 1.2, rush: .62, twin: 1.35, normal: 1 }[type] * (1 + s.up.care * .14), i = pick(s, free);
      s.seats[i] = { type, wait, left: wait, look: pick(s, [0, 1, 2, 3, 4, 5].filter(k => !s.seats.some(q => q && q.look === k))), orders: type === 'twin' ? [makeOrder(s), makeOrder(s)] : [makeOrder(s)], in: 0 };
      s.nextT = c.gap * (.75 + s.rng() * .5); s.ev.push({ k: 'enter', i, type });
    }
  }
  s.seats.forEach((c, i) => {
    if (!c) return;
    c.in = Math.min(1, c.in + dt * 3);
    if (c.gone) { c.gone -= dt; if (c.gone <= 0) s.seats[i] = null; return; }
    if (s.feverT <= 0) c.left -= dt;
    if (c.left <= 0) { c.gone = .7; s.lost++; s.combo = 0; s.ev.push({ k: 'leave', i }); }
  });
  // 고양이: 접시의 빵을 노린다
  s.catT -= dt;
  if (!s.cat && s.catT <= 0) { const t = s.plates.findIndex(Boolean); if (t >= 0) { s.cat = { p: t, t: 0, T: 5 }; s.catT = s.cfg.cat * (.8 + s.rng() * .5); s.ev.push({ k: 'cat' }); } }
  if (s.cat) {
    const c = s.cat;
    if (c.run) { c.run -= dt; if (c.run <= 0) s.cat = null; }
    else { c.t += dt; if (c.t >= c.T) { if (s.plates[c.p]) { if (s.sel === c.p) creamStop(s); c.loot = s.plates[c.p]; s.plates[c.p] = null; reselect(s); s.ev.push({ k: 'steal' }); } c.run = .8; } }
  }
  if (s.left <= 0 || s.left < 9 && !s.seats.some(Boolean)) { creamStop(s); s.end = s.money >= s.cfg.goal ? 'win' : 'lose'; s.ev.push({ k: 'close' }); }
}
const STAR = [1, 1.7, 2.6]; // 별을 받는 금액 (목표의 몇 배)
const starsOf = s => s.money < s.cfg.goal ? 0 : 1 + (s.money >= s.cfg.goal * STAR[1]) + (s.money >= s.cfg.goal * STAR[2]);

// ── 케이크 쌓기 ──
function newTower(n) { const c = dayOf(n); return { n, cfg: c, layers: [{ x: 600, w: 380 }], w: 380, t: 0, x: 200, need: c.tower, speed: c.speed, perfect: 0, streak: 0, lives: 5, ev: [], end: null }; }
function stepTower(s, dt) { if (s.end) return; s.t += dt * (s.speed + (s.layers.length - 1) * .02); s.x = 600 + Math.sin(s.t) * 370; }
function drop(s) {
  if (s.end) return;
  const top = s.layers.at(-1), dx = s.x - top.x, over = s.w - Math.abs(dx);
  if (over < 24) { s.lives--; s.streak = 0; s.ev.push({ k: 'miss', x: s.x, w: s.w }); if (!s.lives) s.end = 'lose'; return; }
  if (Math.abs(dx) <= 26) { s.perfect++; s.streak++; s.w = Math.min(380, s.w + (s.streak >= 2 ? 24 : 0)); s.layers.push({ x: top.x, w: s.w }); s.ev.push({ k: 'neat', x: top.x, streak: s.streak }); }
  else { s.streak = 0; s.w = over; s.layers.push({ x: top.x + dx / 2, w: over }); s.ev.push({ k: 'cut', x: s.x + Math.sign(dx) * (over / 2 + Math.abs(dx) / 2), w: Math.abs(dx) }); }
  if (s.layers.length > s.need) s.end = 'win';
}
const towerStars = s => s.end !== 'win' ? 0 : 1 + (s.w >= 110) + (s.perfect >= Math.ceil(s.need * .4));
const towerPay = s => 30 + s.perfect * 6 + Math.round(s.w / 8);
if (typeof module !== 'undefined') module.exports = { BASES, DAYS, UPGRADES, freshUp, dayOf, newDay, bakeOf, putDough, tapOven, selectPlate, creamStart, creamStop, addTop, trash, serve, shoo, step, starsOf, matches, creamQ, newTower, stepTower, drop, towerStars, CREAM_RATE };
