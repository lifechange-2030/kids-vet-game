// 분장 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-makeup-v1';
const fresh = () => ({ coins: 0, up: freshUp(), stars: {}, open: 1, sound: true, book: {}, album: [] });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, day = 1, act = null, paused = false, shake = 0, bits = [], banner = null, endT = 0, soundT = {}, flash = 0;

// ── 화면 ──
g = cv.getContext('2d');
function fit() {
  const k = Math.min(innerWidth / 1200, innerHeight / 750), r = Math.min(2, k * (devicePixelRatio || 1));
  stageEl.style.transform = `scale(${k}) translate(-50%,-50%)`; cv.width = Math.round(1200 * r); cv.height = Math.round(750 * r); cv.ratio = r;
}
addEventListener('resize', fit);

// ── 소리 ──
let au, noise, wail, beat = 0, beatT = 0;
function wake() {
  if (!au) {
    au = new (window.AudioContext || window.webkitAudioContext)(); noise = au.createBuffer(1, au.sampleRate, au.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wail = { o: au.createOscillator(), g: au.createGain() }; wail.g.gain.value = 0; wail.o.type = 'triangle'; wail.o.connect(wail.g).connect(au.destination); wail.o.start();
  }
  if (au.state !== 'running') au.resume();
}
function tone(f, len, vol = .12, type = 'triangle', wait = 0, to = f) {
  if (!au || !S.sound) return;
  const o = au.createOscillator(), v = au.createGain(), t = au.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(au.destination); o.start(t); o.stop(t + len);
}
function puff(len, freq, vol = .25) {
  if (!au || !S.sound) return;
  const n = au.createBufferSource(), f = au.createBiquadFilter(), v = au.createGain(), t = au.currentTime; n.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(au.destination); n.start(t); n.stop(t + len);
}
const song = (a, type, vol = .12, gap = .08) => a.forEach((f, i) => tone(f, .18, vol, type, i * gap));
const BASS = [147, 220, 185, 220, 131, 196, 165, 196], LEAD = [587, 740, 880, 0, 740, 880, 1175, 0, 523, 659, 784, 0, 988, 880, 784, 659];
function music(dt) {
  if (!au) return;
  const live = act && !act.end && !paused && S.sound && mode === 'play', warn = live && act.sneeze > .45;
  wail.g.gain.setTargetAtTime(warn ? .04 : 0, au.currentTime, .03); if (warn) wail.o.frequency.value = 900 - act.sneeze * 300 + Math.sin(T * 40) * 30;
  if (!live) return;
  beatT -= dt; if (beatT > 0) return;
  beatT = !act.free && act.left < 12 ? .12 : .17;
  tone(BASS[beat % 8], .12, .06); if (beat % 32 > 7 && LEAD[beat % 16]) tone(LEAD[beat % 16], .1, .026, 'triangle'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
const often = (k, gap) => { if (T - (soundT[k] || -9) < gap) return false; soundT[k] = T; return true; }; // 같은 소리가 겹쳐 시끄럽지 않게
const clapping = () => { for (let i = 0; i < 14; i++) setTimeout(() => puff(.04, 1600 + Math.random() * 1500, .16), i * 75 + Math.random() * 40); };

// ── 튀는 조각과 글자 ──
function burst(x, y, n, colors, v = 260) { for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 120, r: 4 + Math.random() * 8, c: colors[i % colors.length], t: 0, life: .4 + Math.random() * .5, gv: 700 }); } }
function pop(s, x, y, size = 38, c = '#fff') { bits.push({ s, x, y, vx: 0, vy: -60, r: size, c, t: 0, life: 1.1, gv: 0 }); }
function smoke(x, y, n) { for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * 70, y, vx: (Math.random() - .5) * 50, vy: -80 - Math.random() * 80, r: 14 + Math.random() * 14, c: 'rgba(80,70,75,.6)', t: 0, life: .9, gv: 0 }); }
function drawBits(dt) {
  for (const b of bits) {
    b.t += dt; b.vy += b.gv * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = 1 - b.t / b.life; if (u <= 0) continue;
    if (b.s) { g.globalAlpha = Math.min(1, u * 2); text(b.s, b.x, b.y, b.r * (b.t < .12 ? .6 + b.t * 4 : 1), b.c, 9); g.globalAlpha = 1; } else ball(b.x, b.y, b.r * u, b.c, 0);
  }
  bits = bits.filter(b => b.t < b.life);
}
const PARTY = ['#ffd43b', '#ff6fa8', '#45b4f2', '#3fcf9a'];
const REACT = {
  drop: e => { tone(420 + e.i * 110, .12, .1, 'sine', 0, 240 + e.i * 80); burst(1118, 446, 5, [PAINT[e.i]], 170); },
  wash: () => { puff(.3, 1400, .2); pop('다시 섞어 봐요', 1045, 330, 34); },
  dab: e => { if (often('dab', .1)) { puff(.05, 700 + Math.random() * 400, .16); burst(e.x + CX + act.off.x, e.y + CY + act.off.y, 1, [act.color], 110); } },
  start: () => { if (often('start', 1)) { tone(300, .1, .06); pop('노란 점에서 시작해요', CX, 676, 38); } },
  off: () => { song([330, 247], 'square', .09, .07); pop('앗, 선에서 벗어났어요', CX, 676, 38, '#ffb3bd'); },
  line: () => song([784, 1047], 'triangle', .08, .06),
  again: () => { song([330, 262], 'square', .1, .06); pop('왼쪽을 다시 봐요', CX, 676, 38, '#ffb3bd'); },
  grab: () => tone(660, .06, .08), miss: () => { song([330, 262], 'square', .1, .06); pop('조금 더 제자리로!', CX, 676, 38); },
  stick: e => { song([523, 1047], 'triangle', .1, .06); burst(e.x + CX, e.y + CY, 9, PARTY, 230); },
  step: e => { song([659, 880, 1175].slice(0, e.g), 'triangle', .11, .07); pop(['좋아요!', '멋져요!', '완벽해요!'][e.g - 1], CX, 170, 52, '#ffd43b'); },
  warn: () => { buzz(30); }, achoo: e => { puff(.35, 1900, .4); shake = e.hit ? 14 : 5; if (e.hit) { pop('번졌어요!', CX, 676, 48, '#ffb3bd'); buzz(120); } else pop('잘 피했어요!', CX, 676, 40, '#ffd43b'); for (let i = 0; i < 9; i++) bits.push({ x: CX + act.off.x, y: CY + 108, vx: (Math.random() - .5) * 420, vy: 60 + Math.random() * 160, r: 7, c: '#bfeaf5', t: 0, life: .6, gv: 200 }); },
  show: e => { S.book[act.ch.id] = Math.max(S.book[act.ch.id] || 0, e.c); song([523, 659, 784, 1047, 1319], 'square', .1, .07); clapping(); shake = 8; pop(['박수 짝!', '박수 짝짝!', '박수 짝짝짝!'][e.c - 1], CX, 690, 62, '#ffd43b'); for (let i = 0; i < e.c; i++) burst(CX - 180 + i * 180, 250, 16, PARTY, 420); buzz(60); },
  enter: () => { tone(988, .1, .08); tone(784, .16, .08, 'triangle', .1); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { steady: '차분한 붓', sponge: '큰 스펀지', candy: '코 사탕' };
function menu() {
  mode = 'menu'; act = null; bits = []; paused = false; banner = null;
  const n = DAYS.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>변신 분장실</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${DAYS.map((d, i) => `<button class="node ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? dayOf(S.open).name : '대공연을 마치면 끝없는 공연!'}</button></div>
    <div class="garage"><h2>도구 바꾸기</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${UPGRADES[k].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}<button class="btn free" id="free">자유 분장실</button></div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#free').onclick = () => { wake(); start(0); }; $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
const newFree = () => ({ free: true, cfg: { name: '자유 분장실' }, skin: Math.floor(Math.random() * 3), hair: Math.floor(Math.random() * 4), paint: [], worn: [], log: [], sid: 0, color: COLORS[0], size: 26, sym: true, sneeze: 0, drag: null, pen: null });
function start(n) {
  day = n; bits = []; paused = false; endT = 0; finger = null; mode = 'play'; act = n ? newDay(n, S.up) : newFree();
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: n ? act.cfg.hint : '마음대로 변신시켜 보세요!', t: 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || act.end) return;
  paused = true; finger = null; if (act.free) { act.pen = act.drag = null; } else act.hold = null;
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
const FACTS = ['영화 속 상처와 괴물 얼굴도 분장사가 만들어요. 특수 분장이라고 해요.', '빨강, 노랑, 파랑 물감을 섞으면 아주 많은 색을 만들 수 있어요.', '분장사는 먼저 종이에 얼굴 그림을 그려서 계획을 세워요.', '무대 분장은 멀리 앉은 관객도 보이게 진하게 해요.', '피부에 닿는 화장품은 먼저 조금만 발라 괜찮은지 확인해요.', '붓과 스펀지는 쓸 때마다 깨끗이 씻어야 해요.', '공연이 끝나면 분장을 꼼꼼히 지우는 것도 중요해요.', '하양을 섞으면 색이 연해지고, 여러 색을 많이 섞으면 어두워져요.', '긴 특수 분장은 몇 시간씩 걸리기도 해요.', '분장사는 대본을 읽고 그 인물에게 어울리는 얼굴을 생각해요.'];
function closing() {
  const s = act, n = starsOf(s), win = n > 0, earn = payOf(s);
  S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); } save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = `<div class="pill">박수 ${s.claps} / ${s.cfg.need}</div><div class="pill">배우 ${s.served}명</div>`;
  const v = popup(win ? `${starHtml(n)}<h2>공연 대성공!</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${FACTS[(day - 1) % FACTS.length]}</p><div class="row"><button class="btn go big" id="nx">다음 공연</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">분장실로</button></div>`
    : `<h2>박수가 조금 모자라요</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>${s.served < s.cfg.n ? '스펀지는 크게 쓱쓱, 선은 한 번에 그으면 빨라요.' : '점선에 가깝게 그릴수록 박수가 커져요.'}</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">도구 바꾸기</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1);
  v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let finger = null;
const busy = () => mode !== 'play' || paused || act.end;
const near = (p, q, w, h) => Math.abs(p.x - q.x) <= w && Math.abs(p.y - q.y) <= h;
cv.addEventListener('pointerdown', e => {
  wake(); if (busy() || finger !== null) return; const p = pos(e), s = act; let q;
  if (s.free) { if (freeDown(s, p)) finger = e.pointerId; return; }
  if (p.x > 890) {
    if (s.now.k === 'mix') { if (q = TUBES.find(q => near(p, q, 68, 62))) tube(s, q.i); else if (near(p, WASH, 145, 40)) wash(s); }
    else if (s.now.k === 'parts') { const i = s.ch.parts.findIndex((_, i) => near(p, trayAt(i), 138, 90)); if (i >= 0 && grab(s, i, p.x - CX, p.y - CY)) finger = e.pointerId; } return;
  }
  if (p.x > 312) { finger = e.pointerId; down(s, p.x - CX, p.y - CY); }
});
addEventListener('pointermove', e => { if (e.pointerId !== finger || busy()) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) { const p = pos(q); if (act.free) freeMove(act, p); else move(act, p.x - CX, p.y - CY); } });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId !== finger) return; finger = null; if (busy()) return; if (act.free) freeUp(act); else up(act); }));
// 자유 분장실: 칠하기, 소품 붙이기, 되돌리기, 사진
function freeInk(s, a, b) { s.paint.push([...a, ...b, s.size, s.color, s.sid]); if (s.sym) s.paint.push([-a[0], a[1], -b[0], b[1], s.size, s.color, -s.sid]); }
function freeDown(s, p) {
  let q; const c = [p.x - CX, p.y - CY];
  if (q = SWATCH.find(q => near(p, q, 36, 36))) { s.color = q.c; tone(620, .05, .08); return false; } if (q = SIZES.find(q => near(p, q, 44, 40))) { s.size = q.r; tone(520, .05, .08); return false; }
  if (q = SHELF.find(q => near(p, q, 50, 40))) { s.drag = { k: q.k, x: p.x, y: p.y }; tone(660, .06, .08); return true; }
  if (q = FBTN.find(q => near(p, q, 145, 38))) { freeButton(s, q.k); return false; } if (p.x < 312 || p.x > 885) return false;
  s.sid++; s.log.push('ink'); s.pen = c.map(Math.round); freeInk(s, s.pen, [s.pen[0], s.pen[1] + 1]); return true;
}
function freeMove(s, p) { if (s.drag) { s.drag.x = p.x; s.drag.y = p.y; return; } if (!s.pen) return; const c = [Math.round(p.x - CX), Math.round(p.y - CY)]; if (Math.hypot(c[0] - s.pen[0], c[1] - s.pen[1]) < 5) return; freeInk(s, s.pen, c); s.pen = c; if (often('dab', .1)) puff(.04, 800, .1); }
function freeUp(s) { s.pen = null; const d = s.drag; s.drag = null; if (!d || d.x < 330 || d.x > 870) return; const x = Math.round(d.x - CX), y = Math.round(d.y - CY); s.worn.push([d.k, x, y, x < 0 ? -1 : 1]); s.log.push('part'); song([523, 1047], 'triangle', .1, .06); burst(d.x, d.y, 9, PARTY, 230); }
function freeButton(s, k) {
  if (k === 'sym') { s.sym = !s.sym; tone(700, .06, .08); }
  if (k === 'undo') { const l = s.log.pop(); if (l === 'part') s.worn.pop(); if (l === 'ink') { s.paint = s.paint.filter(q => Math.abs(q[6]) !== s.sid); s.sid--; } tone(360, .08, .08); }
  if (k === 'next') { act = newFree(); REACT.enter(); }
  if (k === 'snap') { S.album.unshift({ skin: s.skin, hair: s.hair, paint: s.paint.slice(-3000), worn: [...s.worn] }); S.album.length = Math.min(2, S.album.length); save(); flash = 1; tone(1800, .05, .15, 'square'); puff(.12, 4000, .3); pop('찰칵!', CX, 170, 60, '#ffd43b'); }
}

// ── 매 순간 ──
function tick(dt) {
  T += dt;
  if (!paused && mode === 'play' && !act.free) { step(act, dt); act.ev.splice(0).forEach(e => REACT[e.k](e)); if (act.end) { endT += dt; if (endT > .9) closing(); } }
  music(dt); render(dt);
}
function hand(x, y) { at(x, y, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); }
const FIRST = { mix: 2, fill: 1, trace: 1, mirror: 4, parts: 3 };
function guide(s) { // 처음 만나는 놀이마다 손가락으로 알려 준다
  const p = s.now; if (s.phase !== 'work' || s.served || day !== FIRST[p.k] || s.hold) return; const u = T % 1.8 / 1.8, on = q => hand(CX + q[0] + 10, CY + q[1] + 30);
  if (p.k === 'mix') { const i = s.ch.mix.findIndex((v, i) => v > p.cup[i]); if (i >= 0) hand(TUBES[i].x + 14, TUBES[i].y + 40 + Math.sin(T * 7) * 6); }
  if (p.k === 'fill') { const [x, y, a, b] = s.ch.area[0]; on([x + Math.sin(u * TAU) * a * .7, y + (u - .5) * b]); }
  if (p.k === 'trace') { const l = p.lines[p.li]; on(l[Math.floor(p.i + u * (l.length - 1 - p.i))]); }
  if (p.k === 'mirror') { const l = p.lines[p.left[0]]; p.peek = Math.max(p.peek || 0, .5); on(l[Math.floor(u * (l.length - 1))]); }
  if (p.k === 'parts') { const i = p.put.indexOf(false), q = trayAt(i), c = s.ch.parts[i]; hand(q.x + (CX + c[1] - q.x) * u, q.y + (CY + c[2] - q.y) * u + 24); }
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = g.lineCap = 'round';
  shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu' || !act) {
    g.fillStyle = '#ff9b8e'; g.fillRect(-20, -20, 1240, 790); g.fillStyle = '#ff8b80'; for (let i = 0; i < 13; i++) g.fillRect(i * 100 - 10, 0, 50, 750); g.fillStyle = '#ffe9b8'; g.fillRect(-20, 708, 1240, 60); g.fillStyle = INK; g.fillRect(-20, 704, 1240, 6);
    IDEAL.forEach((a, i) => { g.save(); g.beginPath(); g.rect(0, 560, 1200, 144); g.clip(); at(62 + i * 98, 662, .2, () => { if (S.book[CHARS[i].id]) actor(a, 'happy', T); else { oval(0, -6, 166, 186, '#c4566a', 0); g.beginPath(); g.ellipse(0, 330, 270, 140, 0, 0, TAU); g.fillStyle = '#c4566a'; g.fill(); text('?', 0, 60, 190, '#ffb3bd', 0); } }); g.restore(); });
  } else if (act.free) studio(act, T, S.album); else { dressing(act, T); if (!paused && !act.end) guide(act); }
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; if (banner.t > 0) text(banner.s, 600, 728, 38, '#fff', 12); else banner = null; }
  if (flash > 0) { flash -= dt * 3; g.fillStyle = `rgba(255,255,255,${Math.max(0, flash)})`; g.fillRect(-20, -20, 1240, 790); }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
