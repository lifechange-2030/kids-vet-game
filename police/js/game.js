// 경찰 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-police-v1';
const fresh = () => ({ coins: 0, up: freshUp(), stars: {}, open: 1, sound: true });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, day = 1, chase = null, line = null, paused = false, shake = 0, bits = [], banner = null, endT = 0;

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
const BASS = [110, 110, 165, 110, 147, 110, 131, 123], LEAD = [440, 0, 523, 587, 0, 659, 587, 523, 440, 0, 392, 440, 0, 523, 494, 392];
function music(dt) {
  if (!au) return;
  const live = (chase && !chase.end || line && !line.end) && !paused && S.sound && mode !== 'end', on = live && chase && chase.sirenT > 0;
  wail.g.gain.setTargetAtTime(on ? .06 : 0, au.currentTime, .02); if (on) wail.o.frequency.value = 760 + Math.sin(T * 7) * 220;
  if (!live) return;
  beatT -= dt; if (beatT > 0) return;
  beatT = line ? .24 : chase.left < 12 ? .12 : .155;
  tone(BASS[beat % 8], .12, .08); if (!line && beat % 32 > 7 && LEAD[beat % 16]) tone(LEAD[beat % 16], .1, .028, 'square'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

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
const PARTY = ['#ffd23e', '#ff7eb0', '#5fb7f0', '#6fcf8e'];
const REACT = {
  turn: () => tone(260, .08, .07, 'triangle', 0, 180), no: () => tone(170, .09, .1, 'square'), ready: () => song([880, 1175], 'triangle', .1), stock: () => tone(660, .06, .06),
  siren: () => { puff(.3, 1800, .2); shake = 6; }, honk: () => { tone(392, .12, .07, 'square'); const p = posOf(chase.me); pop('빵빵!', p.x, p.y - 44, 24); }, block: e => { puff(.12, 900, .3); tone(200, .1, .14); burst(e.x, e.y, 8, ['#fff', '#ff6a4d'], 180); },
  gem: e => { tone(1319, .06, .08, 'square'); tone(1760, .1, .08, 'square', .05); burst(e.x, e.y, 5, ['#6ff0e0', '#fff'], 150); }, oil: () => {}, spin: () => { tone(700, .5, .12, 'sawtooth', 0, 180); const p = posOf(chase.me); pop('미끌!', p.x, p.y - 46, 38, '#ff8a7a'); shake = 8; },
  found: e => { tone(988, .1, .12, 'square'); tone(1319, .15, .12, 'square', .1); pop('들켰다!', e.x, e.y - 44, 38, '#ffd23e'); },
  bump: e => { puff(.25, 700, .35); shake = 14; pop(`앞으로 ${e.hp}번!`, e.x, e.y - 50, 40, '#ffd23e'); burst(e.x, e.y, 16, ['#ffd23e', '#fff', '#a57cf0'], 320); buzz(40); },
  catch: e => { song([523, 659, 784, 1047].map(f => f * 2 ** (Math.min(6, e.combo - 1) / 6)), 'square', .1, .06); shake = 12; pop(e.combo > 1 ? `검거! ${e.combo}연속` : '검거!', Math.max(150, Math.min(1050, e.x)), Math.max(130, e.y - 46), 56, '#ffd23e'); burst(e.x, e.y, 26, PARTY, 420); buzz(60); },
  spawn: () => tone(330, .18, .1, 'sawtooth', 0, 520), go: () => tone(784, .12, .12), late: () => { song([392, 330], 'square'); pop('시간이 다 됐어요', 600, 400, 48, '#ff8a7a'); },
  got: e => { song([659, 784, 988, 1319], 'triangle', .14, .07); pop(e.fast ? '번개 눈썰미!' : '찾았다!', Math.max(200, Math.min(1000, e.x)), e.y - 90, 52, '#ffd23e'); burst(e.x, e.y, 24, PARTY, 380); buzz(40); },
  wrong: e => { tone(220, .2, .14, 'square'); shake = 10; pop('이 사람이 아니에요', Math.max(200, Math.min(1000, e.x)), e.y - 80, 36, '#ff8a7a'); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { engine: '빠른 엔진', siren: '긴 사이렌', block: '바리케이드 늘리기' };
function menu() {
  mode = 'menu'; chase = line = null; bits = []; paused = false; banner = null;
  const n = STAGES.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>번개 순찰차</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${STAGES.map((d, i) => `<button class="node ${d.line ? 'cake' : ''} ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? stageOf(S.open).name : '대도를 잡으면 끝없는 순찰!'}</button></div>
    <div class="garage"><h2>순찰차 강화</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${UPGRADES[k].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}</div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
function start(n) {
  day = n; bits = []; paused = false; endT = 0; drag = null; chase = line = null; mode = 'play';
  if (stageOf(n).line) line = newLine(n); else chase = newChase(n, S.up);
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: stageOf(n).hint, t: line && line.phase === 'show' ? 0 : 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || (chase || line).end) return;
  paused = true;
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
const FACTS = ['경찰에 신고하는 번호는 112예요. 위험할 때 꼭 기억하세요.', '사이렌을 켠 긴급차가 오면 다른 차들은 길을 비켜 줘야 해요.', '몽타주는 목격자의 기억을 듣고 범인의 얼굴을 그린 그림이에요.', '지문은 사람마다 달라요. 쌍둥이도 지문은 서로 다르답니다.', '경찰견은 뛰어난 코로 사람이나 위험한 물건을 찾아요.', '길을 잃으면 가까운 경찰서나 지구대에 가서 도와달라고 하면 돼요.', '경찰은 범인만 잡지 않아요. 교통을 정리하고 길 잃은 사람도 도와요.', '한 사람 말만 듣지 않고 여러 목격자의 말을 견주어 봐요.'];
function finish() {
  const s = chase || line, n = chase ? starsOf(s) : lineStars(s), win = n > 0, earn = chase ? payOf(s) : linePay(s);
  S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); } save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = chase ? `<div class="pill">검거 ${s.caught} / ${s.cfg.need}</div>${win ? `<div class="pill">${Math.ceil(s.left)}초 남김</div>` : ''}` : `<div class="pill">찾은 사람 ${s.found} / ${s.cfg.rounds}</div>`;
  const v = popup(win ? `${starHtml(n)}<h2>${chase ? '모두 검거했어요!' : '눈썰미 최고!'}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${FACTS[(day - 1) % FACTS.length]}</p><div class="row"><button class="btn go big" id="nx">다음 출동</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">경찰서로</button></div>`
    : `<h2>${chase ? '도둑이 달아났어요!' : '범인을 놓쳤어요!'}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>${chase ? '뒤만 쫓지 말고, 도둑이 갈 길을 톡 눌러 막아 보세요.' : line.cfg.line === 'memory' ? '모자, 안경, 옷 색깔, 수염 순서로 외워 보세요.' : '단서 하나를 고르고, 아닌 사람부터 지워 보세요.'}</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">순찰차 강화</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1);
  v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작: 밀면 운전, 길을 톡 누르면 바리케이드 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let drag = null;
const busy = () => mode !== 'play' || paused || (chase || line).end;
cv.addEventListener('pointerdown', e => {
  wake(); if (busy()) return; const p = pos(e);
  if (line) return void tapLine(line, p.x, p.y);
  if (p.y > 640) { if (Math.abs(p.x - SIREN.x) < 115) siren(chase); return; }
  if (drag) return void block(chase, edgeNear(chase, p.x, p.y)); // 운전하면서 다른 손으로 막기
  drag = { id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y, t: T, moved: false };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || busy()) return; const p = pos(e), dx = p.x - drag.x, dy = p.y - drag.y;
  if (Math.hypot(dx, dy) < 30) return; // 손가락을 떼지 않고 계속 꺾을 수 있게 기준점을 옮긴다
  const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3; if (d !== chase.me.want || !drag.moved) steer(chase, d); drag.moved = true; drag.x = p.x; drag.y = p.y;
});
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (!drag || e.pointerId !== drag.id) return; const q = drag; drag = null; if (n === 'pointerup' && !q.moved && !busy() && T - q.t < .5) block(chase, edgeNear(chase, q.sx, q.sy)); }));
addEventListener('keydown', e => { if (!chase || busy()) return; const d = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }[e.key]; if (d !== undefined) { steer(chase, d); e.preventDefault(); } else if (e.key === ' ') { siren(chase); e.preventDefault(); } });

// ── 매 순간 ──
function tick(dt) {
  T += dt;
  if (!paused && mode === 'play') {
    const s = chase || line; chase ? step(s, dt) : stepLine(s, dt);
    s.ev.splice(0).forEach(e => REACT[e.k](e));
    if (s.end) { endT += dt; if (endT > 1.1) finish(); }
  }
  music(dt); render(dt);
}
function guide(s) { // 처음 두 판의 손가락 안내
  if (day === 1 && s.me.want < 0 && s.t > .5) { const u = T % 1.4 / 1.4, p = posOf(s.me); finger(p.x - 60 + u * 170, p.y + 60); text('이렇게 밀어요', p.x + 10, p.y + 140, 36, '#ffd23e', 10); }
  if (day === 2 && !s.usedBlock && s.t > 3.2 && s.thieves[0]) { const c = s.thieves[0], m = headOf(s, c), e = s.city.edges.find(e => (e.a === m || e.b === m) && e.a !== c.n && e.b !== c.n); if (s.blocks.length) s.usedBlock = true; else if (e) { const x = (nodeX(e.a) + nodeX(e.b)) / 2, y = (nodeY(e.a) + nodeY(e.b)) / 2; finger(x + 8, y + 26 + Math.sin(T * 7) * 6); text('길을 톡!', x, y - 26, 34, '#ffd23e', 10); } }
}
function finger(x, y) { at(x, y, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); }
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = 'round';
  shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu') {
    g.fillStyle = '#8fb4f5'; g.fillRect(0, 0, 1200, 750); g.fillStyle = '#a9c6f9'; for (let i = 0; i < 9; i++) g.fillRect(i * 140 + 10, 120 + i * 67 % 170, 104, 640); g.fillStyle = '#6e78a3'; g.fillRect(0, 612, 1200, 140); g.fillStyle = INK; g.fillRect(0, 608, 1200, 7); g.fillStyle = '#ffe9a6'; for (let i = 0; i < 12; i++) g.fillRect((i * 120 - T * 160 % 120), 678, 60, 7);
    const b = Math.sin(T * 1.1) * 60; car(250 + b, 682, 0, '#fff', { police: true, on: true, t: T, s: 1.9 }); car(640 + b * 1.6, 682, 0, '#3b3f63', { mask: true, sack: true, s: 1.7 }); gem(470 + b, 682, 1.4); gem(530 + b, 690, 1.1);
  } else if (chase) { drawChase(chase, T); if (!paused && !chase.end) guide(chase); } else if (line) drawLine(line, T);
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; if (banner.t > 0) text(banner.s, 600, line ? 690 : 360, 50, '#fff', 13); else banner = null; }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
