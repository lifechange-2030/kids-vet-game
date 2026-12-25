// 소방관 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-firefighter-v1';
const fresh = () => ({ coins: 0, up: { power: 0, tank: 0, ladder: 0 }, stars: {}, open: 1, sound: true });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, level = 1, drive = null, scene = null, paused = false, shake = 0, freeze = 0, bits = [], banner = null, endT = 0;
const input = { spray: false, x: undefined, y: undefined, tool: 'water' };
let laneY = LANES[1];

// ── 화면 ──
g = cv.getContext('2d');
function fit() {
  const k = Math.min(innerWidth / 1200, innerHeight / 750), r = Math.min(2, k * (devicePixelRatio || 1));
  stageEl.style.transform = `scale(${k}) translate(-50%,-50%)`;
  cv.width = Math.round(1200 * r); cv.height = Math.round(750 * r); cv.ratio = r;
}
addEventListener('resize', fit);

// ── 소리 ──
let au, noise, spray, siren, beat = 0, beatT = 0;
function wake() {
  if (!au) {
    au = new (window.AudioContext || window.webkitAudioContext)();
    noise = au.createBuffer(1, au.sampleRate, au.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = au.createBufferSource(), f = au.createBiquadFilter(); spray = au.createGain(); spray.gain.value = 0;
    n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .6; n.connect(f).connect(spray).connect(au.destination); n.start();
    const o = au.createOscillator(); siren = { o, g: au.createGain() }; siren.g.gain.value = 0; o.type = 'triangle'; o.connect(siren.g).connect(au.destination); o.start();
  }
  if (au.state !== 'running') au.resume();
}
function tone(f, len, vol = .12, type = 'triangle', at = 0, to = f) {
  if (!au || !S.sound) return;
  const o = au.createOscillator(), v = au.createGain(), t = au.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(au.destination); o.start(t); o.stop(t + len);
}
function puff(len, freq, vol = .25) {
  if (!au || !S.sound) return;
  const n = au.createBufferSource(), f = au.createBiquadFilter(), v = au.createGain(), t = au.currentTime;
  n.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq / 8, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  n.connect(f).connect(v).connect(au.destination); n.start(t); n.stop(t + len);
}
const BASS = [110, 110, 165, 110, 131, 131, 196, 147], LEAD = [440, 0, 523, 587, 0, 523, 659, 0];
function music(dt) { // 짧은 가락을 되풀이한다. 위급하면 빨라진다
  if (!au) return;
  const live = (mode === 'fire' && !scene.end || mode === 'drive') && !paused && S.sound;
  spray.gain.setTargetAtTime(live && mode === 'fire' && input.spray && !scene.dry ? .11 : 0, au.currentTime, .04);
  siren.g.gain.setTargetAtTime(live && mode === 'drive' ? .035 : 0, au.currentTime, .05); siren.o.frequency.value = 660 + Math.sin(T * 5) * 170;
  if (!live) return;
  beatT -= dt; if (beatT > 0) return;
  beatT = mode === 'fire' && scene.health < 40 ? .13 : .17;
  tone(BASS[beat % 8], .13, .07, 'square'); if (LEAD[beat % 8] && Math.floor(beat / 16) % 2) tone(LEAD[beat % 8], .1, .025, 'square'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

// ── 튀는 조각과 글자 ──
function burst(x, y, n, colors, v = 260, up = 120) { for (let i = 0; i < n && bits.length < 260; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, r: 4 + Math.random() * 9, c: colors[i % colors.length], t: 0, life: .4 + Math.random() * .5, gv: 700 }); } }
function steam(x, y, n) { for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x: x + (Math.random() - .5) * 80, y, vx: (Math.random() - .5) * 60, vy: -90 - Math.random() * 110, r: 14 + Math.random() * 20, c: 'rgba(255,255,255,.75)', t: 0, life: .7 + Math.random() * .5, gv: 0 }); }
function pop(s, x, y, size = 40, c = '#fff') { bits.push({ s, x, y, vx: 0, vy: -70, r: size, c, t: 0, life: 1.1, gv: 0 }); }
function drawBits(dt) {
  for (const b of bits) {
    b.t += dt; b.vy += b.gv * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    const u = 1 - b.t / b.life; if (u <= 0) continue;
    if (b.s) { g.globalAlpha = Math.min(1, u * 2); text(b.s, b.x, b.y, b.r * (b.t < .12 ? .6 + b.t * 4 : 1), b.c, 9); g.globalAlpha = 1; } else ball(b.x, b.y, b.r * u, b.c, 0);
  }
  bits = bits.filter(b => b.t < b.life);
}

// 규칙이 알려 준 일을 소리와 효과로 바꾼다
let lastZap = 0;
const REACT = {
  splash: e => { if (Math.random() < .5) burst(e.x, e.y, 2, e.tool === 'foam' ? ['#fffbe8'] : ['#4fb4ff', '#c8ebff'], 130, 60); },
  out: e => { steam(e.x, e.y, 9); burst(e.x, e.y, 8, ['#6cc4ff', '#fff'], 280); tone(440 * 2 ** (Math.min(12, e.combo * 2) / 12), .16, .14); puff(.35, 5000, .16); if (e.combo > 1) pop(`+${Math.min(5, e.combo)}`, e.x, e.y - 30, 38, '#ffd84a'); buzz(15); },
  spread: e => { puff(.25, 900, .2); burst(e.x, e.y, 6, ['#ff8a2b', '#ffd84a'], 170); },
  flare: e => { if (T - lastZap > .5) { lastZap = T; puff(.4, 1500, .35); shake = 9; pop('거품!', e.x, e.y - 50, 50, '#ffe9a8'); burst(e.x, e.y, 12, ['#ffb400', '#ffd84a'], 340); } },
  zap: e => { if (T - lastZap > .5) { lastZap = T; tone(1200, .15, .09, 'sawtooth', 0, 90); shake = 6; pop('전기부터!', e.x, e.y - 50, 44, '#ffe14a'); burst(e.x, e.y, 8, ['#ffe14a', '#fff'], 300); } },
  power: e => { tone(300, .25, .15, 'square', 0, 60); pop('전기 끔!', e.x, e.y - 60, 44, '#8ff0c0'); },
  help: e => { tone(880, .1, .12); tone(1108, .14, .12, 'triangle', .11); pop('살려 주세요!', e.x, e.y - 62, 32); },
  call: () => tone(520, .1, .12, 'square', 0, 780),
  grab: () => tone(700, .1, .1),
  saved: e => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, .11, 'triangle', i * .07)); pop('구조!', e.x, e.y - 60, 52, '#8ff0c0'); burst(e.x, e.y, 14, ['#ffc531', '#36b37e', '#fff'], 300); buzz(30); },
  faint: e => { tone(330, .4, .12, 'triangle', 0, 165); pop('동료가 구했어요', e.x, e.y - 40, 32); },
  dry: () => tone(200, .25, .12, 'square', 0, 90),
  boom: e => { puff(1, 1800, .7); tone(90, .7, .3, 'sine', 0, 30); shake = 28; freeze = .08; burst(e.x, e.y, 34, ['#ff8a2b', '#ffd84a', '#e8433a', '#fff'], 620); pop('펑!', e.x, e.y - 70, 90, '#ff8a2b'); buzz(120); },
  throw: () => tone(260, .3, .1, 'sawtooth', 0, 520),
  ball: e => { steam(e.x, e.y, 6); tone(900, .12, .14); pop('명중!', e.x, e.y, 42, '#6cc4ff'); },
  bossOut: e => { shake = 24; freeze = .18; puff(1.2, 3000, .5); steam(e.x, e.y, 30); burst(e.x, e.y, 40, ['#ffc531', '#6cc4ff', '#fff'], 560); [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .3, .13, 'triangle', i * .1)); pop('대장을 껐다!', 760, 320, 80, '#ffd84a'); buzz(200); },
  heli: () => { for (let i = 0; i < 24; i++) tone(75, .06, .16, 'square', i * .1); },
  coin: e => { tone(988, .07, .09, 'square'); tone(1319, .14, .09, 'square', .07); burst(e.x, e.y, 4, ['#ffc531'], 150); },
  crash: e => { puff(.35, 2200, .4); shake = 18; pop('쿵!', e.x + 30, e.y - 50, 60, '#ff8a2b'); burst(e.x, e.y, 14, ['#fff', '#ffc531', '#8d97b5'], 380); buzz(60); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { power: '물 세기', tank: '물탱크', ladder: '사다리 속도' };
function menu() {
  mode = 'menu'; scene = drive = null; bits = []; paused = false;
  const total = STAGES.length;
  ui.innerHTML = `<div class="menu"><h1>출동! 소방관</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${STAGES.map((s, i) => `<button class="node ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${s.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${S.open > total ? 'now' : ''}" data-n="${Math.max(S.open, total + 1)}" ${S.open > total ? '' : 'disabled'}>${S.open > total ? `특급 출동 ${S.open - total}` : '8판을 깨면 특급 출동!'}</button></div>
    <div class="garage"><h2>소방차 강화</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${[0, 1, 2].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}</div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); startDrive(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); [523, 784, 1047].forEach((f, i) => tone(f, .14, .12, 'square', i * .07)); menu(); });
  $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}

// ── 출동과 진화 ──
function startDrive(n) {
  level = n; drive = newDrive(n); laneY = LANES[1]; mode = 'drive'; bits = []; paused = false; input.spray = false;
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause;
  banner = { s: n === 1 ? '위아래로 피해요!' : '출동!', t: 1.8 };
}
function startFire(hits) {
  scene = newScene(level, S.up, hits); mode = 'fire'; endT = 0; bits = []; paused = false; Object.assign(input, { spray: false, x: undefined, y: undefined, tool: 'water' });
  const foam = level >= 3;
  ui.innerHTML = `<div class="tools">${foam ? '<button class="tool on" data-t="water">물</button><button class="tool foam" data-t="foam">거품</button>' : ''}</div><button class="heli" id="heli"><i></i><span>헬기</span></button><button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>`;
  ui.querySelectorAll('.tool').forEach(b => b.onpointerdown = () => { input.tool = b.dataset.t; ui.querySelectorAll('.tool').forEach(o => o.classList.toggle('on', o === b)); tone(600, .06, .1, 'square'); });
  $('#heli').onclick = () => callHeli(scene); $('#pz').onclick = pause;
  banner = { s: scene.cfg.hint, t: 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || scene && scene.end) return;
  paused = true; input.spray = false;
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'fire' || mode === 'drive')) pause(); });

function finish() {
  const n = starsOf(scene), win = n > 0, earn = scene.coins + (drive ? drive.coins : 0) + (win ? 15 + n * 10 : 0);
  S.coins += earn; mode = 'end';
  if (win) { S.stars[level] = Math.max(S.stars[level] || 0, n); S.open = Math.max(S.open, level + 1); }
  save();
  if (win) [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .22, .13, 'square', i * .12)); else [392, 330, 262].forEach((f, i) => tone(f, .3, .12, 'triangle', i * .2));
  const sc = scene;
  const v = popup(win
    ? `${starHtml(n)}<h2>불을 다 껐어요!</h2><div class="goal"><span class="ok">진화 성공</span><span class="${sc.fainted ? '' : 'ok'}">모두 직접 구조</span><span class="${sc.health >= 60 ? 'ok' : ''}">건물 60% 지키기</span></div><div class="row"><div class="pill"><i></i>+${earn}</div><div class="pill">최고 ${sc.best}연속</div></div><p class="fact">${sc.cfg.tip}</p><div class="row"><button class="btn go big" id="nx">다음 출동</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">차고</button></div>`
    : `<h2>불이 너무 커졌어요</h2><p>동료들이 와서 모두 무사해요. 코인은 그대로 받아요.</p><div class="pill"><i></i>+${earn}</div><div class="row"><button class="btn go big" id="re">바로 다시</button><button class="btn" id="mn">차고에서 강화</button></div>`);
  drive = null;
  if (win) v.querySelector('#nx').onclick = () => startDrive(level + 1);
  v.querySelector('#re').onclick = () => startFire(0); // 다시 할 때는 운전 없이 바로 현장으로
  v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let finger = null;
cv.addEventListener('pointerdown', e => {
  wake(); const p = at(e);
  if (paused) return;
  if (mode === 'drive') { finger = e.pointerId; laneY = p.y; }
  if (mode === 'fire' && !tap(scene, p.x, p.y)) { finger = e.pointerId; input.spray = true; input.x = p.x; input.y = Math.min(p.y, GROUND); }
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== finger) return; const p = at(e); if (mode === 'drive') laneY = p.y; else { input.x = p.x; input.y = Math.min(p.y, GROUND); } });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId === finger) { finger = null; input.spray = false; } }));

// ── 매 순간 ──
function tick(dt) {
  T += dt;
  const go = !paused && freeze <= 0; freeze -= dt;
  if (go && mode === 'drive') {
    stepDrive(drive, laneY, dt); drive.things.forEach(o => { if (o.fly) o.fly += dt * 4; });
    drive.ev.splice(0).forEach(e => REACT[e.k](e));
    if (drive.done) startFire(drive.hits);
  } else if (go && mode === 'fire') {
    step(scene, input, dt); scene.ev.splice(0).forEach(e => REACT[e.k] && REACT[e.k](e));
    if (scene.end) { input.spray = false; endT += dt; if (endT > 1.1) finish(); }
  }
  music(dt); render(dt);
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save();
  shake = Math.max(0, shake - dt * 45); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu') { city(T, T * 40); g.fillStyle = '#4a5273'; g.fillRect(0, 640, 1200, 110); truck(860, 702, T, -.7 + Math.sin(T) * .25, 100, 1); person(790, 660, 2, T, false, .95); }
  else if (mode === 'drive') drawDrive(drive, T);
  else { drawScene(scene, T, input);
    const h = $('#heli'); if (h) { h.firstChild.style.width = scene.heli + '%'; h.classList.toggle('ready', scene.heli >= 100); }
    if (level === 1 && mode === 'fire' && !scene.saved && !input.spray && !paused) { // 첫 판 손가락 안내
      const p = waiting(scene).find(p => p.cell.f <= 25), c = p ? p.cell : scene.cells.filter(c => c.f > 0).sort((a, b) => b.f - a.f)[0];
      if (c && !scene.ladder) { const k = 1 + Math.sin(T * 6) * .12; g.save(); g.translate(c.x + 26, c.y + 44); g.scale(k, k); g.rotate(-.35); box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); g.restore(); }
    } }
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; const y = banner.t > .3 ? 0 : (banner.t - .3) * 500; text(banner.s, 600, 158 + y, 52, '#fff', 13); if (banner.t <= 0) banner = null; }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
