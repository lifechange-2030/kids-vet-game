// 파일럿 게임의 규칙 (이륙, 하늘 고리, 착륙, 관제탑, 구호품, 관제사 말 외우기)
if (typeof module !== 'undefined') var { makeCore, swipePlay, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { wing: [60, 120, 200], eng: [60, 120, 200], radar: [60, 120] };
const ROUNDS = {
  jeju: { say: '제주도로 출발해요!', e: '🍊', name: '제주도', bg: '#8fd3f7', land: '#7ccf7a' }, paris: { say: '에펠탑을 보러 가요', e: '🗼', name: '파리', bg: '#b9c8f5', land: '#a6d08c' },
  egypt: { say: '사막을 건너 이집트로!', e: '🐪', name: '이집트', bg: '#ffd9a0', land: '#ecc06a' }, york: { say: '뉴욕까지 멀리 날아요', e: '🗽', name: '뉴욕', bg: '#a3d5f0', land: '#9db4c7' },
  sydney: { say: '캥거루 나라 호주예요', e: '🦘', name: '시드니', bg: '#a0e0ea', land: '#e0a766' }, kenya: { say: '사자가 사는 케냐로!', e: '🦁', name: '케냐', bg: '#ffc58f', land: '#c9b356' },
  pole: { say: '꽁꽁 추운 남극이에요', e: '🐧', name: '남극', bg: '#cfe6fb', land: '#ffffff' }, hawaii: { say: '화산섬 하와이예요!', e: '🌋', name: '하와이', bg: '#8fe0dc', land: '#63bf7d' }
};
const DAYS = [
  { name: '첫 비행', time: 95, need: 4, v: 1.05, list: [['jeju', 'fly', 'lift'], ['sydney', 'fly']], hint: '손가락을 따라 비행기가 움직여요' },
  { name: '활주로를 달려', time: 110, need: 4, v: 1.15, list: [['paris', 'lift', 'land'], ['egypt', 'fly', 'land']], hint: '초록 칸에서 위로 쓱!' },
  { name: '관제탑에 서다', time: 125, need: 4, v: 1.25, list: [['york', 'radar', 'fly'], ['kenya', 'land', 'radar']], hint: '같은 색 활주로로 길을 그려요' },
  { name: '구호품 배달', time: 130, need: 4, v: 1.35, list: [['pole', 'drop', 'land'], ['hawaii', 'drop', 'radar']], hint: '배가 갈 곳을 미리 봐요' },
  { name: '바쁜 하늘', time: 145, need: 6, v: 1.5, list: [['paris', 'tower', 'fly'], ['jeju', 'drop'], ['sydney', 'tower', 'lift']], hint: '관제사 말을 잘 외워요' },
  { name: '먹구름 속으로', time: 150, need: 6, v: 1.6, list: [['egypt', 'land', 'tower'], ['york', 'radar', 'drop'], ['pole', 'fly']], hint: '흔들려도 침착하게!' },
  { name: '빠른 비행기', time: 155, need: 6, v: 1.72, list: [['hawaii', 'tower', 'land'], ['kenya', 'radar', 'fly'], ['jeju', 'lift', 'drop']], hint: '더 빨리 날아요' },
  { name: '세계 일주', time: 150, need: 6, v: 1.82, list: [['paris', 'radar', 'tower'], ['sydney', 'drop'], ['egypt', 'land', 'fly']], hint: '여러 나라를 돌아요' },
  { name: '태풍을 피해', time: 160, need: 6, v: 1.92, list: [['york', 'lift', 'tower'], ['hawaii', 'land', 'drop'], ['pole', 'radar', 'fly']], hint: '바람이 거세요' },
  { name: '기장님이 되다', time: 180, need: 7, v: 2.0, list: [['jeju', 'land', 'tower', 'fly'], ['kenya', 'drop', 'radar'], ['paris', 'tower', 'land']], hint: '승객 모두 안전하게!' }
];
const PX = -330, SEA = 205, FALLT = 1.25, RUN = [[-200, 70], [200, 70]], BT = (r, c) => [-150 + c * 165, -45 + r * 112];
const CALL = [['⬅️', '⬆️', '➡️', '↩️'], ['1000', '2000', '3000', '4000'], ['🐢', '🐇', '🐎', '🚀']], CNAME = [['왼쪽', '똑바로', '오른쪽', '되돌아'], ['높이 1000', '높이 2000', '높이 3000', '높이 4000'], ['거북이처럼', '토끼처럼', '말처럼', '로켓처럼']];
const glide = u => Math.max(0, 360 * (1 - u / .88));
const PLAYS = {
  fly: { icon: '🌈', tell: '손가락을 위아래로! 고리를 지나고 먹구름은 피해요',
    open(s, p, v, r) { p.V = 290 + v * 75; p.d = 0; p.y = 0; p.to = 0; p.got = 0; p.inv = 0; let y = 0; p.ring = Array.from({ length: 12 }, (_, i) => { y = clamp(y + (r() - .5) * (300 + v * 90), -185, 195); return { x: 750 + i * 430, y }; }); p.foe = p.ring.slice(1).map((q, i) => { const m = (q.y + p.ring[i].y) / 2, g = 175 - v * 40; let y = m + (r() < .5 ? -1 : 1) * (g + r() * 70); if (y < -205 || y > 215) y = 2 * m - y; return { x: q.x - 215, y: clamp(y, -205, 215), k: r() < .4 ? 'bird' : 'storm' }; }); },
    move(s, p, x, y) { p.to = clamp(y, -210, 225); },
    step(s, p, dt) { p.d += p.V * dt; p.y += (p.to - p.y) * Math.min(1, dt * (6 + s.up.wing)); p.inv = Math.max(0, p.inv - dt); for (const q of p.ring) if (!q.on && !q.no && q.x - p.d < 0) { if (Math.abs(q.y - p.y) < 58) { q.on = 1; p.got++; s.ev.push({ k: 'snap', x: PX, y: p.y - 40, s: p.got % 4 ? '' : `${p.got}개!` }); } else { q.no = 1; s.ev.push({ k: 'no', x: PX, y: p.y - 60, s: '놓쳤어요' }); } } for (const f of p.foe) if (!p.inv && Math.hypot(f.x - p.d, f.y - p.y) < 62) { p.inv = 1.2; p.bad += .07; s.ev.push({ k: 'no', x: PX, y: p.y - 60, s: f.k === 'bird' ? '새다!' : '우르릉!' }); } if (p.d > p.ring[11].x + 330) G.done(s, p.got / 12); } },
  lift: { icon: '🛫', tell: '꾹 눌러 달리다가 초록 칸에서 위로 쓱!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.sp = 0; p.d = 0; p.gap = 0; p.z = .62 + s.rng() * .24; p.zw = .105 - s.cfg.v * .02 + s.up.eng * .012; },
    end(s, p, q, w) { p.q = q; p.sum += q; p.gap = .01; s.ev.push(q > .6 ? { k: 'ok', x: -100, y: -90, s: w } : { k: 'no', x: -100, y: -90, s: w }); },
    move(s, p, x, y) { if (p.gap || s.hold.y0 - y < 80 || p.sp < .15) return; const e = p.sp - p.z, a = Math.abs(e); this.end(s, p, a < p.zw ? 1 : a < p.zw * 2 ? .65 : .25, a < p.zw ? '완벽한 이륙!' : a < p.zw * 2 ? '떴어요!' : e < 0 ? '너무 느려요' : '너무 빨라요'); if (p.q < .3) p.low = 1; },
    step(s, p, dt) { if (p.gap) { if ((p.gap += dt) > 1.4) { if (++p.i >= 3) { p.i = 2; G.done(s, p.sum / 3 - slow(p.t, 22, 50)); } else { p.low = 0; this.set(s, p); } } return; } p.sp = clamp(p.sp + (s.hold ? .26 + s.cfg.v * .09 : -.35) * dt, 0, 1); p.d += p.sp * dt * .2; if (p.d >= 1) { p.low = 1; this.end(s, p, .15, '활주로가 끝났어요'); } } },
  land: { icon: '🛬', tell: '꾹 누르면 둥실, 떼면 내려가요. 바퀴를 살살!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p, 0, 360); }, set(s, p, u, h) { p.u = u; p.h = h; p.vy = -40; p.ok = 0; p.all = 0; p.gap = 0; },
    step(s, p, dt) { if (p.gap) { p.u += dt * .06 * Math.max(0, 1 - p.gap); if ((p.gap += dt) > 1.5) { if (++p.i >= 2) { p.i = 1; G.done(s, p.sum / 2); } else this.set(s, p, 0, 360); } return; }
      const v = s.cfg.v; p.u += dt / (8.6 - v * 1.1); p.vy = clamp(p.vy + (s.hold ? 190 : -165 + s.up.wing * 8) * dt, -150, 95); p.h = Math.min(420, p.h + p.vy * dt); if (p.u < .86) { p.all += dt; if (Math.abs(p.h - glide(p.u)) < 62) p.ok += dt; }
      if (p.h <= 0) { p.h = 0; if (p.u < .8) { p.vy = 80; p.bad += .05; s.ev.push({ k: 'no', x: 0, y: 60, s: '아직 활주로가 아니에요!' }); return; } const q = p.vy > -72 ? 1 : p.vy > -108 ? .65 : .3; p.sum += .5 * Math.min(1, p.ok / p.all * 1.25) + .5 * q; p.q = q; p.gap = .01; s.ev.push(q > .5 ? { k: 'ok', x: 0, y: -60, s: q === 1 ? '사뿐히 착륙!' : '덜컹, 착륙!' } : { k: 'no', x: 0, y: -60, s: '쿵! 너무 세요' }); } else if (p.u > 1.14) { p.bad += .1; s.ev.push({ k: 'no', x: 0, y: -60, s: '한 바퀴 돌아요' }); this.set(s, p, .55, 170); } } },
  radar: { icon: '📡', tell: '비행기에서 같은 색 활주로까지 길을 그려요',
    open(s, p, v) { p.pl = []; p.n = v > 1.45 ? 9 : 7; p.out = 0; p.got = 0; p.next = 0; p.hit = 0; },
    down(s, p, x, y) { const a = p.pl.filter(a => !a.in).map(a => [a, dist(x, y, a.x, a.y)]).filter(a => a[1] < 78).sort((a, b) => a[1] - b[1])[0]; if (a) { s.hold.a = a[0]; a[0].path = []; a[0].ok = 0; s.ev.push({ k: 'grab' }); } },
    move(s, p, x, y) { const a = s.hold.a; if (!a || a.in) return; const l = a.path[a.path.length - 1] || [a.x, a.y]; if (dist(x, y, ...l) > 16) a.path.push([x, y]); const i = RUN.findIndex(q => dist(x, y, ...q) < 58); if (i === a.c) { a.path.push(RUN[i].slice()); a.ok = 1; s.hold = null; s.ev.push({ k: 'snap', x, y, s: '' }); } else if (i >= 0 && !s.hold.no) { s.hold.no = 1; s.ev.push({ k: 'no', x, y: y - 50, s: '다른 색이에요' }); } },
    step(s, p, dt) { const V = 48 + s.cfg.v * 20 - s.up.radar * 5; if (p.out < p.n && (p.next -= dt) <= 0) { p.next = 3.3 - s.cfg.v * .7; const k = p.out++ % 4, r = s.rng() * 2 - 1, x = k === 0 ? -540 : k === 1 ? 540 : r * 430, y = k < 2 ? r * 190 + 30 : k === 2 ? -215 : 275, a = Math.atan2(30 - y + r * 60, -x); p.pl.push({ x, y, a, c: s.rng() < .5 ? 0 : 1, path: [], safe: 1.2 }); s.ev.push({ k: 'ask' }); }
      for (const a of p.pl) { a.safe -= dt; if (a.in) { a.in += dt; continue; } let g = V * dt; while (a.path.length && g > 0) { const q = a.path[0], d = dist(a.x, a.y, ...q); if (d > .5) a.a = Math.atan2(q[1] - a.y, q[0] - a.x); if (d <= g) { a.x = q[0]; a.y = q[1]; g -= d; a.path.shift(); if (!a.path.length && a.ok) { a.in = .01; p.got++; s.ev.push({ k: 'ok', x: a.x, y: a.y - 40, s: '착륙!' }); } } else { a.x += Math.cos(a.a) * g; a.y += Math.sin(a.a) * g; g = 0; } } if (g > 0 && !a.in) { a.x += Math.cos(a.a) * g; a.y += Math.sin(a.a) * g; } if (Math.abs(a.x) > 550) { a.a = Math.PI - a.a; a.x = clamp(a.x, -549, 549); } if (a.y < -225 || a.y > 288) { a.a = -a.a; a.y = clamp(a.y, -224, 287); } }
      p.pl = p.pl.filter(a => !(a.in > .7)); for (const a of p.pl) for (const b of p.pl) if (a !== b && !a.in && !b.in && a.safe < 0 && b.safe < 0 && dist(a.x, a.y, b.x, b.y) < 50) { a.safe = b.safe = 2.5; p.hit++; p.bad += .12; s.ev.push({ k: 'no', x: a.x, y: a.y - 40, s: '아슬아슬!' }); }
      if (p.got >= p.n) G.done(s, 1 - slow(p.t, p.n * 4.6, 45)); } },
  drop: { icon: '📦', tell: '배가 갈 곳을 보고 톡! 상자를 떨어뜨려요',
    open(s, p) { p.i = 0; p.sum = 0; p.log = []; this.set(s, p); }, set(s, p) { const r = s.rng; p.x = -640; p.V = 300 + s.cfg.v * 55; p.w = (r() - .5) * 90 * s.cfg.v; p.tx = -120 + r() * 420; p.tv = (r() < .5 ? -1 : 1) * (25 + r() * 45 * s.cfg.v); p.box = null; p.gap = 0; },
    down(s, p) { if (p.box || p.gap || p.x < -560 || p.x > 600) return; p.box = { x0: p.x, u: 0 }; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { p.x += p.V * dt; p.tx += p.tv * dt; if (p.gap) { if ((p.gap += dt) > .9) { if (++p.i >= 6) { p.i = 5; G.done(s, p.sum / 6); } else this.set(s, p); } return; } if (p.box) { p.box.u += dt / FALLT; if (p.box.u >= 1) { const d = Math.abs(p.box.x0 + p.w * FALLT - p.tx), W = 58 + s.up.radar * 7, q = d < W ? 1 : d < W * 1.9 ? .6 : 0; p.sum += q; p.log.push(q); p.gap = .01; s.ev.push(q ? { k: 'ok', x: p.tx, y: SEA - 90, s: q === 1 ? '정확해요!' : '건졌어요!' } : { k: 'no', x: p.tx, y: SEA - 90, s: '풍덩!' }); } } else if (p.x > 660) { p.log.push(0); p.gap = .01; s.ev.push({ k: 'no', x: 0, y: -60, s: '지나쳤어요' }); } } },
  tower: { icon: '🎧', tell: '',
    open(s, p) { p.i = 0; this.set(s, p); }, set(s, p) { p.want = [0, 1, 2].map(() => Math.floor(s.rng() * 4)); p.sel = [-1, -1, -1]; p.show = 3 - s.cfg.v * .75 + s.up.radar * .4; p.gap = 0; p.no = null; s.ev.push({ k: 'ask' }); },
    down(s, p, x, y) { if (p.show > 0 || p.gap) return; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const q = BT(r, c); if (p.sel[r] < 0 && Math.abs(q[0] - x) < 76 && Math.abs(q[1] - y) < 50) { if (p.want[r] === c) { p.sel[r] = c; s.ev.push({ k: 'snap', x: q[0], y: q[1], s: '' }); if (p.sel.every(v => v >= 0)) { p.gap = .01; s.ev.push({ k: 'ok', x: 0, y: -120, s: '알았다, 오버!' }); } } else { p.bad += .08; p.show = 1.3; s.ev.push({ k: 'no', x: q[0], y: q[1] - 40, s: '다시 들어요' }); } return; } } },
    step(s, p, dt) { if (p.show > 0) p.show -= dt; if (p.gap && (p.gap += dt) > .9) { if (++p.i >= 4) { p.i = 3; p.gap = 0; G.done(s, 1 - slow(p.t, 28, 40)); } else this.set(s, p); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '세계 비행', moreTime: 200 });
if (typeof module !== 'undefined') module.exports = { G, PX, SEA, FALLT, RUN, BT, CALL, CNAME, glide };
