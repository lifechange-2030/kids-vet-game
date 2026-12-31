// 마술사 게임의 규칙 (컵 속 공, 카드 바꿔치기, 토끼 꺼내기, 상자 탈출, 지팡이 마술)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { eye: [60, 120, 200], glove: [60, 120, 200], wand: [60, 120] }, CHEER = '와, 진짜 마술이다!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  street: { say: '공이 어디로 갔는지 맞혀 볼래요!', e: '🎪', name: '거리 공연', look: 4, bg: '#ffe0a8', care: ['cups', 'cards'], main: 'cups' }, party: { say: '모자에서 토끼가 나온대요!', e: '🎂', name: '생일잔치', look: 0, bg: '#ffd3e2', care: ['rabbit', 'wand'], main: 'rabbit' },
  cafe: { say: '카드 마술이 보고 싶어요', e: '🃏', name: '카드 마술', look: 1, bg: '#cfe9ff', care: ['cups', 'cards'], main: 'cards' }, stage: { say: '잠긴 상자에서 탈출한대요!', e: '🔐', name: '탈출 마술', look: 5, bg: '#d9d3ff', care: ['lock', 'wand'], main: 'lock' },
  wish: { say: '지팡이로 선물을 만들어 줘요', e: '🎁', name: '소원 선물', look: 2, bg: '#d4f3d0', care: ['rabbit', 'wand'], main: 'wand' }, school: { say: '학교에서 마술 잔치를 해요!', e: '🏫', name: '학교 잔치', look: 4, bg: '#ffe9b8', care: ['cups', 'rabbit'], main: 'rabbit' },
  tv: { say: '카드가 눈앞에서 바뀐다면서요?', e: '📺', name: '방송 출연', look: 1, bg: '#c9eef0', care: ['cards', 'lock'], main: 'cards' }, final: { say: '가장 큰 마술을 보여 줘요!', e: '👑', name: '왕의 무대', look: 0, bg: '#ffcfa8', care: ['rabbit', 'lock', 'wand'], main: 'lock' }
};
const DAYS = [
  { name: '첫 무대', time: 110, need: 4, v: 1, list: [['street', 'cups'], ['party', 'rabbit']], hint: '공이 든 컵을 눈으로 따라가요' },
  { name: '카드 마술', time: 110, need: 4, v: 1.1, list: [['cafe', 'cards'], ['wish', 'wand']], hint: '관객이 딴 데를 볼 때!' },
  { name: '탈출 마술', time: 125, need: 4, v: 1.2, list: [['stage', 'lock'], ['street', 'cups', 'cards']], hint: '다이얼을 빙글빙글' },
  { name: '생일잔치', time: 125, need: 4, v: 1.3, list: [['party', 'rabbit', 'wand'], ['cafe', 'cards']], hint: '선인장은 당기지 마요' },
  { name: '학교 잔치', time: 170, need: 6, v: 1.42, list: [['school', 'cups', 'rabbit'], ['tv', 'cards'], ['stage', 'lock']], hint: '손이 점점 빨라져요' },
  { name: '컵이 네 개!', time: 175, need: 6, v: 1.55, list: [['street', 'cups', 'cards'], ['wish', 'wand'], ['party', 'rabbit']], hint: '이제 컵이 네 개예요' },
  { name: '방송 출연', time: 175, need: 6, v: 1.68, list: [['tv', 'cards', 'lock'], ['school', 'rabbit'], ['wish', 'wand']], hint: '카메라가 보고 있어요' },
  { name: '힘센 토끼', time: 185, need: 6, v: 1.8, list: [['party', 'rabbit', 'wand'], ['street', 'cups'], ['stage', 'lock']], hint: '큰 토끼는 두 번 당겨요' },
  { name: '바쁜 주말', time: 195, need: 6, v: 1.9, list: [['cafe', 'cups', 'cards'], ['wish', 'rabbit', 'wand'], ['stage', 'lock']], hint: '모두 빨라졌어요' },
  { name: '왕의 무대', time: 250, need: 7, v: 2, list: [['final', 'rabbit', 'lock', 'wand'], ['tv', 'cards'], ['school', 'cups', 'rabbit']], hint: '온 나라가 보고 있어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const HATS = [-440, -220, 0, 220, 440], CARDX = i => -500 + i * 100, CARDY = 90, DIAL = { x: 0, y: 70, r: 185 };
const SHAPES = [['⭐', [[0, -190], [118, 160], [-190, -55], [190, -55], [-118, 160], [0, -190]]], ['🎁', [[-150, -110], [150, -110], [150, 150], [-150, 150], [-150, -110]]], ['💎', [[-170, -60], [-80, -160], [80, -160], [170, -60], [0, 170], [-170, -60]]], ['⚡', [[70, -190], [-110, 30], [60, 10], [-70, 190]]], ['🏠', [[-150, 160], [-150, -30], [0, -180], [150, -30], [150, 160], [-150, 160]]], ['👑', [[-180, 130], [-190, -110], [-80, 10], [0, -150], [80, 10], [190, -110], [180, 130]]], ['🦋', [[0, 0], [-180, -140], [-160, 130], [0, 0], [180, -140], [160, 130], [0, 0]]], ['🍦', [[-120, -40], [-90, -170], [90, -170], [120, -40], [0, 190], [-120, -40]]]];
const PLAYS = {
  cups: { icon: '🥤', tell: '공이 든 컵을 눈으로 따라가서 톡!',
    open(s, p, v) { p.n = v > 1.5 ? 4 : 3; p.R = 4; p.r = 0; p.hit = 0; this.deal(s, p); },
    deal(s, p) { p.c = Array.from({ length: p.n }, (_, i) => ({ at: i, x: 0, y: 0, z: 0 })); p.ball = Math.floor(s.rng() * p.n); p.st = 'show'; p.u = 1.5; p.k = 'cups'; p.left = 3 + p.r + Math.round(s.cfg.v * 1.4); p.sw = null; p.last = null; this.put(p); },
    X: (p, i) => (i - (p.n - 1) / 2) * (p.n > 3 ? 245 : 290), put(p) { for (const c of p.c) { c.x = this.X(p, c.at); c.y = 0; } },
    down(s, p, x, y) { if (p.st !== 'pick') return; const c = p.c.find(c => Math.abs(c.x - x) < 115 && Math.abs(y - 60) < 170); if (!c) return; p.pick = p.c.indexOf(c); p.st = 'open'; p.u = 1.2; if (p.pick === p.ball) { p.hit++; ok(s, c.x, 60, '찾았다!'); } else no(s, c.x, 60, '여기가 아니에요'); },
    step(s, p, dt) { const v = s.cfg.v; if (p.st === 'show') { if ((p.u -= dt) <= 0) p.st = 'mix'; return; } if (p.st === 'open') { if ((p.u -= dt) > 0) return; if (++p.r >= p.R) return G.done(s, .1 + p.hit / p.R * .95); return this.deal(s, p); } if (p.st !== 'mix') return;
      if (!p.sw) { if (p.left-- <= 0) { p.st = 'pick'; s.ev.push({ k: 'ask' }); return; } let a, b, q = 0; do { a = Math.floor(s.rng() * p.n); b = Math.floor(s.rng() * p.n); } while (a === b || q++ < 9 && p.last === [a, b].sort().join()); p.last = [a, b].sort().join(); p.sw = { a: p.c.find(c => c.at === a), b: p.c.find(c => c.at === b), u: 0 }; s.ev.push({ k: 'grab' }); }
      const w = p.sw, D = .74 - v * .165 - p.r * .02 + s.up.eye * .03, A = this.X(p, w.a.at), B = this.X(p, w.b.at); w.u += dt / D; const u = Math.min(1, w.u), e = u * u * (3 - 2 * u); w.a.x = A + (B - A) * e; w.b.x = B + (A - B) * e; w.a.y = Math.sin(u * Math.PI) * 58; w.b.y = -Math.sin(u * Math.PI) * 58; if (u >= 1) { const t = w.a.at; w.a.at = w.b.at; w.b.at = t; p.sw = null; this.put(p); } } },
  cards: { icon: '🃏', tell: '관객이 비둘기를 볼 때 카드를 아래로 쓱! 빼요',
    open(s, p) { p.n = 11; p.c = Array.from({ length: p.n }, (_, i) => ({ i, off: 0 })); p.st = 'away'; p.u = 2.4; p.got = 0; p.oops = 0; p.g = null; p.gy = 0; p.side = 1; },
    down(s, p, x, y) { const c = p.c.find(c => !c.off && Math.abs(CARDX(c.i) - x) < 52 && Math.abs(y - CARDY) < 95); p.g = c || null; p.gy = 0; p.y0 = y; if (c && p.st === 'see') this.caught(s, p); },
    move(s, p, x, y) { if (!p.g) return; p.gy = clamp(y - p.y0, 0, 160); if (p.gy > 6 && p.st === 'see') return this.caught(s, p); if (p.gy > 112) { const c = p.g; c.off = .01; p.g = null; p.got++; ok(s, CARDX(c.i), CARDY + 60); } }, up(s, p) { p.g = null; p.gy = 0; },
    caught(s, p) { const c = p.g; p.g = null; p.gy = 0; p.oops++; s.hold = null; no(s, CARDX(c.i), CARDY, '들켰다!'); },
    step(s, p, dt) { const v = s.cfg.v; for (const c of p.c) if (c.off) c.off += dt; if ((p.u -= dt) <= 0) { if (p.st === 'away') { p.st = 'turn'; p.u = .92 - v * .2 + s.up.glove * .06; s.ev.push({ k: 'ask' }); } else if (p.st === 'turn') { p.st = 'see'; p.u = 1.1 + s.rng() * .7; if (p.g && p.gy > 6) this.caught(s, p); } else { p.st = 'away'; p.side = -p.side; p.u = 2.05 - v * .45 + s.rng() * .9; } } if (p.got >= p.n) G.done(s, 1.05 - p.oops * .12 - slow(p.t, 19, 40)); else if (p.t > 50) G.done(s, p.got / p.n * .7); } },
  rabbit: { icon: '🐰', tell: '토끼 귀가 나오면 잡고 위로 쑥! 선인장은 안 돼요',
    open(s, p) { p.n = 16; p.i = 0; p.b = []; p.next = .3; p.hit = 0; p.tot = 0; p.wrong = 0; p.g = null; p.dy = 0; },
    down(s, p, x, y) { const b = p.b.filter(b => !b.off && b.u > .1 && Math.abs(HATS[b.at] - x) < 100 + s.up.glove * 5 && y > -110 && y < 260).sort((a, c) => Math.abs(HATS[a.at] - x) - Math.abs(HATS[c.at] - x))[0]; p.g = b || null; p.y0 = y; p.dy = 0; if (b) s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const b = p.g; if (!b || b.off) return; p.dy = clamp(p.y0 - y, 0, 170); if (p.dy < 115) return; const X = HATS[b.at]; p.dy = 0; p.g = null; if (b.bad) { b.off = .01; b.got = 1; p.wrong++; no(s, X, -40, '따가워!'); } else if (b.hp > 1) { b.hp--; b.u = .15; s.ev.push({ k: 'plus', x: X, y: -40, s: '한 번 더!' }); } else { b.off = .01; b.got = 1; p.hit++; ok(s, X, -60, p.hit % 4 ? '' : '깡충!'); } }, up(s, p) { p.g = null; p.dy = 0; },
    step(s, p, dt) { const v = s.cfg.v; if ((p.next -= dt) <= 0 && p.i < p.n) { const free = HATS.map((_, i) => i).filter(i => !p.b.some(b => b.at === i)); if (free.length) { p.next = 1.95 - v * .4; p.i++; const bad = p.i > 2 && s.rng() < .25; if (!bad) p.tot++; p.b.push({ at: pick(s.rng, free), bad, hp: !bad && v > 1.7 && s.rng() < .3 ? 2 : 1, u: 0, off: 0 }); } } for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.u += dt; if (b.u > 4.1 - v * .75 && p.g !== b) { b.off = .01; if (!b.bad) no(s, HATS[b.at], 40, '쏙 들어갔어요'); } } p.b = p.b.filter(b => b.off < .5); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.08 - p.wrong * .07); } },
  lock: { icon: '🔐', tell: '다이얼을 빙글 돌려 번호를 화살표에 맞춰요',
    open(s, p, v) { p.L = v > 1.6 ? 4 : 3; p.q = []; let a = 0; for (let i = 0; i < p.L * 3; i++) { let b; do b = Math.floor(s.rng() * 12); while (Math.min((b - a + 12) % 12, (a - b + 12) % 12) < 3); p.q.push(b); a = b; } p.i = 0; p.a = 0; p.w = 0; p.lim = 62 - v * 7; p.pop = 0; p.nt = 0; },
    down(s, p, x, y) { p.fa = Math.atan2(y - DIAL.y, x - DIAL.x); },
    move(s, p, x, y) { if (dist(x, y, DIAL.x, DIAL.y) < 40) { p.fa = Math.atan2(y - DIAL.y, x - DIAL.x); return; } const f = Math.atan2(y - DIAL.y, x - DIAL.x); let d = f - p.fa; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d; p.fa = f; const n = Math.round(p.a / (Math.PI / 6)); if (n !== p.nt) { p.nt = n; s.ev.push({ k: 'tick' }); } },
    off(p) { const d = p.a + p.q[p.i] * Math.PI / 6; return Math.atan2(Math.sin(d), Math.cos(d)); },
    step(s, p, dt) { p.pop = Math.max(0, p.pop - dt); if (p.i < p.q.length) { const near = Math.abs(this.off(p)) < .27 - s.cfg.v * .05 + s.up.glove * .02; p.w = near ? p.w + dt : 0; if (p.w > .32) { p.w = 0; p.i++; if (p.i % 3) s.ev.push({ k: 'plus', x: 0, y: -170, s: '찰칵!' }); else { p.pop = .6; ok(s, 0, -40, '자물쇠가 열렸다!'); } } } if (p.i >= p.q.length) G.done(s, 1.06 - slow(p.t, p.q.length * 2.5, 42)); else if (p.t > p.lim) { no(s, 0, -40, '막이 열려 버렸어요'); G.done(s, p.i / p.q.length * .8); } } },
  wand: { icon: '✨', tell: '손을 떼지 말고 별을 차례로 이어요. 연기는 피해요!',
    open(s, p, v) { p.n = v > 1.6 ? 7 : 6; p.q = shuffle(s.rng, SHAPES.map((_, i) => i)).slice(0, p.n); p.r = 0; p.i = 0; p.oops = 0; p.gap = 0; p.x = 0; p.y = 0; p.inv = 0; p.sm = v > 1.15 ? Array.from({ length: v > 1.6 ? 2 : 1 }, (_, i) => ({ a: i * 2.1 + 1, x: 0, y: 0 })) : []; },
    pts: p => SHAPES[p.q[p.r]][1].map(([x, y]) => [x * 1.05, y * 1.05 + 30]),
    move(s, p, x, y) { p.x = x; p.y = y; if (p.gap > 0 || p.r >= p.n) return; const P = this.pts(p), c = P[p.i]; if (c && dist(x, y, ...c) < 46 + s.up.wand * 8) { p.i++; s.ev.push({ k: 'pop', n: Math.min(p.i, 2) }); if (p.i >= P.length) { p.gap = .85; ok(s, 0, 0, '짠!'); } } }, up(s, p) { if (p.gap <= 0 && p.i > 0 && p.r < p.n) { p.i = Math.max(0, p.i - 1); } },
    step(s, p, dt) { const v = s.cfg.v; p.inv = Math.max(0, p.inv - dt); for (const [i, m] of p.sm.entries()) { m.a += dt * (.42 + v * .22) * (i % 2 ? -1 : 1); m.x = Math.cos(m.a) * (250 - i * 60); m.y = 30 + Math.sin(m.a * 1.6) * (150 - i * 20); if (s.hold && p.gap <= 0 && p.i > 0 && !p.inv && dist(m.x, m.y, p.x, p.y) < 52) { p.oops++; p.i = Math.max(0, p.i - 2); p.inv = 1.2; s.hold = null; no(s, m.x, m.y, '콜록콜록!'); } } if (p.gap > 0 && (p.gap -= dt) <= 0) { p.r++; p.i = 0; } if (p.r >= p.n) G.done(s, 1.06 - p.oops * .08 - slow(p.t, 5.4 * p.n, 45)); else if (p.t > 62) G.done(s, p.r / p.n * .75); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 마술', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, SHAPES, HATS, CARDX, CARDY, DIAL };
