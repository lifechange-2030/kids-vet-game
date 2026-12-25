// 분장 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
// 좌표는 얼굴 가운데가 (0,0), 얼굴은 가로 150 세로 175인 타원이다
const FACE = [0, 0, 150, 175], CELL = 12;
const UPGRADES = { steady: [60, 120, 200], sponge: [60, 120], candy: [60, 120, 200] };
const freshUp = () => ({ steady: 0, sponge: 0, candy: 0 });
// mix: [빨강, 노랑, 파랑, 하양] 비율, area: 칠할 타원들, lines: 따라 그릴 선, sym: 오른쪽 선(왼쪽은 뒤집은 모양), parts: 소품
const CHARS = [
  { id: 'cat', name: '고양이', mix: [1, 0, 0, 1], area: [[0, 62, 82, 56]], lines: [[[-36, 74], [-18, 90], [0, 74], [18, 90], [36, 74]]], sym: [[[78, 40], [138, 20]], [[84, 62], [142, 62]], [[78, 84], [134, 104]]], parts: [['ear', -98, -168], ['ear', 98, -168]] },
  { id: 'rabbit', name: '토끼', mix: [1, 0, 0, 2], area: [[0, 66, 74, 52]], lines: [[[-36, 84], [-14, 74], [0, 52], [14, 74], [36, 84]]], sym: [[[30, -64], [60, -82], [94, -62]], [[80, 52], [138, 40]], [[80, 78], [134, 88]]], parts: [['bunny', -62, -225], ['bunny', 62, -225]] },
  { id: 'tiger', name: '호랑이', mix: [1, 1, 0, 0], area: [FACE], lines: [[[-46, -132], [0, -112], [46, -132]], [[-34, -98], [0, -80], [34, -98]]], sym: [[[144, -24], [118, -10], [94, -16]], [[146, 20], [118, 32], [92, 22]], [[132, 70], [106, 72], [82, 56]]], parts: [['ear', -98, -168], ['ear', 98, -168]] },
  { id: 'butterfly', name: '나비', mix: [1, 0, 1, 0], area: [[-68, -20, 74, 68], [68, -20, 74, 68]], lines: [[[0, -74], [0, -20], [0, 58]]], sym: [[[16, -34], [60, -88], [124, -66], [132, -6], [84, 40], [18, 10]], [[8, -84], [22, -116], [52, -126]]], parts: [['gem', 0, -100]] },
  { id: 'clown', name: '광대', mix: [2, 1, 0, 0], area: [[0, 94, 90, 46]], lines: [[[-64, 72], [-30, 116], [0, 126], [30, 116], [64, 72]]], sym: [[[58, -92], [58, -54]], [[58, 10], [58, 46]], [[92, 20], [108, 40], [128, 22]]], parts: [['nose', 0, 34], ['hat', 0, -215]] },
  { id: 'robot', name: '로봇', mix: [0, 0, 1, 1], area: [[0, 66, 140, 106]], lines: [[[-104, -78], [0, -78], [104, -78]], [[-40, 142], [0, 142], [40, 142]]], sym: [[[92, -66], [98, 14], [142, 16]], [[42, 52], [98, 56], [98, 108]]], parts: [['antenna', 0, -215], ['bolt', -160, 6], ['bolt', 160, 6]] },
  { id: 'zombie', name: '좀비', mix: [0, 2, 1, 0], area: [FACE], lines: [[[-84, -106], [-52, -88], [-20, -110], [12, -88], [44, -110], [80, -90]]], sym: [[[24, 0], [58, 26], [94, 0]], [[80, 46], [116, 80]], [[116, 44], [80, 82]]], parts: [['bolt', -160, 40], ['bolt', 160, 40]] },
  { id: 'dragon', name: '용', mix: [0, 1, 1, 0], area: [FACE], lines: [[[-28, -116], [0, -140], [28, -116]], [[-28, -84], [0, -108], [28, -84]]], sym: [[[24, -58], [62, -86], [106, -56]], [[92, 24], [110, 46], [130, 24]], [[70, 54], [90, 78], [110, 54]]], parts: [['horn', -88, -190], ['horn', 88, -190]] },
  { id: 'queen', name: '눈의 여왕', mix: [0, 0, 1, 2], area: [[0, -24, 142, 58]], lines: [[[0, -152], [0, -98]], [[-28, -138], [28, -112]], [[28, -138], [-28, -112]]], sym: [[[84, 46], [120, 30], [128, 62], [100, 70], [104, 50]], [[96, -76], [128, -94]]], parts: [['crown', 0, -200]] },
  { id: 'alien', name: '외계인', mix: [1, 0, 1, 1], area: [FACE], lines: [[[0, -136], [28, -108], [0, -80], [-28, -108], [0, -136]]], sym: [[[80, 44], [116, 30], [126, 64], [96, 72], [100, 52]], [[26, -60], [60, -76], [98, -54]]], parts: [['antenna', -62, -210], ['antenna', 62, -210]] },
  { id: 'pirate', name: '해적', mix: [1, 1, 1, 0], area: [[0, 112, 112, 60]], lines: [[[-108, 8], [-84, 32], [-64, 62]]], sym: [[[6, 64], [46, 50], [92, 66]], [[28, -64], [60, -80], [96, -60]]], parts: [['patch', 58, -20], ['pirate', 0, -195]] },
  { id: 'fairy', name: '꽃의 요정', mix: [2, 0, 0, 1], area: [[-90, 46, 48, 44], [90, 46, 48, 44]], lines: [[[0, -152], [24, -128], [0, -104], [-24, -128], [0, -152]]], sym: [[[128, -52], [100, -86], [66, -76], [40, -104]], [[112, -26], [138, -6], [120, 10]]], parts: [['wreath', 0, -180]] }
];
// n: 배우 수, need: 필요한 박수, mix: 0 색을 받음 1 섞는 법 보임 2 색만 보임, guide: 소품 자리 2 늘 1 잠깐
const DAYS = [
  { name: '고양이 수염', time: 45, n: 2, need: 4, cast: [0, 1], mix: 0, guide: 2, hint: '점선을 따라 쓱!' },
  { name: '물감 섞기', time: 60, n: 2, need: 4, cast: [2, 3], mix: 1, guide: 2, hint: '물감을 톡톡 섞어 색을 만들어요' },
  { name: '짜잔! 소품', time: 68, n: 3, need: 6, cast: [4, 0, 5], mix: 1, parts: true, guide: 2, hint: '소품을 끌어다 붙여요' },
  { name: '거울 속 반쪽', time: 58, n: 3, need: 6, cast: [7, 1, 3], mix: 1, parts: true, mirror: true, guide: 2, hint: '왼쪽을 뒤집어 오른쪽에 그려요' },
  { name: '에취! 재채기', time: 60, n: 3, need: 6, cast: [6, 8, 2], mix: 1, parts: true, sneeze: 6, guide: 2, hint: '재채기하려고 하면 손을 떼요!' },
  { name: '색만 보고', time: 50, n: 3, need: 7, cast: [9, 11, 4], mix: 2, parts: true, mirror: true, guide: 1, hint: '무슨 색을 섞은 걸까요?' },
  { name: '수다쟁이 배우', time: 50, n: 3, need: 7, cast: [10, 7, 5], mix: 2, parts: true, mirror: true, move: 1, guide: 1, hint: '배우가 가만히 있질 않아요' },
  { name: '바쁜 대기실', time: 52, n: 3, need: 7, cast: [8, 6, 9], mix: 2, parts: true, mirror: true, sneeze: 6, guide: 1, hint: '공연이 곧 시작돼요!' },
  { name: '특수 분장', time: 43, n: 3, need: 7, cast: [2, 10, 11], mix: 2, parts: true, mirror: true, sneeze: 7, move: 1, guide: 1, hint: '흔들흔들 에취! 집중해요' },
  { name: '대공연의 밤', time: 58, n: 4, need: 10, cast: [7, 3, 9, 8], mix: 2, parts: true, mirror: true, sneeze: 6, move: 1.2, guide: 1, hint: '배우 네 명! 최고의 무대를!' }
];
function dayOf(n) {
  if (n <= DAYS.length) return DAYS[n - 1];
  const k = n - DAYS.length; return { ...DAYS[9], name: `끝없는 공연 ${k}`, time: Math.max(48, 56 - k), cast: [0, 1, 2, 3].map(i => (k * 5 + i * 7) % 12), sneeze: k % 2 ? 6 : 0, move: k % 3 ? 1.2 : 0, hint: '오늘도 새로운 공연!' };
}
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ── 색 섞기 ──
const CUBE = { '000': [255, 255, 255], '100': [236, 58, 62], '010': [255, 213, 48], '001': [48, 112, 226], '110': [255, 140, 36], '011': [58, 176, 84], '101': [140, 74, 200], '111': [122, 78, 48] };
function mixColor([r, y, b, w]) {
  const m = Math.max(r, y, b), t = r + y + b + w; if (!t) return '#ffffff'; if (!m) return '#fdfdfd'; const p = [r / m, y / m, b / m], pale = w / t * .95, out = [0, 0, 0];
  for (const k in CUBE) { let q = 1; for (let i = 0; i < 3; i++) q *= k[i] === '1' ? p[i] : 1 - p[i]; CUBE[k].forEach((v, i) => out[i] += v * q); }
  return '#' + out.map(v => Math.round(v + (255 - v) * pale).toString(16).padStart(2, '0')).join('');
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const ratio = a => { const k = a.reduce(gcd) || 1; return a.map(v => v / k).join(); };

// ── 선 ──
function smooth(p) { // 점 사이를 부드럽게 잇고 7픽셀마다 나눈다
  const raw = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let u = 0; u < 1; u += .05) raw.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3))); } raw.push(p.at(-1));
  return even(raw, 7);
}
function even(raw, gap) { const out = [raw[0]]; let left = gap; for (let i = 1; i < raw.length; i++) { let a = raw[i - 1]; const b = raw[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= left) { a = [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d]; out.push(a); d -= left; left = gap; } left -= d; } if (left < gap * .7) out.push(raw.at(-1)); return out; }
const tuck = p => p.map(([x, y]) => { const d = Math.hypot(x / 150, y / 175); return d > .95 ? [x * .95 / d, y * .95 / d] : [x, y]; }); // 얼굴 밖으로 나간 점은 안쪽으로 당긴다
CHARS.forEach(c => { c.lines = c.lines.map(tuck); c.sym = c.sym.map(tuck); });
const flip = p => p.map(([x, y]) => [-x, y]);
const inAny = (area, x, y) => area.some(([cx, cy, a, b]) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1);
function apart(a, b) { const near = (p, q) => p.reduce((s, u) => s + Math.min(...q.map(v => Math.hypot(u[0] - v[0], u[1] - v[1]))), 0) / p.length; return Math.max(near(a, b), near(b, a)); }

// ── 분장 순서 ──
function stepsOf(ch, cfg) {
  const out = [], L = ch.lines.map(smooth), R = ch.sym.map(smooth);
  if (cfg.mix) out.push({ k: 'mix' }); out.push({ k: 'fill' });
  if (cfg.mirror) out.push({ k: 'trace', lines: L }, { k: 'mirror', lines: R }); else out.push({ k: 'trace', lines: [...L, ...R.flatMap(p => [p, flip(p)])] });
  if (cfg.parts) out.push({ k: 'parts' }); return out;
}
function newDay(n, up = freshUp(), rng = Math.random) {
  const cfg = dayOf(n), s = { n, cfg, up, rng, t: 0, left: cfg.time, served: 0, claps: 0, money: 0, paint: [], ver: 0, off: { x: 0, y: 0 }, hold: null, ev: [], end: null, sid: 0, made: [] };
  newActor(s); return s;
}
function newActor(s) {
  s.ch = CHARS[s.cfg.cast[s.served]]; s.color = mixColor(s.ch.mix); s.skin = Math.floor(s.rng() * 3); s.hair = Math.floor(s.rng() * 4); s.steps = stepsOf(s.ch, s.cfg); s.si = 0; s.marks = []; s.paint = []; s.ver++; s.worn = [];
  s.phase = 'work'; s.at = 0; s.tick = s.cfg.sneeze ? 4 + s.rng() * 2 : 1e9; s.sneeze = 0; s.hold = null; begin(s);
}
function begin(s) {
  const p = s.now = { ...s.steps[s.si], t: 0, bad: 0, gone: 0 };
  if (p.k === 'mix') p.cup = [0, 0, 0, 0];
  if (p.k === 'fill') { p.cells = []; p.out = []; for (let x = -150; x <= 150; x += CELL) for (let y = -175; y <= 175; y += CELL) if (inAny([FACE], x, y)) (inAny(s.ch.area, x, y) ? p.cells : p.out).push({ x, y, on: false }); p.done = 0; p.spill = 0; }
  if (p.k === 'trace') { p.li = 0; p.i = 0; p.sum = 0; p.cnt = 0; }
  if (p.k === 'mirror') { p.left = p.lines.map((l, i) => i); p.sc = []; p.draw = null; p.lines.forEach(l => stroke(s, flip(l), 8, INKC)); }
  if (p.k === 'parts') { p.put = s.ch.parts.map(() => false); p.sc = []; }
}
const INKC = '#33233f';
const grade = v => v >= .9 ? 3 : v >= .75 ? 2 : 1;
function finish(s, v) { // 놀이 하나를 마친다
  v = Math.max(0, Math.min(1, v - s.now.bad)); s.marks.push(v); s.hold = null; s.ev.push({ k: 'step', g: grade(v), what: s.now.k });
  if (++s.si < s.steps.length) return begin(s);
  const m = s.marks.reduce((a, b) => a + b) / s.marks.length, c = grade(m); s.claps += c; s.served++; s.money += 8 + c * 8; s.phase = 'show'; s.at = 2.4; s.got = c; s.off = { x: 0, y: 0 }; s.made.push([s.ch.id, c]); s.now = { k: 'none' }; s.ev.push({ k: 'show', c });
}
function stroke(s, pts, r, c) { s.sid++; for (let i = 1; i < pts.length; i++) s.paint.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], r, c, s.sid]); }
const ink = (s, a, b, r, c) => s.paint.push([a[0], a[1], b[0], b[1], r, c, s.sid]);

// ── 물감 ──
const live = s => s.phase === 'work' && !s.end;
function tube(s, i) {
  const p = s.now; if (!live(s) || p.k !== 'mix') return false; p.cup[i]++; s.ev.push({ k: 'drop', i });
  if (ratio(p.cup) === ratio(s.ch.mix)) finish(s, 1 - p.gone * .12); else if (p.cup.reduce((a, b) => a + b) >= 6) wash(s); return true;
}
function wash(s) { const p = s.now; if (!live(s) || p.k !== 'mix' || !p.cup.some(Boolean)) return false; p.cup = [0, 0, 0, 0]; p.gone++; s.ev.push({ k: 'wash' }); return true; }

// ── 손가락 ──
const spongeOf = s => 34 + s.up.sponge * 9;
function down(s, x, y) {
  if (!live(s)) return; const p = s.now, q = [x - s.off.x, y - s.off.y]; if (p.k === 'mix' || p.k === 'parts' || p.k === 'none') return;
  if (s.sneeze > 0 && s.sneeze < .45) return;
  if (p.k === 'trace') { const l = p.lines[p.li], d = j => Math.hypot(l[j][0] - q[0], l[j][1] - q[1]); if (!p.i && d(l.length - 1) < d(0)) l.reverse(); if (d(p.i) > 46) { s.ev.push({ k: 'start' }); return; } }
  s.sid++; s.hold = { x, y, p: q }; if (p.k === 'mirror') p.draw = [q]; if (p.k === 'fill') dab(s, q, q);
}
function grab(s, i, x, y) { if (!live(s) || s.now.k !== 'parts' || s.now.put[i]) return false; s.hold = { part: i, x, y }; s.ev.push({ k: 'grab' }); return true; }
function move(s, x, y) { const h = s.hold; if (!h) return; h.x = x; h.y = y; if (h.part === undefined) work(s); }
function work(s) {
  const h = s.hold, p = s.now; let q = [h.x - s.off.x, h.y - s.off.y]; const a = h.p, L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 2) return;
  if (p.k === 'fill') { h.p = q; dab(s, a, q); return; }
  if (p.k === 'mirror') { h.p = q; p.draw.push(q); ink(s, a, q, 8, INKC); return; }
  if (p.k !== 'trace') return;
  const l = p.lines[p.li], m = Math.ceil(L / 7); let last = a;
  for (let k = 1; k <= m; k++) {
    let u = [a[0] + (q[0] - a[0]) * k / m, a[1] + (q[1] - a[1]) * k / m], best = p.i, bd = 1e9; for (let j = p.i; j <= Math.min(l.length - 1, p.i + 5); j++) { const d = Math.hypot(l[j][0] - u[0], l[j][1] - u[1]); if (d < bd) { bd = d; best = j; } }
    if (bd > 46) { p.bad += .05; s.hold = null; s.ev.push({ k: 'off' }); return; }
    const pull = s.up.steady * .2; u = [u[0] + (l[best][0] - u[0]) * pull, u[1] + (l[best][1] - u[1]) * pull]; p.i = best; p.sum += bd * (1 - pull); p.cnt++; ink(s, last, u, 8, INKC); last = u;
    if (p.i >= l.length - 2) { ink(s, last, l.at(-1), 8, INKC); p.i = 0; p.li++; s.hold = null; s.ev.push({ k: 'line', left: p.lines.length - p.li }); if (p.li >= p.lines.length) finish(s, 1 - Math.max(0, p.sum / p.cnt - 3) / 22); return; }
  }
  h.p = q;
}
function dab(s, a, b) {
  const p = s.now, R = spongeOf(s), m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14) || 1; ink(s, a, [b[0] + .1, b[1]], R * 2, s.color);
  for (let i = 0; i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, y = a[1] + (b[1] - a[1]) * i / m; for (const c of p.cells) if (!c.on && Math.hypot(c.x - x, c.y - y) < R) { c.on = true; p.done++; } for (const c of p.out) if (!c.on && Math.hypot(c.x - x, c.y - y) < 27) { c.on = true; p.spill++; } }
  s.ev.push({ k: 'dab', x: b[0], y: b[1] }); if (p.done >= p.cells.length * .96) { p.full = true; finish(s, 1 - Math.max(0, p.spill / p.cells.length - .2) * .8); }
}
function up(s) {
  const h = s.hold, p = s.now; s.hold = null; if (!h || !live(s)) return;
  if (h.part !== undefined) {
    const [k, tx, ty] = s.ch.parts[h.part], x = h.x - s.off.x, y = h.y - s.off.y, d = Math.hypot(x - tx, y - ty); if (d > 75) { if (d < 330) { p.bad += .06; p.peek = .9; s.ev.push({ k: 'miss' }); } return; }
    p.put[h.part] = true; p.sc.push(1 - Math.max(0, d - 8) / 80); s.worn.push([k, x, y, tx < 0 ? -1 : 1]); s.ev.push({ k: 'stick', x, y }); if (p.put.every(Boolean)) finish(s, p.sc.reduce((a, b) => a + b) / p.sc.length); return;
  }
  if (p.k === 'mirror' && p.draw) {
    const d = even(p.draw, 7); p.draw = null; const got = p.left.map(i => ({ i, m: d.length > 2 ? apart(d, p.lines[i]) : 999 })).sort((a, b) => a.m - b.m)[0];
    if (got.m > 40) { s.paint = s.paint.filter(q => q[6] !== s.sid); s.ver++; if (d.length > 3) { p.bad += .05; p.peek = 1; s.ev.push({ k: 'again' }); } return; }
    p.left = p.left.filter(i => i !== got.i); p.sc.push(1 - Math.max(0, got.m - 7) / 36); s.ev.push({ k: 'line', left: p.left.length }); if (!p.left.length) finish(s, p.sc.reduce((a, b) => a + b) / p.sc.length);
  }
}
function step(s, dt) {
  if (s.end) return; s.t += dt; s.left -= dt;
  if (s.phase === 'show') { s.at -= dt; if (s.at <= 0) { if (s.served >= s.cfg.n) s.end = s.claps >= s.cfg.need ? 'win' : 'lose'; else { newActor(s); s.ev.push({ k: 'enter' }); } } return; }
  const p = s.now; p.t += dt; if (p.peek > 0) p.peek -= dt;
  // 재채기: 1초 남짓 신호를 주고, 그때 손이 닿아 있으면 번진다
  if (s.sneeze > 0) {
    s.sneeze -= dt; if (s.sneeze <= .45 && !s.blew) { s.blew = true; const h = s.hold; s.ev.push({ k: 'achoo', hit: !!(h && h.part === undefined) }); if (h && h.part === undefined) { p.bad += .15; if (p.k !== 'fill') { ink(s, h.p, [h.p[0] + 60, h.p[1] - 40], 8, INKC); if (p.k === 'mirror') { s.paint = s.paint.filter(q => q[6] !== s.sid); s.ver++; p.draw = null; } } s.hold = null; } }
    if (s.sneeze <= 0) s.tick = s.cfg.sneeze * (.8 + s.rng() * .5) + s.up.candy * 1.5;
  } else if (p.k !== 'mix' && p.k !== 'parts') { s.tick -= dt; if (s.tick <= 0) { s.sneeze = 1.5 + s.up.candy * .25; s.blew = false; s.ev.push({ k: 'warn' }); } }
  const m = s.cfg.move || 0; s.off = { x: Math.sin(s.t * 1.7) * 13 * m, y: Math.sin(s.t * 2.9) * 5 * m }; if (s.sneeze > 0 && s.sneeze < .45) s.off.y += Math.sin(s.sneeze / .45 * Math.PI) * 44;
  if (s.hold && s.hold.part === undefined && m) work(s);
  if (s.left <= 0) s.end = s.claps >= s.cfg.need ? 'win' : 'lose';
}
const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.claps >= s.cfg.need + 1) + (s.claps >= s.cfg.n * 3);
const payOf = s => s.money + starsOf(s) * 10 + (s.end === 'win' ? Math.round(Math.max(0, s.left) / 3) : 0);
if (typeof module !== 'undefined') module.exports = { CHARS, DAYS, UPGRADES, FACE, freshUp, dayOf, seeded, mixColor, ratio, smooth, flip, apart, stepsOf, inAny, spongeOf, newDay, newActor, tube, wash, down, move, up, grab, step, starsOf, payOf };
