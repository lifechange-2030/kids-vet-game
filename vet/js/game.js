// 게임 진행 전체 (첫 화면, 로비, 진료 5단계, 가게, 앨범, 저장)
const $ = (s, el = document) => el.querySelector(s);
const stage = $('#stage');
const KEY = 'little-vet-v1';
const PHASES = ['이야기', '관찰', '검사', '진단', '치료'];

// ── 저장 ──
const fresh = () => ({ name: '', day: 1, coins: 0, owned: [], seen: {}, best: {}, today: null, cert: false, sound: true });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 사생활 보호 모드에서는 저장 없이 진행 */ } };

// ── 화면 크기 맞추기 ──
function fit() {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return; // 키보드가 올라올 때는 그대로 둔다
  const k = Math.min(innerWidth / 1200, innerHeight / 750);
  stage.style.transform = `scale(${k}) translate(-50%,-50%)`;
}
addEventListener('resize', fit);

// ── 소리 ──
let audio;
function sound(kind) {
  if (!S.sound) return;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  const notes = { tick: [[660, 0, .06]], clue: [[587, 0, .1], [880, .09, .16]], good: [[523, 0, .12], [659, .1, .12], [784, .2, .25]], soft: [[330, 0, .14], [294, .12, .2]], win: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .4]], beat: [[70, 0, .1], [58, .13, .12]] }[kind];
  notes.forEach(([f, at, len]) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = kind === 'beat' ? 'sine' : 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(kind === 'beat' ? .5 : .13, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  });
}

const esc = s => s.replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const caseOf = id => CASES.find(c => c.id === id);
const coins = () => `<span class="coins">${COIN}${S.coins}</span>`;

function popup(html, cls = '') {
  const v = document.createElement('div');
  v.className = 'veil'; v.innerHTML = `<div class="pop ${cls}">${html}</div>`;
  stage.append(v);
  v.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => v.remove()));
  return v;
}

// ── 첫 화면 ──
function title() {
  const pet = (id, x, y, w) => { const c = caseOf(id); return animalSvg(c.sp, c.look, 'happy', [], `style="left:${x}px;top:${y}px;width:${w}px;height:${w * 1.075}px"`); };
  stage.innerHTML = `<div class="title"><div class="pets">${pet('teeth', 610, 170, 250)}${pet('fat', 880, 160, 270)}${pet('hog', 590, 440, 220)}${pet('thorn', 740, 330, 330)}${pet('cheek', 1010, 470, 170)}</div>
    <a class="btn home" href="../index.html">다른 게임</a><h1>꼬마<br>수의사</h1><p class="lead">단서를 모아 동물 친구가 어디가 아픈지 알아내세요.</p>
    <div class="form">${S.name
      ? `<div class="row"><button class="btn go big" id="play">이어서 하기</button><button class="btn" id="reset">처음부터</button></div><p class="small">${esc(S.name)} 동물병원, ${S.day}일째</p>`
      : `<label for="nm">병원 이름을 지어 주세요.</label><div class="row"><input id="nm" maxlength="8" autocomplete="off" placeholder="무지개"><button class="btn go" id="play">문 열기</button></div><p class="small">진짜 이름 말고 별명으로 지어요.</p>`}</div></div>`;
  $('#play').onclick = () => {
    if (!S.name) { S.name = $('#nm').value.trim() || '무지개'; $('#nm').blur(); fit(); save(); }
    sound('good'); lobby();
  };
  if ($('#reset')) $('#reset').onclick = () => {
    const v = popup(`<h2>처음부터 다시 할까요?</h2><p>코인, 장비, 앨범이 모두 사라져요.</p><div class="row"><button class="btn go" data-close>아니요</button><button class="btn" id="yes">네, 지울래요</button></div>`);
    $('#yes', v).onclick = () => { S = fresh(); save(); title(); };
  };
}

// ── 오늘의 환자 고르기: 적게 만난 환자 먼저, 첫날 첫 환자는 콩이 ──
function pickToday(state) {
  const ok = CASES.filter(c => !c.need || state.owned.includes(c.need));
  const list = shuffle(ok).sort((a, b) => (state.seen[a.id] || 0) - (state.seen[b.id] || 0)).slice(0, 3).map(c => c.id);
  if (state.day === 1 && !Object.keys(state.seen).length) return ['thorn', ...list.filter(id => id !== 'thorn')].slice(0, 3);
  return list;
}

// ── 로비 ──
function lobby() {
  if (!S.today) { S.today = { list: pickToday(S), idx: 0, stars: 0, earned: 0 }; save(); }
  const { list, idx } = S.today, end = idx >= list.length;
  stage.innerHTML = `<div class="lobby">${lobbySvg(S.owned, list.map((id, i) => ({ c: caseOf(id), done: i < idx })))}
    <div class="bar"><h2>${esc(S.name)} 동물병원</h2><div class="row"><b>${S.day}일째</b>${coins()}<button class="btn icon" id="snd" aria-label="소리 켜고 끄기">${S.sound ? ICON.soundOn : ICON.soundOff}</button></div></div>
    <div class="foot"><div class="row"><button class="btn icon" id="shop">${ICON.bag}가게</button><button class="btn icon" id="album">${ICON.book}환자 앨범</button></div>
    <button class="btn go big" id="go">${end ? '하루 마무리하기' : `${idx + 1}번 환자 ${caseOf(list[idx]).name} 만나기`}</button></div></div>`;
  $('#go').onclick = () => { sound('tick'); end ? dayEnd() : startExam(caseOf(list[idx])); };
  $('#shop').onclick = () => shop(lobby);
  $('#album').onclick = album;
  $('#snd').onclick = () => { S.sound = !S.sound; save(); sound('tick'); lobby(); };
}

// ── 진료 ──
let X; // 지금 진료 중인 환자
function startExam(c) {
  X = { c, w: c.w[Math.floor(Math.random() * c.w.length)], phase: 0, clues: [], asked: new Set(), found: new Set(), used: new Set(), extra: 0, dxMiss: 0 };
  stage.innerHTML = `<div class="exam"><div class="steps"><ol></ol><button class="btn fit" id="quit">나가기</button></div><section class="scene"></section><section class="panel"></section><aside class="note"><h3>${c.name} 진료 수첩</h3><p style="font-size:19px;font-weight:700;margin-bottom:8px">${SPECIES[c.sp].name}, 몸무게 ${X.w}${c.unit}</p><ul></ul></aside></div>`;
  $('#quit').onclick = () => {
    const v = popup(`<h2>로비로 나갈까요?</h2><p>${c.name}의 진료는 처음부터 다시 해요.</p><div class="row"><button class="btn go" data-close>계속 진료하기</button><button class="btn" id="out">나가기</button></div>`);
    $('#out', v).onclick = lobby;
  };
  setPhase(0);
}
function setPhase(n) {
  X.phase = n;
  $('.steps ol').innerHTML = PHASES.map((p, i) => `<li class="${i === n ? 'on' : i < n ? 'past' : ''}">${p}</li>`).join('');
  [phaseStory, phaseLook, phaseTest, phaseDx, phaseTreat][n]();
}
const scene = () => $('.scene');
// 조수 두두의 말과 단추를 아래 칸에 그린다
function panel(msg, buttons = []) {
  const el = $('.panel');
  el.innerHTML = `<div class="say">${duckSvg}<p>${msg}</p></div><div class="acts">${buttons.map(b => `<button class="btn ${b.go ? 'go' : ''}" ${b.off ? 'disabled' : ''}>${b.label}</button>`).join('')}</div>`;
  el.querySelectorAll('.btn').forEach((b, i) => b.onclick = buttons[i].do);
}
function addClue(text) {
  if (X.clues.includes(text)) return;
  X.clues.push(text);
  const li = document.createElement('li'); li.className = 'new'; li.textContent = text;
  $('.note ul').append(li);
}
// 가시는 확대 카메라로 봐야 보인다
const petNow = (attrs = 'class="pet"') => animalSvg(X.c.sp, X.c.look, 'sick', X.c.marks.filter(m => m !== 'thornItem'), attrs);

// 1. 이야기
function phaseStory() {
  const c = X.c;
  scene().innerHTML = `${personSvg(c.owner, 'class="owner"')}<div class="bubble">${c.hello}</div>${petNow()}`;
  const draw = msg => panel(msg, [
    ...c.asks.map((a, i) => ({ label: a.q, off: X.asked.has(i), do: () => {
      X.asked.add(i); sound('clue'); $('.bubble').textContent = a.a; addClue(a.clue);
      draw(X.asked.size === 3 ? '잘 물어봤어요. 이제 몸을 살펴봐요.' : '수첩에 적었어요. 더 물어볼까요?');
    } })),
    { label: '살펴보기', go: true, off: X.asked.size < 2, do: () => setPhase(1) }]);
  draw('보호자에게 궁금한 것을 물어보세요.');
}

// 2. 관찰
function phaseLook() {
  const c = X.c, Z = 1.8, W = 380, H = 410, L = 222, T = 20; // 그림이 놓인 자리와 확대 배율
  const k = Math.min(W / 400, H / 430), ox = L + (W - 400 * k) / 2, oy = T + (H - 430 * k) / 2 + 30 * k;
  scene().innerHTML = `<div class="look">${petNow()}<div class="grip"></div><div class="lens">${petNow('')}</div></div>`;
  const look = $('.look'), lens = $('.lens'), inner = $('.lens svg'), grip = $('.grip');
  let x = 120, y = 150, grab = null;
  const buttons = () => [
    { label: '힌트 보기', do: () => c.spots.forEach((s, i) => { if (!X.found.has(i)) ring(s, 'hint'); }) },
    { label: '검사하러 가기', go: true, off: !X.found.size, do: () => setPhase(2) }];
  const ring = (s, cls = '') => { const r = document.createElement('div'); r.className = 'ring ' + cls; r.style.left = ox + s.x * k + 'px'; r.style.top = oy + s.y * k + 'px'; look.append(r); if (cls) setTimeout(() => r.remove(), 3200); };
  const move = () => {
    x = Math.max(30, Math.min(790, x)); y = Math.max(30, Math.min(410, y));
    lens.style.left = grip.style.left = x + 'px'; lens.style.top = grip.style.top = y + 'px';
    inner.style.left = -(x - L) * Z + 81 + 'px'; inner.style.top = -(y - T) * Z + 81 + 'px';
    if (!grab) return;
    c.spots.forEach((s, i) => {
      if (X.found.has(i) || Math.hypot(ox + s.x * k - x, oy + s.y * k - y) > 36) return;
      X.found.add(i); sound('clue'); ring(s); addClue(s.clue);
      const all = X.found.size === c.spots.length;
      panel(`${s.clue}. ${all ? '단서를 모두 찾았어요!' : `단서가 ${c.spots.length - X.found.size}개 더 있어요.`}`, buttons());
    });
  };
  const at = e => { const r = look.getBoundingClientRect(), z = r.width / look.offsetWidth; return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z }; };
  onDrag(look, e => {
    const p = at(e), onGlass = Math.hypot(p.x - x, p.y - y) < 95 || Math.hypot(p.x - x - 95, p.y - y - 95) < 60;
    grab = onGlass ? { dx: x - p.x, dy: y - p.y } : { dx: 0, dy: 0 };
    x = p.x + grab.dx; y = p.y + grab.dy; move();
  }, e => { const p = at(e); x = p.x + grab.dx; y = p.y + grab.dy; move(); }, () => { grab = null; });
  move();
  panel(`돋보기를 끌고 다니며 이상한 곳을 찾으세요. 단서가 ${c.spots.length}개 있어요.`, buttons());
}

// 3. 검사
function phaseTest(msg = '수첩의 단서를 보고 꼭 필요한 검사부터 골라 보세요.') {
  const ready = Object.keys(X.c.tests).every(k => X.used.has(k));
  scene().innerHTML = petNow('class="pet" style="left:222px"');
  const el = $('.panel');
  el.innerHTML = `<div class="say">${duckSvg}<p style="flex:1">${msg}</p>${ready ? '<button class="btn go" id="todx">진단하기</button>' : ''}</div>
    <div class="tools">${Object.entries(TOOLS).map(([id, t]) => `<button class="tool ${X.used.has(id) ? 'used' : ''}" data-id="${id}" ${t.need && !S.owned.includes(t.need) || X.used.has(id) ? 'disabled' : ''} title="${t.about}">${ICON[id]}<span>${t.name}</span></button>`).join('')}</div>`;
  el.querySelectorAll('.tool').forEach(b => b.onclick = () => runTest(b.dataset.id));
  if (ready) $('#todx').onclick = () => setPhase(3);
}

function thermoSvg(sp, v) {
  const { min, max, lo, hi } = SPECIES[sp], step = sp === 'turtle' ? 1 : .2, x = t => 90 + (t - min) / (max - min) * 620;
  let ticks = '';
  for (let i = 0; i <= Math.round((max - min) / step); i++) {
    const t = min + i * step, big = i % 5 === 0;
    ticks += `<path d="M${x(t)} 190 v${big ? 28 : 15}" stroke="${INK}" stroke-width="${big ? 5 : 2.5}"/>${big ? `<text x="${x(t)}" y="252" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">${Math.round(t)}</text>` : ''}`;
  }
  return `<svg viewBox="0 0 790 410"><rect x="${x(lo)}" y="112" width="${x(hi) - x(lo)}" height="170" fill="#b9e6c4" rx="8"/><rect x="60" y="130" width="670" height="58" rx="29" fill="#fff" stroke="${INK}" stroke-width="5"/><rect x="62" y="148" width="${x(v) - 62}" height="22" fill="#e4574a"/><circle cx="62" cy="159" r="38" fill="#e4574a" stroke="${INK}" stroke-width="5"/>${ticks}
    <text x="395" y="70" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">초록색은 ${SPECIES[sp].name}의 정상 체온 ${lo}~${hi}℃</text></svg>`;
}
function heartSvg(sp, n) {
  const w = 700 / n, a = Math.min(1, w / 34);
  let d = 'M45 215';
  for (let i = 0; i < n; i++) d += ` h${w * .3} l${w * .1} ${18 * a} l${w * .12} -120 l${w * .14} 170 l${w * .1} ${-50 - 18 * a} h${w * .24}`;
  return `<svg viewBox="0 0 790 410"><rect x="30" y="80" width="730" height="240" rx="14" fill="#12233f"/><path d="${d}" fill="none" stroke="#7fe3b0" stroke-width="4" stroke-linejoin="round"/><text x="395" y="52" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">6초 동안 들은 심장 소리: ${n}번</text><text x="395" y="368" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">${SPECIES[sp].name}의 정상 박동은 1분에 ${SPECIES[sp].beat * 10}번쯤이에요</text></svg>`;
}
function graphSvg(data, unit) {
  const top = Math.ceil(Math.max(...data) * 1.25), lo = Math.min(...data) === Math.max(...data) || data[0] < 3 ? 0 : 2;
  const step = top - lo > 50 ? 50 : top - lo > 4 ? 1 : .5, X0 = 110, y = v => 330 - (v - lo) / (top - lo) * 270, x = i => X0 + 60 + i * 135;
  let grid = '';
  for (let v = lo; v <= top + .001; v += step) grid += `<path d="M${X0} ${y(v)} H760" stroke="#c9d8e4" stroke-width="2"/><text x="${X0 - 14}" y="${y(v) + 8}" text-anchor="end" font-size="22" font-weight="700" fill="${INK}">${+v.toFixed(1)}</text>`;
  return `<svg viewBox="0 0 790 410">${grid}<text x="${X0 - 14}" y="32" text-anchor="end" font-size="22" font-weight="800" fill="${INK}">(${unit})</text><path d="M${data.map((v, i) => `${x(i)} ${y(v)}`).join(' L')}" fill="none" stroke="#e4574a" stroke-width="6"/>
    ${data.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="10" fill="#e4574a" stroke="${INK}" stroke-width="4"/><text x="${x(i)}" y="${y(v) - 20}" text-anchor="middle" font-size="24" font-weight="800" fill="${INK}">${v}</text><text x="${x(i)}" y="376" text-anchor="middle" font-size="22" font-weight="700" fill="${INK}">${i === 4 ? '이번 달' : `${4 - i}달 전`}</text>`).join('')}</svg>`;
}

function runTest(id) {
  const c = X.c, t = c.tests[id], sp = SPECIES[c.sp];
  X.used.add(id);
  if (!t) X.extra++;
  let view, normal = '정상이에요.', clue = `${TOOLS[id].name} 결과는 정상`;
  if (id === 'thermo') view = thermoSvg(c.sp, c.temp || sp.temp);
  if (id === 'heart') { view = heartSvg(c.sp, t ? t.beat : sp.beat); for (let i = 0; i < 4; i++) setTimeout(() => sound('beat'), i * 60000 / ((t ? t.beat : sp.beat) * 10)); }
  if (id === 'scale') { view = graphSvg(t ? t.graph : Array(5).fill(X.w), c.unit); normal = '몸무게가 그대로예요.'; }
  if (id === 'cam') { view = `<svg viewBox="${(t ? t.view : [40, -30, 320, 430]).join(' ')}">${animalInner(c.sp, c.look, 'sick', t && t.extra ? [t.extra] : c.marks)}</svg>`; normal = '크게 봐도 새로운 단서는 없어요.'; clue = '확대 카메라에는 새 단서가 없음'; }
  if (id === 'xray') { view = t || c.sp === 'dog' || c.sp === 'cat' ? xraySvg(t && t.kind) : petNow(''); normal = '뼈도 몸속도 깨끗해요.'; }
  if (id === 'scope') { view = scopeSvg(t ? t.n : 0); normal = '피부 조각뿐이에요. 벌레는 없어요.'; }
  scene().innerHTML = `<div class="monitor">${view}</div>`;
  sound('tick');
  if (!t) {
    return panel(`${TOOLS[id].name} 검사 결과, ${normal}`, [{ label: '수첩에 적고 다른 검사 하기', go: true, do: () => { addClue(clue); phaseTest('이 검사는 정상이었어요. 다른 검사도 골라 볼까요?'); } }]);
  }
  const right = () => {
    sound('good'); addClue(t.clue);
    panel(`맞아요. ${t.clue}!`, [{ label: '수첩에 적었어요', go: true, do: () => phaseTest('중요한 단서를 찾았어요. 이제 진단할 수 있어요.') }]);
  };
  if (t.tap) {
    panel(t.q);
    const svg = $('.monitor svg');
    svg.style.cursor = 'pointer';
    svg.onclick = e => { const p = svgPos(e, svg); if (Math.hypot(p.x - t.tap[0], p.y - t.tap[1]) < t.tap[2]) { svg.onclick = null; right(); } else { sound('soft'); panel(t.hint); } };
    return;
  }
  const ask = msg => panel(msg, t.choices.map(v => ({ label: v, do: () => { if (v === t.ans) right(); else { sound('soft'); ask(t.hint); } } })));
  ask(t.q);
}

// 4. 진단
function phaseDx() {
  const list = shuffle(X.c.dx);
  scene().innerHTML = `<div class="dxs">${list.map(d => `<button class="dx"><b>${d.name}</b>${d.signs.map(s => `<span>${s}</span>`).join('')}</button>`).join('')}</div>`;
  panel(`수첩의 단서와 가장 잘 맞는 카드를 고르세요.`);
  let solved = false;
  scene().querySelectorAll('.dx').forEach((el, i) => el.onclick = () => {
    const d = list[i];
    if (solved || el.classList.contains('no')) return;
    if (d.why) { X.dxMiss++; el.classList.add('no'); sound('soft'); return panel(d.why); }
    solved = true; el.classList.add('yes'); sound('good');
    panel(`진단은 '${d.name}'. 단서가 딱 맞아요!`, [{ label: '치료 시작하기', go: true, do: () => setPhase(4) }]);
  });
}

// 5. 치료
function phaseTreat(i = 0) {
  const t = X.c.treat[i], last = i === X.c.treat.length - 1;
  let over = false;
  TREAT[t.type](t, X.c, X.w, {
    scene: scene(), sound,
    panel: (m, b) => { if (!over) panel(m, b); },
    next: msg => { if (over) return; over = true; panel(msg, [{ label: last ? '치료 끝!' : '다음 치료 하기', go: true, do: () => last ? finish() : phaseTreat(i + 1) }]); }
  });
}

// ── 진료 결과 ──
function finish() {
  const c = X.c;
  const got = [X.asked.size === c.asks.length && X.found.size === c.spots.length, X.extra <= 1, X.dxMiss === 0];
  const n = got.filter(Boolean).length, pay = 20 + n * 10;
  S.coins += pay; S.seen[c.id] = (S.seen[c.id] || 0) + 1; S.best[c.id] = Math.max(S.best[c.id] || 0, n);
  S.today.idx++; S.today.stars += n; S.today.earned += pay; save();
  sound('win');
  const tip = ['질문과 관찰 단서를 모두 모으면 별을 하나 더 받아요.', '필요한 검사부터 고르면 별을 하나 더 받아요.', '수첩과 카드를 하나씩 비교해 보면 별을 하나 더 받아요.'][got.indexOf(false)];
  stage.innerHTML = `<div class="page"><div class="done">${animalSvg(c.sp, c.look, 'happy', [], 'class="pet"')}<div class="stack"><h2>${c.name}, 다 나았어요!</h2><p>보호자: “${c.thanks}”</p>
    <div class="starline">${['꼼꼼히 살피기', '알맞은 검사', '한 번에 진단'].map((s, i) => `<div>${star(got[i])}${s}</div>`).join('')}</div>${tip ? `<p>${tip}</p>` : ''}
    <div class="card"><strong>알아 두면 좋아요</strong>${c.fact}</div><div class="row"><span class="coins">${COIN}+${pay}</span><button class="btn go big" id="ok">로비로 가기</button></div></div></div></div>`;
  $('#ok').onclick = lobby;
}

// ── 하루 마무리 ──
function dayEnd() {
  const t = S.today, story = STORIES[(S.day - 1) % STORIES.length], day = S.day;
  S.day++; S.today = null; save(); sound('win');
  stage.innerHTML = `<div class="page"><h2>${day}일째 진료 끝!</h2><div class="row" style="gap:30px"><span class="coins">${star(true)}별 ${t.stars}개</span><span class="coins">${COIN}오늘 번 코인 ${t.earned}</span></div>
    <div class="row" style="gap:20px">${t.list.map(id => { const c = caseOf(id); return `<div class="card" style="text-align:center;font-weight:800">${animalSvg(c.sp, c.look, 'happy', [], 'width="180" height="194"')}${c.name}</div>`; }).join('')}</div>
    <div class="card"><strong>진짜 수의사 이야기</strong>${story}</div><div class="row"><button class="btn" id="toshop">가게 들르기</button><button class="btn go big" id="ok">다음 날로</button></div></div>`;
  const leave = () => CASES.every(c => S.seen[c.id]) && !S.cert ? certificate(lobby) : lobby();
  $('#ok').onclick = leave;
  $('#toshop').onclick = () => shop(leave);
}

// ── 가게 ──
function shop(back) {
  const card = (it, art) => {
    const own = S.owned.includes(it.id);
    return `<div class="item">${art}<div><b>${it.name}</b>${it.about || ''}<br><button class="btn ${own ? '' : 'go'}" data-id="${it.id}" ${own || S.coins < it.price ? 'disabled' : ''}>${own ? '있어요' : COIN + it.price}</button></div></div>`;
  };
  stage.innerHTML = `<div class="page"><div class="row" style="justify-content:space-between"><h2>가게</h2><div class="row">${coins()}<button class="btn" id="back">나가기</button></div></div>
    <p><b>장비</b>를 사면 다음 날부터 새로운 환자가 와요.</p><div class="shop">${EQUIP.map(i => card(i, ICON[i.id])).join('')}</div><p><b>꾸미기</b>는 로비에 놓여요.</p><div class="shop">${DECOR.map(i => card(i, decoSvg(i.id))).join('')}</div></div>`;
  $('#back').onclick = back;
  stage.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    const it = [...EQUIP, ...DECOR].find(i => i.id === b.dataset.id);
    S.coins -= it.price; S.owned.push(it.id); save(); sound('good'); shop(back);
  });
}

// ── 앨범과 증서 ──
function album() {
  const n = CASES.filter(c => S.seen[c.id]).length;
  stage.innerHTML = `<div class="page"><div class="row" style="justify-content:space-between"><h2>환자 앨범 ${n}/${CASES.length}</h2><div class="row">${S.cert ? '<button class="btn go" id="cert">증서 보기</button>' : ''}<button class="btn" id="back">나가기</button></div></div>
    <div class="album">${CASES.map((c, i) => `<button class="pic" data-i="${i}" ${S.seen[c.id] ? '' : 'disabled'}>${animalSvg(c.sp, c.look, 'happy', [])}${S.seen[c.id] ? `${c.name}<div class="row">${[1, 2, 3].map(k => star(S.best[c.id] >= k)).join('')}</div>` : '아직 못 만났어요'}</button>`).join('')}</div>
    <p style="font-size:18px">게임 속 약의 양은 놀이용이에요. 진짜 동물이 아프면 꼭 동물병원에 가요.</p></div>`;
  $('#back').onclick = lobby;
  if ($('#cert')) $('#cert').onclick = () => certificate(album);
  stage.querySelectorAll('.pic').forEach(b => b.onclick = () => {
    const c = CASES[b.dataset.i];
    popup(`${animalSvg(c.sp, c.look, 'happy', [])}<h2>${c.name}, ${c.dx[0].name}</h2><p>${c.fact}</p><button class="btn go" data-close>닫기</button>`);
  });
}
function certificate(then) {
  S.cert = true; save(); sound('win');
  const v = popup(`<h2>명예 수의사 증서</h2><p style="font-size:26px"><b>${esc(S.name)} 동물병원 원장님</b></p><p>아픈 동물 12마리의 이야기를 귀 기울여 듣고, 단서를 모아 끝까지 돌보았기에 이 증서를 드립니다.</p><div class="row">${star(true)}${star(true)}${star(true)}</div><button class="btn go" id="ok">고맙습니다</button>`, 'cert');
  $('#ok', v).onclick = () => { v.remove(); then(); };
}

fit();
title();
