// 의사 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-doctor-v1';
const fresh = () => ({ coins: 0, up: freshUp(), stars: {}, open: 1, sound: true, fails: {}, bugs: {} });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, day = 1, ward = null, paused = false, shake = 0, bits = [], banner = null, endT = 0, soundT = {}, touchT = 0, beepT = 0;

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
const BASS = [131, 165, 196, 165, 147, 175, 220, 175], LEAD = [523, 0, 659, 784, 0, 784, 659, 0, 587, 0, 698, 880, 0, 784, 698, 587];
function music(dt) {
  if (!au) return;
  const live = ward && !ward.end && !paused && S.sound && mode === 'play';
  if (live && ward.now.k === 'find' && ward.now.heat) { beepT -= dt; if (beepT <= 0) { beepT = .75 - ward.now.heat * .62; tone(300 + ward.now.heat * 700, .06, .1, 'sine'); } }
  if (!live || ward.now.k === 'beat') return; // 심장 놀이에서는 심장 소리만 들린다
  beatT -= dt; if (beatT > 0) return;
  beatT = ward.left < 12 ? .13 : .18;
  tone(BASS[beat % 8], .13, .055); if (beat % 32 > 7 && LEAD[beat % 16]) tone(LEAD[beat % 16], .11, .024, 'triangle'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
const often = (k, gap) => { if (T - (soundT[k] || -9) < gap) return false; soundT[k] = T; return true; }; // 같은 소리가 겹쳐 시끄럽지 않게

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
  found: () => { song([523, 784, 1047], 'square', .1, .07); pop('찾았다!', CX, 200, 60, '#ffd43b'); },
  eat: e => { tone(500 + e.r * 9, .08, .12, 'sine', 0, 900 + e.r * 9); pop('냠!', e.x + CX, e.y + CY - 20, 34, '#fff'); burst(e.x + CX, e.y + CY, 7, ['#fff', '#ffd43b'], 220); },
  ouch: e => { song([260, 190], 'square', .1, .06); shake = 7; pop('따끔!', e.x + CX, e.y + CY - 50, 38, '#ffe37a'); },
  thump: () => { tone(80, .12, .3, 'sine', 0, 45); tone(66, .12, .22, 'sine', .14, 40); }, skip: () => { if (often('skip', 1)) pop('노란 원이 겹칠 때!', CX, 690, 36); },
  tap: e => { tone(e.q === 1 ? 1047 : 784, .12, .12, 'triangle'); pop(e.q === 1 ? '딱!' : e.q > .6 ? '좋아요!' : '아까워요!', CX, 180, 52, e.q === 1 ? '#8effb0' : '#fff'); if (e.q === 1) burst(CX, CY, 12, PARTY, 420); },
  grab: () => tone(660, .06, .08), back: () => { song([330, 262], 'square', .1, .06); pop('다른 자리예요', CX, 690, 36); }, snap: e => { song([523, 1047], 'triangle', .1, .06); puff(.06, 2600, .3); pop('찰칵!', e.x + CX, e.y + CY - 40, 42, '#ffd43b'); burst(e.x + CX, e.y + CY, 9, PARTY, 230); },
  pew: () => { if (often('pew', .12)) tone(900, .06, .035, 'square', 0, 500); }, hit: e => { tone(420, .1, .11, 'square', 0, 180); burst(e.x + CX, e.y + CY, 9, ['#fff', '#ffd43b', '#b48cf2'], 260); }, boom: e => { if (often('boom', .1)) { tone(200, .08, .1, 'square'); burst(e.x + CX, e.y + CY, 4, ['#fff', '#b48cf2'], 200); } }, leak: e => { puff(.2, 700, .25); shake = 6; pop('앗!', e.x + CX, CY + 220, 40, '#ffe37a'); }, king: e => { for (let i = 0; i < 4; i++) burst(e.x + CX, e.y + CY, 20, PARTY, 700); shake = 18; song([392, 523, 659, 784, 1047], 'square', .12, .07); },
  game: e => { if (e.what !== 'find') { song([659, 880, 1175].slice(0, e.g), 'triangle', .11, .07); pop(['잘했어요!', '멋져요!', '완벽해요!'][e.g - 1], CX, 240, 56, '#ffd43b'); } touchT = T; },
  cured: e => { ward.met.forEach(i => S.bugs[i] = 1); song([523, 659, 784, 1047, 1319], 'square', .1, .07); shake = 6; pop('다 나았어요!', CX, 150, 62, '#ff5470'); for (let i = 0; i < e.h; i++) burst(CX - 160 + i * 160, 250, 16, PARTY, 420); buzz(60); },
  enter: () => { tone(988, .1, .08); tone(784, .16, .08, 'triangle', .1); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { cell: '큰 백혈구', shot: '빠른 항체', ear: '밝은 청진기' };
function menu() {
  mode = 'menu'; ward = null; bits = []; paused = false; banner = null;
  const n = DAYS.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>튼튼 병원</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${DAYS.map((d, i) => `<button class="node ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? dayOf(S.open).name : '대왕을 물리치면 끝없는 진료!'}</button></div>
    <div class="garage"><h2>도구 바꾸기</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${UPGRADES[k].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}</div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
function start(n) {
  day = n; bits = []; paused = false; endT = 0; finger = null; touchT = T; mode = 'play'; ward = newDay(n, S.up, Math.random, S.fails[n] || 0);
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: ward.cfg.hint, t: 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || ward.end) return;
  paused = true; finger = null; up(ward);
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; touchT = T; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
const FACTS = ['백혈구는 몸에 들어온 세균을 잡아먹어 우리를 지켜 줘요.', '심장은 하루에 약 10만 번 뛰어요. 잠잘 때도 쉬지 않아요.', '어른의 뼈는 206개예요. 아기는 더 많은데 자라면서 서로 붙어요.', '항체는 Y자 모양이에요. 바이러스에 달라붙어 움직이지 못하게 해요.', '비누로 30초 동안 손을 씻으면 세균을 많이 없앨 수 있어요.', '아기는 말을 못 해서, 소아과 의사는 표정과 소리를 잘 살펴요.', '의사가 되려면 대학에서 6년쯤 공부하고 시험에 합격해야 해요.', '엑스레이는 살은 지나가고 뼈에서는 막혀서 뼈가 하얗게 보여요.', '열이 나는 건 몸이 나쁜 균과 싸우고 있다는 신호예요.', '잘 자고 골고루 먹으면 몸속 군대가 튼튼해져요.'];
function closing() {
  const s = ward, n = starsOf(s), win = n > 0, earn = payOf(s);
  S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); delete S.fails[day]; } else S.fails[day] = (S.fails[day] || 0) + 1; save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = `<div class="pill">하트 ${s.hearts} / ${s.cfg.need}</div><div class="pill">환자 ${s.served}명</div>`;
  const v = popup(win ? `${starHtml(n)}<h2>모두 튼튼해졌어요!</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${FACTS[(day - 1) % FACTS.length]}</p><div class="row"><button class="btn go big" id="nx">다음 날</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">병원으로</button></div>`
    : `<h2>하트가 조금 모자라요</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>괜찮아요! 다음에는 시간을 더 줄게요.</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">도구 바꾸기</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1);
  v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let finger = null;
const busy = () => mode !== 'play' || paused || ward.end;
cv.addEventListener('pointerdown', e => { wake(); if (busy() || finger !== null) return; const p = pos(e); if (p.x < 310 || p.x > 890 || p.y < 66) return; finger = e.pointerId; touchT = T; down(ward, p.x - CX, p.y - CY); });
addEventListener('pointermove', e => { if (e.pointerId !== finger || busy()) return; const p = pos(e); touchT = T; move(ward, p.x - CX, p.y - CY); });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId !== finger) return; finger = null; if (!busy()) up(ward); }));

// ── 매 순간 ──
function tick(dt) {
  T += dt;
  if (!paused && mode === 'play') { step(ward, dt); ward.ev.splice(0).forEach(e => REACT[e.k](e)); if (ward.end) { endT += dt; if (endT > .9) closing(); } }
  music(dt); render(dt);
}
function hand(x, y) { at(x, y, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); }
const FIRST = { find: 1, germ: 1, beat: 2, bone: 3, shoot: 4 };
function guide(s) { // 처음 만나는 놀이는 바로, 그 뒤에는 손이 4초쯤 멈추면 손가락으로 알려 준다
  const p = s.now; if (s.phase !== 'work' || p.k === 'none' || !(day === FIRST[p.k] && !s.hold || T - touchT > 4)) return; const u = T % 1.8 / 1.8, on = (x, y) => hand(CX + x + 10, CY + y + 30);
  if (p.k === 'find') { const [x, y] = s.sick.spot; if (s.cfg.tell || T - touchT > 4) on(p.x + (x - p.x) * u, p.y + (y - p.y) * u); }
  if (p.k === 'germ') { const c = p.cell, q = p.germs.filter(q => !spikesOut(q, p.t)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (q) on(c.x + (q.x - c.x) * u, c.y + (q.y - c.y) * u); }
  if (p.k === 'beat') { const e = p.t0 + p.i * p.P - p.t; on(60, 60 + Math.max(0, Math.min(1, Math.abs(e) * 4)) * 40); }
  if (p.k === 'bone') { const b = p.pieces.find(b => b.on < 0); if (b) { const q = p.slots.find((q, i) => !p.put[i] && same(q, p.slots[b.i])); on(b.x + (q[1] - b.x) * u, b.y + (q[2] - b.y) * u); } }
  if (p.k === 'shoot') on(Math.sin(T * 2.5) * 150, 240);
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = g.lineCap = 'round';
  shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu' || !ward) {
    clinic(T); g.fillStyle = '#fff'; g.fillRect(-20, 712, 1240, 60); g.fillStyle = INK; g.fillRect(-20, 708, 1240, 6);
    BUGS.forEach((b, i) => { const x = 92 + i * 145; if (S.bugs[i]) { at(x, 656 + Math.sin(T * 3 + i) * 3, .95, () => bug(i, 1, T + i, false, false)); text(b[0], x, 738, 20, INK, 0); } else { ball(x, 660, 32, '#5fb0ab', 0); text('?', x, 675, 42, '#c9f0ea', 0); } });
  } else { hospital(ward, T); if (!paused && !ward.end) guide(ward); }
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; if (banner.t > 0) text(banner.s, 600, 728, 38, '#fff', 12); else banner = null; }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
