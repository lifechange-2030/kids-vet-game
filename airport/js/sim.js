// 공항 직원 게임의 규칙 (짐 나누기, 보안 검색, 탑승구, 짐차, 비행기 유도, 새 쫓기)
if (typeof module !== 'undefined') var { makeCore, swipePlay, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { cart: [60, 120, 200], eye: [60, 120, 200], horn: [60, 120] };
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 동료
const ROUNDS = {
  summer: { say: '여름휴가 가방이 산더미예요!', e: '🧳', name: '휴가 가방', look: 0, bg: '#ffe3b0', care: ['bags', 'train'], main: 'bags' }, tokyo: { say: '손님들이 줄을 길게 섰어요', e: '🛂', name: '긴 줄', look: 1, bg: '#cfe6ff', care: ['scan', 'board'], main: 'scan' },
  birds: { say: '활주로에 새들이 모였어요!', e: '🐦', name: '활주로의 새', look: 4, bg: '#d3f0cf', care: ['birds', 'guide'], main: 'birds' }, late: { say: '곧 떠나요! 손님을 태워 주세요', e: '⏰', name: '떠날 시간', look: 2, bg: '#ffd9e6', care: ['scan', 'board'], main: 'board' },
  land: { say: '비행기가 도착했어요!', e: '🛬', name: '도착한 비행기', look: 3, bg: '#c9f0f2', care: ['guide', 'train', 'bags'], main: 'guide' }, band: { say: '공연 짐을 비행기로 옮겨 주세요', e: '🎸', name: '가수의 짐', look: 5, bg: '#e5dcff', care: ['train', 'bags'], main: 'train' },
  night: { say: '깜깜한 밤에 비행기가 와요', e: '🌙', name: '밤 비행기', look: 1, bg: '#b9c3ee', care: ['birds', 'guide'], main: 'guide' }, team: { say: '축구 대표팀이 떠나요!', e: '⚽', name: '축구 대표팀', look: 4, bg: '#ffdcc2', care: ['scan', 'board', 'train'], main: 'board' }
};
const DAYS = [
  { name: '첫 출근', time: 105, need: 4, v: 1, list: [['summer', 'bags'], ['birds', 'birds']], hint: '꼬리표와 같은 색 길로!' },
  { name: '보안 검색대', time: 115, need: 4, v: 1.1, list: [['tokyo', 'scan'], ['band', 'train', 'bags']], hint: '들고 타면 안 되는 것을 찾아요' },
  { name: '여기로 오세요', time: 125, need: 4, v: 1.2, list: [['land', 'guide', 'train'], ['birds', 'birds']], hint: '비행기를 노란 선에 맞춰요' },
  { name: '곧 떠나요', time: 135, need: 4, v: 1.3, list: [['late', 'scan', 'board'], ['summer', 'bags']], hint: '전광판과 탑승권을 견줘요' },
  { name: '바쁜 공항', time: 185, need: 6, v: 1.42, list: [['land', 'guide', 'bags'], ['tokyo', 'scan', 'board'], ['band', 'train']], hint: '짐 길이 자리를 바꿔요!' },
  { name: '밤 비행기', time: 185, need: 6, v: 1.55, list: [['night', 'birds', 'guide'], ['summer', 'bags', 'train'], ['tokyo', 'scan']], hint: '불빛 봉으로 이끌어요' },
  { name: '대표팀 출발', time: 200, need: 6, v: 1.68, list: [['team', 'scan', 'board', 'train'], ['birds', 'birds'], ['land', 'guide']], hint: '짐차가 길어져요' },
  { name: '새 떼 소동', time: 200, need: 6, v: 1.8, list: [['birds', 'birds', 'guide'], ['band', 'train', 'bags'], ['tokyo', 'scan']], hint: '모인 곳을 노려요!' },
  { name: '휴가철', time: 215, need: 6, v: 1.9, list: [['summer', 'bags', 'train'], ['late', 'scan', 'board'], ['night', 'guide']], hint: '모두 빨라졌어요' },
  { name: '최고의 공항', time: 260, need: 7, v: 2, list: [['land', 'guide', 'train', 'bags'], ['team', 'scan', 'board'], ['night', 'birds', 'guide']], hint: '모두 하늘로 보내 줘요!' }
];
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: '척척 공항!' }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
const LANES = [-340, 0, 340], BAD = ['✂️', '🔪', '🪓', '🧨'], GOOD_THINGS = ['🧸', '👕', '📚', '🎧', '👟', '📷', '🧢', '🕶️', '🧦', '🎁'], ROWS = [-120, 30, 180];
const CITY = [['도쿄', '🗼'], ['파리', '🥐'], ['뉴욕', '🗽'], ['런던', '💂'], ['베를린', '🥨'], ['로마', '🍕'], ['하노이', '🍜'], ['시드니', '🦘']], GATES = [12, 21, 16, 19, 61, 91], STOP = 150, FULL = 12, GAP = 46;
const PLAYS = {
  bags: { icon: '🧳', tell: '꼬리표와 같은 색 길을 톡!',
    open(s, p, v, r) { p.n = 18; p.q = Array.from({ length: p.n }, () => [Math.floor(r() * 3), Math.floor(r() * 4)]); p.i = 0; p.u = 0; p.hit = 0; p.at = [0, 1, 2]; p.fly = []; p.life = 3.5 - v * .72 + s.up.cart * .12; },
    next(s, p, lane, good) { p.fly.push({ q: p.q[p.i], x: LANES[lane], u: 0, good }); if (good) p.hit++; p.i++; p.u = 0; if (s.cfg.v > 1.4 && p.i % 6 === 0 && p.i < p.n) { const o = p.at.join(); do p.at = shuffle(s.rng, p.at); while (p.at.join() === o); p.swap = 1.2; s.ev.push({ k: 'ask' }); } },
    down(s, p, x, y) { if (p.i >= p.n || p.u < .16 || y < 60) return; const l = LANES.findIndex(a => Math.abs(a - x) < 160); if (l < 0) return; const good = p.at[l] === p.q[p.i][0]; good ? ok(s, LANES[l], 60) : no(s, LANES[l], 60, '색이 달라요'); this.next(s, p, l, good); },
    step(s, p, dt) { p.swap = Math.max(0, (p.swap || 0) - dt); for (const f of p.fly) f.u += dt; p.fly = p.fly.filter(f => f.u < .5); if (p.i >= p.n) { if (!p.fly.length) G.done(s, p.hit / p.n * 1.08); return; } if (!p.swap) p.u += dt; if (p.u > p.life) { no(s, 0, -90, '가방이 밀렸어요'); this.next(s, p, 1, false); } } },
  scan: { icon: '🔍', tell: '비행기에 들고 타면 안 되는 물건만 톡!',
    open(s, p) { p.n = 24; p.i = 0; p.b = []; p.next = .2; p.hit = 0; p.tot = 0; p.wrong = 0; p.row = 0; },
    down(s, p, x, y) { const c = p.b.filter(c => !c.off && dist(c.x, c.y, x, y) < 82).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!c) return; c.off = .01; if (c.bad) { c.got = 1; p.hit++; ok(s, c.x, c.y); } else { p.wrong++; no(s, c.x, c.y, '이건 괜찮아요'); } },
    step(s, p, dt) { const V = 165 + s.cfg.v * 62 - s.up.eye * 14; if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 1.12 - s.cfg.v * .24; p.row = (p.row + 1 + Math.floor(s.rng() * 2)) % 3; const bad = p.i % 5 === 2 || s.rng() < .3; if (bad) p.tot++; p.i++; p.b.push({ x: -640, y: ROWS[p.row], bad, e: pick(s.rng, bad ? BAD : GOOD_THINGS), off: 0 }); }
      for (const c of p.b) { if (c.off) { c.off += dt; if (!c.got) c.x += V * dt; continue; } c.x += V * dt; if (c.x > 610) { c.off = .4; if (c.bad) no(s, 520, c.y, '놓쳤어요'); } } p.b = p.b.filter(c => c.off < .4); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.06 - p.wrong * .06); } },
  board: swipePlay((s, v) => G.done(s, v), (s, v, r) => { const [c, f] = pick(r, CITY), g = pick(r, GATES), n = 9 + Math.floor(v * 1.5); s.keep.sign = { c, f, g }; let last = 0; return Array.from({ length: n }, (_, i) => { const yes = last > 1 ? false : last < -1 ? true : r() < .5; last = yes ? Math.max(1, last + 1) : Math.min(-1, last - 1); const gate = !yes && r() < .5, o = gate ? [c, f] : pick(r, CITY.filter(q => q[0] !== c)); return { yes, look: i % 6, c: yes ? c : o[0], f: yes ? f : o[1], g: gate ? (GATES.includes(+[...String(g)].reverse().join('')) && r() < .6 ? +[...String(g)].reverse().join('') : pick(r, GATES.filter(q => q !== g))) : g, why: yes ? '맞는 탑승권이었어요' : gate ? '문 번호가 달라요' : '가는 곳이 달라요' }; }); }, { icon: '🎫', left: ['✋', '다른 문'], right: ['✈️', '탑승'], tell: '전광판과 같으면 오른쪽, 다르면 왼쪽으로!', good: '탑승!', bad: '다른 문이에요', oops: '다시 봐요' }),
  train: { icon: '🚜', tell: '꾹 누른 채 몰아 가방을 주워요. 트럭은 피해요!',
    open(s, p, v, r) { p.x = 0; p.y = 200; p.a = -Math.PI / 2; p.tr = Array.from({ length: 700 }, () => [0, 200]); p.len = 0; p.oops = 0; p.stun = 0; p.b = []; p.car = Array.from({ length: v > 1.6 ? 4 : v > 1.2 ? 3 : 2 }, (_, i) => ({ y: [-130, 60, -35, 155][i], x: i % 2 ? 560 : -560, d: i % 2 ? -1 : 1, w: 120 + v * 42 + r() * 30 })); while (p.b.length < 3) this.put(s, p); },
    put(s, p) { let q, k = 0; do q = [-460 + s.rng() * 920, -180 + s.rng() * 430]; while (k++ < 20 && (dist(...q, p.x, p.y) < 200 || p.b.some(b => dist(b.x, b.y, ...q) < 150))); p.b.push({ x: q[0], y: q[1], c: Math.floor(s.rng() * 3) }); }, seat: (p, i) => p.tr[Math.min(p.tr.length - 1, Math.round((i + 1) * GAP / 6))],
    step(s, p, dt) { p.stun = Math.max(0, p.stun - dt); if (s.hold && !p.stun) { const h = s.hold, want = Math.atan2(h.y - p.y, h.x - p.x); let d = want - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += clamp(d, -5.2 * dt, 5.2 * dt); if (dist(h.x, h.y, p.x, p.y) > 26) { const V = (255 + s.cfg.v * 34 + s.up.cart * 14) * dt; p.x = clamp(p.x + Math.cos(p.a) * V, -540, 540); p.y = clamp(p.y + Math.sin(p.a) * V, -215, 285); for (let [a, b] = p.tr[0]; dist(a, b, p.x, p.y) > 6; [a, b] = p.tr[0]) { const l = dist(a, b, p.x, p.y); p.tr.unshift([a + (p.x - a) / l * 6, b + (p.y - b) / l * 6]); p.tr.pop(); } } }
      for (const b of p.b) if (dist(b.x, b.y, p.x, p.y) < 52) { b.off = 1; p.len++; ok(s, b.x, b.y); } if (p.b.some(b => b.off)) { p.b = p.b.filter(b => !b.off); while (p.b.length < 3) this.put(s, p); } if (p.len >= FULL) { G.done(s, 1.05 - p.oops * .075 - slow(p.t, 24, 32)); return; }
      for (const c of p.car) { c.x += c.d * c.w * dt; if (Math.abs(c.x) > 700) { c.x = -700 * c.d; } if (p.stun) continue; if (Math.abs(c.x - p.x) < 72 && Math.abs(c.y - p.y) < 46) { p.oops++; p.stun = .8; p.len = Math.max(0, p.len - 2); s.hold = null; no(s, p.x, p.y, '쿵! 짐이 떨어졌어요'); break; } } if (p.t > 50) G.done(s, p.len / FULL * .5); } },
  guide: { icon: '🛬', tell: '좌우로 이끌어 노란 선에 맞추고, 멈춤 선에서 정지!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.x = (s.rng() < .5 ? -1 : 1) * (150 + s.rng() * 110); p.y = -250; p.m = s.rng() * 6; p.st = 'roll'; p.c = 0; p.vx = 0; },
    end(s, p) { const a = Math.abs(p.x), b = Math.abs(p.y - STOP), e = s.up.horn * 3, q = (a < 32 + e ? 1 : a < 55 ? .65 : .2) * .5 + (b < 28 + e ? 1 : b < 55 ? .65 : .15) * .5; p.sum += q; p.q = q; p.st = 'park'; p.c = 0; s.hold = null; q > .9 ? ok(s, 0, -60, '딱 맞아요!') : q > .6 ? ok(s, 0, -60, '좋아요') : no(s, 0, -60, a > 55 ? '선에서 벗어났어요' : p.y > STOP ? '너무 갔어요' : '너무 일러요'); },
    down(s, p, x, y) { if (p.st === 'roll' && x > 370 && y > 60 && p.y > -120) this.end(s, p); },
    step(s, p, dt) { p.c += dt; if (p.st === 'park') { if (p.c > 1.1) { if (++p.i >= 3) { p.i = 2; p.c = -9; G.done(s, p.sum / 3 * 1.03); } else this.set(s, p); } return; } const v = s.cfg.v, w = Math.sin(p.c * 1.3 + p.m) * (22 + v * 26), h = s.hold, go = h && h.x < 370 ? clamp(h.x, -320, 320) * .95 : 0; p.vx += (go - p.vx) * Math.min(1, dt * 5); p.x = clamp(p.x + (p.vx + w) * dt, -330, 330); p.y += (56 + v * 17) * dt; if (p.y > STOP + 85) this.end(s, p); } },
  birds: { icon: '📣', tell: '새가 모인 곳을 톡! 소리로 훠이훠이 쫓아요',
    open(s, p) { p.n = 12; p.i = 0; p.b = []; p.next = .3; p.hit = 0; p.tot = 0; p.cd = 0; p.wave = []; p.R = 118 + s.up.horn * 12; p.life = 3.3 - s.cfg.v * .62; },
    down(s, p, x, y) { if (p.cd > 0) return; p.cd = .42; const c = p.b.filter(b => !b.off && dist(b.x, b.y, x, y) < p.R); p.wave.push({ x, y, u: 0, on: c.length }); c.forEach(b => { b.off = .01; b.d = b.x < x ? -1 : 1; p.hit++; }); if (c.length) ok(s, x, y, c.length > 2 ? `${c.length}마리 훠이!` : ''); else no(s, x, y, '여기엔 새가 없어요'); },
    step(s, p, dt) { p.cd -= dt; for (const w of p.wave) w.u += dt; p.wave = p.wave.filter(w => w.u < .5); if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 2 - s.cfg.v * .42; p.i++; const k = 1 + Math.floor(s.rng() * (1.6 + s.cfg.v * 1.3)), x = -440 + s.rng() * 880, y = -90 + s.rng() * 300; for (let i = 0; i < k; i++) { p.tot++; const a = i * 6.28 / k + s.rng(), l = k > 1 ? 62 : 0; p.b.push({ x: x + Math.cos(a) * l, y: y + Math.sin(a) * l * .8, u: -.5, off: 0, k: Math.floor(s.rng() * 2) }); } }
      let sad = 0; for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.u += dt; if (b.u > p.life) { b.off = .01; b.d = 1; sad = b; } } if (sad) no(s, sad.x, sad.y, '새가 오래 앉았어요'); p.b = p.b.filter(b => b.off < .8); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.07); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 공항', moreTime: 230, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LANES, STOP };
