// 아이돌 가수 게임의 규칙 (안무, 고음, 리듬, 조명, 하트 쏘기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { mic: [60, 120, 200], light: [60, 120, 200], shoe: [60, 120] }, CHEER = '무대를 찢었다!';
// care: 이 무대에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 말하는 사람
const ROUNDS = {
  street: { say: '거리 공연이에요! 박자를 살려요', e: '🎶', name: '거리 공연', look: 0, bg: '#ffe3b0', care: ['beat', 'fans'], main: 'beat' }, radio: { say: '라디오에서 노래 실력을 보여 줘요', e: '📻', name: '라디오 방송', look: 1, bg: '#cfe6ff', care: ['high', 'beat'], main: 'high' },
  practice: { say: '새 안무를 연습할 시간!', e: '👟', name: '안무 연습', look: 2, bg: '#d3f0cf', care: ['copy', 'beat'], main: 'copy' }, tv: { say: '생방송이에요. 조명을 놓치지 마요', e: '📺', name: '생방송 무대', look: 3, bg: '#e5dcff', care: ['copy', 'beat', 'spot'], main: 'spot' },
  fan: { say: '팬들을 만나는 날이에요!', e: '💌', name: '팬 만나는 날', look: 4, bg: '#ffd9e6', care: ['high', 'copy', 'fans'], main: 'fans' }, video: { say: '뮤직비디오를 찍어요!', e: '🎬', name: '뮤직비디오', look: 5, bg: '#c9f0f2', care: ['copy', 'spot'], main: 'copy' },
  award: { say: '시상식에서 고음을 뽐내요', e: '🏆', name: '시상식', look: 1, bg: '#ffe58a', care: ['high', 'beat', 'spot'], main: 'high' }, world: { say: '세계 공연이에요! 팬이 가득해요', e: '🌏', name: '세계 공연', look: 3, bg: '#ffdcc2', care: ['copy', 'high', 'beat', 'spot', 'fans'], main: 'fans' }
};
const DAYS = [
  { name: '연습생 첫날', time: 110, need: 4, v: 1, list: [['practice', 'copy'], ['street', 'beat']], hint: '화살표 쪽으로 쓱!' },
  { name: '라디오 출연', time: 120, need: 4, v: 1.1, list: [['radio', 'high'], ['fan', 'fans']], hint: '누르면 음이 올라가요' },
  { name: '첫 생방송', time: 130, need: 4, v: 1.2, list: [['tv', 'spot'], ['practice', 'copy', 'beat']], hint: '조명 안에 있어야 빛나요' },
  { name: '팬 만나는 날', time: 135, need: 4, v: 1.3, list: [['fan', 'copy', 'fans'], ['radio', 'high']], hint: '보라 화살표는 반대로!' },
  { name: '뮤직비디오', time: 190, need: 6, v: 1.42, list: [['video', 'copy', 'spot'], ['street', 'beat', 'fans'], ['radio', 'high']], hint: '카메라가 돌아가요!' },
  { name: '거리의 별', time: 190, need: 6, v: 1.55, list: [['street', 'beat'], ['fan', 'high', 'fans'], ['tv', 'copy', 'spot']], hint: '박자가 빨라져요' },
  { name: '1위 후보', time: 205, need: 6, v: 1.68, list: [['tv', 'beat', 'spot'], ['radio', 'high'], ['practice', 'copy', 'beat']], hint: '조명이 작아졌어요' },
  { name: '시상식', time: 205, need: 6, v: 1.8, list: [['award', 'high', 'beat'], ['video', 'copy', 'spot'], ['fan', 'fans']], hint: '고음을 쭉쭉!' },
  { name: '전국 공연', time: 215, need: 6, v: 1.9, list: [['street', 'beat', 'fans'], ['tv', 'copy', 'spot'], ['radio', 'high']], hint: '모두 빨라졌어요' },
  { name: '세계 공연', time: 270, need: 7, v: 2, list: [['award', 'high', 'beat', 'spot'], ['video', 'copy'], ['world', 'copy', 'beat', 'fans']], hint: '온 세상이 노래해요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const LANE = [-330, -110, 110, 330], LINE = 190, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], SONG = [523, 587, 659, 784, 880, 1047], HOME = [0, 250];
const PLAYS = {
  copy: { icon: '💃', tell: '화살표 쪽으로 쓱 밀어 춤춰요!',
    open(s, p) { p.n = 20; p.i = 0; p.hit = 0; p.u = 0; p.gap = 0; p.life = 2.9 - s.cfg.v * .55 + s.up.shoe * .1; p.q = []; for (let i = 0; i < p.n; i++) { let d; do d = Math.floor(s.rng() * 4); while (i > 1 && d === p.q[i - 1].d && d === p.q[i - 2].d); p.q.push({ d, back: s.cfg.v > 1.25 && i > 2 && s.rng() < .3 }); } p.pose = -1; },
    want: q => q.back ? (q.d + 2) % 4 : q.d, next(s, p, d, good) { if (good) p.hit++; p.pose = d; p.good = good; p.i++; p.u = 0; p.gap = .32; },
    move(s, p, x, y) { const h = s.hold; if (!h || p.gap > 0 || p.i >= p.n) return; const dx = x - h.x0, dy = y - h.y0; if (Math.hypot(dx, dy) < 70) return; const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; s.hold = null; const good = d === this.want(p.q[p.i]); if (good) { s.ev.push({ k: 'note', f: SONG[(p.i * 2) % 6] }); ok(s, DIR[d][0] * 150, 20 + DIR[d][1] * 100); } else no(s, 0, -60, p.q[p.i].back ? '보라색은 반대로!' : '다른 쪽이에요'); this.next(s, p, d, good); },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0 && p.i >= p.n) G.done(s, p.hit / p.n * 1.08); return; } p.u += dt; if (p.u > p.life) { no(s, 0, -60, '박자를 놓쳤어요'); this.next(s, p, -1, false); } } },
  high: { icon: '🎤', tell: '꾹 누르면 음이 올라가고, 떼면 내려가요!',
    open(s, p) { p.y = 0; p.vy = 0; p.end = 20; p.in = 0; p.got = 0; p.m = s.rng() * 6; p.st = []; for (let t = 1.6; t < p.end; t += .8) p.st.push({ t, off: 0 }); p.nt = 0; p.W = 92 - s.cfg.v * 11 + s.up.mic * 6; },
    path(p, t, v) { const k = Math.min(1, t / 2); return k * (Math.sin(t * (.62 + v * .17) + p.m) * 115 + Math.sin(t * (1.1 + v * .24) + p.m * 2) * (18 + v * 20)); },
    step(s, p, dt) { p.vy += ((s.hold ? -1 : 1) * 265 - p.vy) * Math.min(1, dt * 5); p.y = clamp(p.y + p.vy * dt, -215, 235); const g = this.path(p, p.t, s.cfg.v), on = Math.abs(p.y - g) < p.W; p.on = on; if (p.t > 1) { p.all = (p.all || 0) + dt; if (on) p.in += dt; } for (const c of p.st) if (!c.off && c.t <= p.t) { c.off = 1; if (Math.abs(p.y - this.path(p, c.t, s.cfg.v)) < p.W) { p.got++; ok(s, -330, p.y); } else { s.combo = 0; c.miss = 1; } } if ((p.nt -= dt) <= 0) { p.nt = .13; s.ev.push({ k: 'note', f: 520 * Math.pow(2, -p.y / 260), low: 1 }); } if (p.t >= p.end) G.done(s, p.in / p.all * 1.17); } },
  beat: { icon: '🥁', tell: '불빛이 선에 닿을 때 그 줄을 톡!',
    open(s, p) { const v = s.cfg.v; p.b = .94 - v * .19; p.n = 30; p.fall = 1.9 - v * .28; p.q = []; let t = 2, l = 1; for (let i = 0; i < p.n; i++) { let m; do m = clamp(l + Math.floor(s.rng() * 5) - 2, 0, 3); while (m === l && s.rng() < .7); l = m; p.q.push({ t, l, f: SONG[(l + (i % 4 > 1 ? 2 : 0)) % 6], off: 0 }); t += p.b * (v > 1.35 && i % 5 === 4 ? 1.5 : 1); } p.sum = 0; p.fx = []; p.bt = 0; p.W = .3 + s.up.mic * .02; },
    down(s, p, x) { const l = LANE.findIndex(a => Math.abs(a - x) < 110); if (l < 0) return; const c = p.q.find(c => !c.off && c.l === l && Math.abs(c.t - p.t) < p.W); p.fx.push({ l, u: 0 }); if (!c) return; const e = Math.abs(c.t - p.t); c.off = .01; c.ok = 1; p.sum += e < .13 ? 1 : .8; s.ev.push({ k: 'note', f: c.f }); ok(s, LANE[l], LINE - 20, e < .13 ? '딱!' : ''); },
    step(s, p, dt) { for (const f of p.fx) f.u += dt; p.fx = p.fx.filter(f => f.u < .3); if ((p.bt -= dt) <= 0) { p.bt = p.b; s.ev.push({ k: 'note', f: [131, 131, 175, 196][Math.floor(p.t / p.b / 4) % 4], low: 1 }); } for (const c of p.q) { if (c.off) c.off += dt; else if (p.t - c.t > p.W) { c.off = .01; no(s, LANE[c.l], LINE, '놓쳤어요'); } } if (p.q.every(c => c.off > .5)) G.done(s, p.sum / p.n * 1.1); } },
  spot: { icon: '🔦', tell: '손가락으로 움직여 조명 안에서 빛나요!',
    open(s, p, v, r) { p.x = 0; p.y = 60; p.a = [0, 60]; p.to = [0, 60]; p.lx = 0; p.ly = 60; p.next = 2.4; p.end = 20; p.in = 0; p.st = []; p.sn = 1; p.R = 134 - v * 15 + s.up.light * 7; p.m = r() * 6; },
    step(s, p, dt) { const v = s.cfg.v; if (s.hold) { const h = s.hold, d = dist(h.x, h.y, p.x, p.y), m = Math.min(d, (520 + v * 90 + s.up.shoe * 40) * dt); if (d > 1) { p.x += (h.x - p.x) / d * m; p.y += (h.y - p.y) / d * m; } } p.y = clamp(p.y, -190, 270); p.next -= dt; if (p.next < .9 && !p.warn) { do p.warn = [(s.rng() < .5 ? -1 : 1) * (190 + s.rng() * 250), -110 + s.rng() * 330]; while (dist(...p.warn, ...p.a) < 260 || dist(...p.warn, ...p.a) > 720); s.ev.push({ k: 'ask' }); } if (p.next <= 0) { p.a = p.warn; p.warn = null; p.next = 4.3 - v * .75; } p.lx += (p.a[0] + Math.sin(p.t * (.8 + v * .3) + p.m) * 26 * v - p.lx) * Math.min(1, dt * 4); p.ly += (p.a[1] - p.ly) * Math.min(1, dt * 4); p.on = dist(p.x, p.y, p.lx, p.ly) < p.R; if (p.on) p.in += dt; if ((p.sn -= dt) <= 0) { p.sn = 1; if (p.on) ok(s, p.x, p.y - 90); else s.combo = 0; } if (p.t > p.end) G.done(s, p.in / p.end * 1.18); } },
  fans: { icon: '💗', tell: '팬이 갈 곳을 노려 톡! 하트를 쏴요',
    open(s, p) { p.n = 20; p.i = 0; p.b = []; p.h = []; p.next = .2; p.hit = 0; p.cd = 0; },
    down(s, p, x, y) { if (p.cd > 0 || y > 180) return; const d = dist(x, y, ...HOME) || 1, V = 1000 + s.up.light * 80; p.cd = .24; p.h.push({ x: HOME[0], y: HOME[1], vx: (x - HOME[0]) / d * V, vy: (y - HOME[1]) / d * V }); s.ev.push({ k: 'grab' }); },
    step(s, p, dt) { const v = s.cfg.v; p.cd -= dt; if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 1.75 - v * .38; const r = p.i % 3, d = s.rng() < .5 ? 1 : -1; p.i++; p.b.push({ x: -620 * d, y: [-170, -60, 50][r], V: d * (95 + v * 48 + s.rng() * 40), look: Math.floor(s.rng() * 6), off: 0, z: s.rng() < .18 ? 1 : 0 }); }
      for (const h of p.h) { h.x += h.vx * dt; h.y += h.vy * dt; for (const b of p.b) if (!b.off && !h.off && dist(b.x, b.y, h.x, h.y) < 68 + s.up.mic * 4) { b.off = .01; b.ok = 1; h.off = 1; p.hit++; ok(s, b.x, b.y, b.z ? '꺄악!' : ''); } if (h.y < -330 || Math.abs(h.x) > 660) h.off = 1; } p.h = p.h.filter(h => !h.off);
      for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.x += b.V * dt; if (Math.abs(b.x) > 625 && b.x * b.V > 0) { b.off = .5; no(s, clamp(b.x, -520, 520), b.y, '못 만났어요'); } } p.b = p.b.filter(b => b.off < .6); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.n * 1.08); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '앙코르', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LANE, LINE, DIR };
