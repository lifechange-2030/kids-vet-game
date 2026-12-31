// 사육사 게임의 규칙 (펭귄 몰기, 코끼리 목욕, 아기 판다, 먹이 주기, 원숭이 찾기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { bag: [60, 120, 200], brush: [60, 120, 200], net: [60, 120] }, CHEER = '동물의 친구!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  lunch: { say: '동물들 점심시간이에요!', e: '🥕', name: '점심시간', look: 0, bg: '#ffe3b0', care: ['feed', 'monkey'], main: 'feed' }, escape: { say: '원숭이들이 밖으로 나왔어요!', e: '🐵', name: '탈출한 원숭이', look: 3, bg: '#d3f0cf', care: ['feed', 'monkey'], main: 'monkey' },
  bath: { say: '코끼리가 진흙투성이예요', e: '🐘', name: '코끼리 목욕', look: 1, bg: '#cfe6ff', care: ['wash', 'feed'], main: 'wash' }, pool: { say: '펭귄을 물놀이장으로 데려가요', e: '🐧', name: '펭귄 산책', look: 4, bg: '#c9f0f2', care: ['herd', 'feed'], main: 'herd' },
  nursery: { say: '아기 판다가 나무에서 내려와요!', e: '🐼', name: '아기 판다', look: 2, bg: '#ffd9e6', care: ['babies', 'feed'], main: 'babies' }, rainy: { say: '비가 그쳤어요. 씻고 산책해요', e: '🌈', name: '비 갠 날', look: 5, bg: '#e5dcff', care: ['wash', 'herd'], main: 'wash' },
  trip: { say: '소풍 온 어린이가 아주 많아요', e: '🎒', name: '소풍 온 날', look: 0, bg: '#ffdcc2', care: ['herd', 'babies', 'monkey'], main: 'monkey' }, night: { say: '모두 집으로 데려다줄 시간!', e: '🌙', name: '문 닫는 시간', look: 1, bg: '#b9c3ee', care: ['herd', 'babies', 'feed'], main: 'herd' }
};
const DAYS = [
  { name: '첫 출근', time: 105, need: 4, v: 1, list: [['lunch', 'feed'], ['nursery', 'babies']], hint: '먹이를 좋아하는 동물에게!' },
  { name: '코끼리 목욕', time: 120, need: 4, v: 1.1, list: [['bath', 'wash'], ['escape', 'monkey']], hint: '코를 들면 손을 떼요' },
  { name: '펭귄 산책', time: 130, need: 4, v: 1.2, list: [['pool', 'herd'], ['lunch', 'feed', 'monkey']], hint: '뒤에서 살살 몰아요' },
  { name: '아기 판다', time: 135, need: 4, v: 1.3, list: [['nursery', 'babies', 'feed'], ['rainy', 'wash']], hint: '솔방울은 피해요' },
  { name: '소풍 온 날', time: 190, need: 6, v: 1.42, list: [['trip', 'babies', 'monkey'], ['pool', 'herd'], ['bath', 'wash', 'feed']], hint: '어린이는 누르지 마요!' },
  { name: '비 갠 날', time: 190, need: 6, v: 1.55, list: [['rainy', 'wash', 'herd'], ['escape', 'monkey'], ['lunch', 'feed']], hint: '동물들이 빨라졌어요' },
  { name: '문 닫는 시간', time: 205, need: 6, v: 1.68, list: [['night', 'herd', 'feed'], ['trip', 'babies', 'monkey'], ['bath', 'wash']], hint: '한 마리도 빠짐없이!' },
  { name: '원숭이 소동', time: 200, need: 6, v: 1.8, list: [['escape', 'feed', 'monkey'], ['nursery', 'babies'], ['pool', 'herd', 'feed']], hint: '한 번 더 도망가요!' },
  { name: '바쁜 주말', time: 215, need: 6, v: 1.9, list: [['bath', 'wash', 'feed'], ['night', 'herd', 'babies'], ['escape', 'monkey']], hint: '모두 빨라졌어요' },
  { name: '최고의 동물원', time: 265, need: 7, v: 2, list: [['trip', 'herd', 'babies', 'monkey'], ['bath', 'wash', 'feed'], ['night', 'herd', 'babies']], hint: '동물들이 행복한 하루!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const PET = [['🦁', '🍖'], ['🐧', '🐟'], ['🐼', '🎋'], ['🐵', '🍎'], ['🐰', '🥕']], ROWS = [-150, -20, 110], TREES = [[-440, -120], [-150, -150], [150, -150], [440, -120], [-300, 40], [0, 30], [300, 40], [-440, 190], [-150, 200], [150, 200], [440, 190]], GATE = { x: 545, y: 30, h: 105 };
const PLAYS = {
  herd: { icon: '🐧', tell: '펭귄 뒤에서 손가락으로 살살 몰아 물놀이장으로!',
    open(s, p, v, r) { p.n = v > 1.5 ? 8 : 6; p.in = 0; p.b = Array.from({ length: p.n }, () => ({ x: -460 + r() * 520, y: -170 + r() * 400, vx: 0, vy: 0, m: r() * 6 })); },
    step(s, p, dt) { const h = s.hold, R = 185 + s.up.bag * 10; for (const b of p.b) { if (b.off) { b.off += dt; b.x += 160 * dt; continue; } let ax = Math.cos(p.t * .9 + b.m) * 34 * s.cfg.v, ay = Math.sin(p.t * 1.2 + b.m) * 34 * s.cfg.v; if (h) { const d = dist(b.x, b.y, h.x, h.y); if (d < R) { const f = (1 - d / R) * 1500 + 260; ax += (b.x - h.x) / (d || 1) * f; ay += (b.y - h.y) / (d || 1) * f; } } for (const c of p.b) if (c !== b && !c.off) { const d = dist(b.x, b.y, c.x, c.y); if (d < 58) { ax += (b.x - c.x) / (d || 1) * 260; ay += (b.y - c.y) / (d || 1) * 260; } } if (b.x > 330) ay += (GATE.y - b.y) * 2.2; const k = Math.pow(.12, dt); b.vx = b.vx * k + ax * dt; b.vy = b.vy * k + ay * dt; const V = Math.hypot(b.vx, b.vy), M = 270; if (V > M) { b.vx *= M / V; b.vy *= M / V; } b.x += b.vx * dt; b.y = clamp(b.y + b.vy * dt, -215, 275); if (b.x < -540) { b.x = -540; b.vx = Math.abs(b.vx); } if (b.x > 505) { if (Math.abs(b.y - GATE.y) < GATE.h) { b.off = .01; p.in++; ok(s, 500, b.y, '풍덩!'); } else { b.x = 505; b.vx = -40; } } }
      if (p.in >= p.n) G.done(s, 1.05 - slow(p.t, 9 + p.n * 1.2, 34)); else if (p.t > 50) G.done(s, p.in / p.n * .75); } },
  wash: { icon: '🧽', tell: '진흙을 쓱쓱 문질러요. 코를 들면 손을 떼요!',
    open(s, p, v, r) { p.b = []; p.tot = 0; for (let i = 0; i < 13; i++) this.mud(s, p); p.next = 3; p.warn = 0; p.blast = 0; p.oops = 0; p.got = 0; },
    mud(s, p) { let x, y, k = 0; do { const a = s.rng() * 6.283, q = Math.sqrt(s.rng()); x = -40 + Math.cos(a) * q * 290; y = 40 + Math.sin(a) * q * 155; } while (k++ < 30 && p.b.some(b => !b.off && dist(b.x, b.y, x, y) < 78)); p.b.push({ x, y, hp: 1, r: 34 + s.rng() * 16 }); p.tot++; },
    down(s, p, x, y) { p.lx = x; p.ly = y; }, move(s, p, x, y) { if (p.lx === undefined || p.blast > 0) return; const d = dist(x, y, p.lx, p.ly); for (const b of p.b) if (!b.off && dist(b.x, b.y, x, y) < b.r + 26 + s.up.brush * 6) { b.hp -= Math.min(d, 60) / (300 + s.cfg.v * 50); s.ev.push({ k: 'dab', x, y }); if (b.hp <= 0) { b.off = 1; p.got++; ok(s, b.x, b.y); } } p.lx = x; p.ly = y; },
    step(s, p, dt) { if (p.blast > 0) { p.blast -= dt; if (s.hold && !p.wet) { p.wet = 1; p.oops++; s.hold = null; no(s, 0, -60, '앗, 물벼락!'); this.mud(s, p); this.mud(s, p); } } else if (p.warn > 0) { if ((p.warn -= dt) <= 0) { p.blast = .75; p.wet = 0; s.ev.push({ k: 'whoosh' }); } } else if ((p.next -= dt) <= 0) { p.next = 4 - s.cfg.v * .7; p.warn = 1.62 - s.cfg.v * .22 + s.up.brush * .05; s.ev.push({ k: 'ask' }); } if (p.b.every(b => b.off)) G.done(s, 1.05 - p.oops * .11 - slow(p.t, 32, 40)); else if (p.t > 55) G.done(s, p.got / p.tot * .6); } },
  babies: { icon: '🐼', tell: '담요를 움직여 아기 판다를 받아요. 솔방울은 피해요!',
    open(s, p) { p.n = 22; p.i = 0; p.x = 0; p.b = []; p.next = .2; p.hit = 0; p.tot = 0; p.oops = 0; p.lx = 0; },
    step(s, p, dt) { const v = s.cfg.v, V = 195 + v * 62; if (s.hold) p.x += clamp(s.hold.x - p.x, -1100 * dt, 1100 * dt); p.x = clamp(p.x, -480, 480); if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 1.52 - v * .3; p.i++; const bad = p.i > 2 && s.rng() < .22 + v * .06; const x = bad ? clamp(p.lx + (s.rng() - .5) * 420, -470, 470) : clamp(p.lx + (s.rng() < .5 ? -1 : 1) * (90 + s.rng() * 250), -470, 470); if (!bad) { p.tot++; p.lx = x; } p.b.push({ x, y: -260, bad, off: 0, w: s.rng() * 6 }); }
      for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.y += V * (b.y < -200 ? .5 : 1) * dt; if (b.y > 205) { const on = Math.abs(b.x - p.x) < 98 + s.up.bag * 8; b.off = .01; b.on = on; if (b.bad) { if (on) { p.oops++; no(s, b.x, 170, '아야, 솔방울!'); } } else if (on) { p.hit++; ok(s, b.x, 170, p.hit % 5 ? '' : '폭신폭신!'); } else no(s, b.x, 180, '데굴데굴 굴러갔어요'); } } p.b = p.b.filter(b => b.off < .5); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.07 - p.oops * .06); } },
  feed: { icon: '🍖', tell: '이 먹이를 좋아하는 동물에게 톡! 던져 줘요',
    open(s, p, v, r) { p.n = 16; p.i = 0; p.hit = 0; p.fly = null; p.life = 6.4 - v * 1.1; p.u = 0; p.q = Array.from({ length: p.n }, () => Math.floor(r() * 5)); for (let i = 1; i < p.n; i++) if (p.q[i] === p.q[i - 1]) p.q[i] = (p.q[i] + 1 + Math.floor(r() * 3)) % 5; p.a = shuffle(r, [0, 1, 2, 3, 4]).map((k, i) => ({ k, x: [-400, 100, -100, 400, 0][i], y: ROWS[[0, 0, 1, 1, 2][i]], d: i % 2 ? 1 : -1, V: 40 + v * 52 + r() * 40, eat: 0 })); },
    down(s, p, x, y) { if (p.fly || p.i >= p.n || y > 205) return; p.fly = { x, y, u: 0, f: p.q[p.i] }; s.ev.push({ k: 'grab' }); },
    end(s, p, good) { if (good) p.hit++; p.i++; p.u = 0; },
    step(s, p, dt) { for (const a of p.a) { a.eat = Math.max(0, a.eat - dt); a.x += a.d * a.V * (a.eat ? .2 : 1) * dt; if (a.x > 510) a.d = -1; if (a.x < -510) a.d = 1; } if (p.fly) { p.fly.u += dt * 3.2; if (p.fly.u >= 1) { const f = p.fly, a = p.a.filter(a => dist(a.x, a.y, f.x, f.y) < 92 + s.up.bag * 6).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0]; p.fly = null; if (a && a.k === f.f) { a.eat = .7; ok(s, a.x, a.y, '냠냠!'); this.end(s, p, true); } else if (a) { no(s, a.x, a.y, '이건 안 먹어요'); this.end(s, p, false); } else no(s, f.x, f.y, '땅에 떨어졌어요'); } } else if (p.i < p.n && (p.u += dt) > p.life) { no(s, 0, 200, '배고파요'); this.end(s, p, false); } if (p.i >= p.n && !p.fly) G.done(s, p.hit / p.n * 1.08); } },
  monkey: { icon: '🐵', tell: '원숭이만 톡! 어린이는 누르지 마요',
    open(s, p) { p.n = 20; p.i = 0; p.b = []; p.next = .2; p.hit = 0; p.tot = 0; p.wrong = 0; },
    spot(s, p, not) { return pick(s.rng, TREES.map((_, i) => i).filter(i => i !== not && !p.b.some(b => b.at === i && !b.off))); },
    down(s, p, x, y) { const b = p.b.filter(b => !b.off && b.u > .05 && dist(...TREES[b.at], x, y) < 88 + s.up.net * 8).sort((a, c) => dist(...TREES[a.at], x, y) - dist(...TREES[c.at], x, y))[0]; if (!b) return; const [X, Y] = TREES[b.at]; if (b.kid) { b.off = .01; p.wrong++; no(s, X, Y, '저는 어린이예요!'); return; } if (b.hop) { b.hop = 0; b.at = this.spot(s, p, b.at); b.u = -.12; s.ev.push({ k: 'whoosh' }); s.ev.push({ k: 'plus', x: X, y: Y, s: '폴짝!' }); return; } b.off = .01; b.got = 1; p.hit++; ok(s, X, Y); },
    step(s, p, dt) { const v = s.cfg.v; if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 1.78 - v * .4; p.i++; const kid = p.i > 2 && s.rng() < .26; if (!kid) p.tot++; p.b.push({ at: this.spot(s, p), kid, u: 0, hop: !kid && v > 1.7 && s.rng() < .4 ? 1 : 0, off: 0, look: Math.floor(s.rng() * 6) }); } for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.u += dt; if (b.u > 3.5 - v * .68 + (b.kid ? 0 : s.up.net * .1)) { b.off = .01; if (!b.kid) no(s, ...TREES[b.at], '숨어 버렸어요'); } } p.b = p.b.filter(b => b.off < .4); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.08 - p.wrong * .07); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 동물원', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, PET, TREES, GATE };
