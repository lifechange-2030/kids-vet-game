// 새 게임 네 편이 함께 쓰는 진행 규칙 (하루, 의뢰, 놀이 순서, 점수. 그림과 소리 없음)
// 놀이 화면 좌표는 가운데가 (0,0), 가로 ±600, 세로 ±345이고 중요한 것은 ±540, -240~290 안에 둔다
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
function pick(r, a) { return a[Math.floor(r() * a.length)]; }
function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function slow(t, free, span) { return Math.max(0, t - free) / span; } // free초까지는 감점 없음

// D: { UPGRADES, ROUNDS, DAYS, PLAYS, more(끝없는 판 이름), moreTime, endless(끝없는 판의 의뢰를 직접 고를 때) }
function makeCore(D) {
  const { DAYS, PLAYS, ROUNDS, UPGRADES } = D, freshUp = () => Object.fromEntries(Object.keys(UPGRADES).map(k => [k, 0]));
  function dayOf(n) {
    if (n <= DAYS.length) return DAYS[n - 1];
    const k = n - DAYS.length, ids = Object.keys(ROUNDS), ps = Object.keys(PLAYS);
    return { ...DAYS[DAYS.length - 1], name: `${D.more} ${k}`, time: D.moreTime, need: 5, v: Math.min(2.3, DAYS[DAYS.length - 1].v + k * .03), list: D.endless ? D.endless(k) : [0, 1, 2].map(i => [ids[(k + i * 3) % ids.length], ps[(k + i * 2) % ps.length], ps[(k + i * 2 + 1) % ps.length]]), hint: '오늘도 신나게!' };
  }
  function newDay(n, up = freshUp(), rng = Math.random, ease = 0) { // ease: 같은 날 진 횟수. 질 때마다 쉬워진다
    const c = dayOf(n), e = Math.min(3, ease), s = { n, up, rng, cfg: { ...c, need: Math.max(c.list.length + 1, c.need - e), time: Math.round(c.time * (1 + e * .15)), v: c.v * (1 - e * .08) }, t: 0, hearts: 0, served: 0, money: 0, hold: null, ev: [], end: null, met: [] };
    s.left = s.cfg.time; newRound(s); return s;
  }
  function newRound(s) { const [id, ...steps] = s.cfg.list[s.served]; s.id = id; s.round = ROUNDS[id]; s.steps = steps; s.si = 0; s.marks = []; s.keep = {}; s.phase = 'hello'; s.at = 1.9; s.now = { k: 'none', t: 0, bad: 0 }; s.ev.push({ k: 'enter' }); }
  function openPlay(s) { const k = s.steps[s.si]; s.hold = null; s.phase = 'work'; s.now = { k, t: 0, bad: 0 }; PLAYS[k].open(s, s.now, s.cfg.v, s.rng); s.ev.push({ k: 'open' }); }
  const grade = v => v >= .85 ? 3 : v >= .5 ? 2 : 1;
  function done(s, v) {
    if (s.phase !== 'work') return; v = clamp(v - s.now.bad, .1, 1); s.marks.push(v); s.hold = null; s.ev.push({ k: 'game', g: grade(v) });
    if (++s.si < s.steps.length) { s.phase = 'gap'; s.at = .9; return; }
    const h = grade(s.marks.reduce((a, b) => a + b) / s.marks.length); s.hearts += h; s.served++; s.money += 10 + h * 8; s.phase = 'bye'; s.at = 3; s.got = h; s.met.push(s.id); s.ev.push({ k: 'cured', h });
  }
  const can = s => s.phase === 'work' && !s.end;
  function down(s, x, y) { if (!can(s)) return; s.hold = { x, y, x0: x, y0: y }; const f = PLAYS[s.now.k]; if (f.down) f.down(s, s.now, x, y); if (s.hold && f.move) f.move(s, s.now, x, y); }
  function move(s, x, y) { if (!s.hold || !can(s)) return; s.hold.x = x; s.hold.y = y; const f = PLAYS[s.now.k]; if (f.move) f.move(s, s.now, x, y); }
  function up(s) { const h = s.hold; s.hold = null; if (h && can(s) && PLAYS[s.now.k].up) PLAYS[s.now.k].up(s, s.now, h); }
  function step(s, dt) {
    if (s.end) return; s.t += dt;
    if (s.phase !== 'work') { s.at -= dt; if (s.at > 0) return; if (s.phase !== 'bye') return openPlay(s); if (s.served >= s.cfg.list.length) s.end = s.hearts >= s.cfg.need ? 'win' : 'lose'; else newRound(s); return; }
    s.left -= dt; s.now.t += dt; const f = PLAYS[s.now.k]; if (f.step) f.step(s, s.now, dt);
    if (s.left <= 0 && s.phase === 'work') s.end = s.hearts >= s.cfg.need ? 'win' : 'lose';
  }
  const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.hearts >= Math.ceil(s.cfg.list.length * 2.3)) + (s.hearts >= s.cfg.list.length * 3), payOf = s => s.money + starsOf(s) * 10;
  const firstDay = {}; DAYS.forEach((d, i) => d.list.forEach(([, ...p]) => p.forEach(k => firstDay[k] = firstDay[k] || i + 1)));
  return { ...D, freshUp, dayOf, newDay, done, down, move, up, step, starsOf, payOf, seeded, firstDay };
}
// 카드를 오른쪽(맞음)이나 왼쪽(아님)으로 미는 놀이. make(s, v, r)는 { yes: 참거짓, ... } 카드 목록을 돌려준다
function swipePlay(done, make, extra) {
  const judge = (s, p, yes) => { const c = p.cards[p.i]; p.fly = { c, d: yes ? 1 : -1 }; p.gap = .45; p.dx = 0; if (c.yes === yes) s.ev.push({ k: 'ok', x: yes ? 300 : -300, y: -60, s: c.yes ? extra.good : extra.bad }); else { p.wrong++; s.ev.push({ k: 'no', x: 0, y: -170, s: c.why || extra.oops }); } p.i++; };
  return { ...extra, open(s, p, v, r) { p.cards = make(s, v, r); p.i = 0; p.dx = 0; p.gap = 0; p.wrong = 0; if (extra.onCard) extra.onCard(s, p); },
    down(s, p, x, y) { if (p.gap <= 0 && Math.abs(x) > 370) { s.hold = null; judge(s, p, x > 0); } },
    move(s, p, x) { if (p.gap <= 0 && s.hold) p.dx = x - s.hold.x0; }, up(s, p) { if (p.gap > 0) return; if (Math.abs(p.dx) > 90) judge(s, p, p.dx > 0); p.dx = 0; },
    step(s, p, dt) { if (p.gap > 0 && (p.gap -= dt) <= 0) { p.fly = null; s.hold = null; if (p.i >= p.cards.length) done(s, 1 - p.wrong / p.cards.length * 1.5 - slow(p.t, p.cards.length * 4, 60)); else if (extra.onCard) extra.onCard(s, p); } } };
}
if (typeof module !== 'undefined') module.exports = { seeded, clamp, dist, pick, shuffle, slow, makeCore, swipePlay };
