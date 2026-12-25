// 치료 놀이 6종 (뽑기, 닦기, 붕대, 약 재기, 나누기, 온도 맞추기)
// 각 함수는 ui.scene에 그리고 ui.panel로 말하며, 끝나면 ui.next()를 부른다

// 화면 좌표를 SVG 안쪽 좌표로 바꾼다
function svgPos(e, svg) {
  const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
  const s = Math.min(r.width / v.width, r.height / v.height);
  return { x: v.x + (e.clientX - r.left - (r.width - v.width * s) / 2) / s, y: v.y + (e.clientY - r.top - (r.height - v.height * s) / 2) / s };
}
function onDrag(el, down, move, up) {
  let on = false;
  el.addEventListener('pointerdown', e => { on = true; try { el.setPointerCapture(e.pointerId); } catch (_) { /* 이미 끝난 터치 */ } down(e); });
  el.addEventListener('pointermove', e => { if (on) move(e); });
  ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, () => { if (on) { on = false; up && up(); } }));
}

// 치료에 필요한 정답 양
function doseNeed(t, w) { return t.per * (t.times || w / (t.base || 1)); }

const STOMACH = `<rect x="-300" y="-100" width="1000" height="500" fill="#e98f86"/><path d="M-40 70 C60 0 340 0 440 70 V260 C340 330 60 330 -40 260Z" fill="#f7b9ae" stroke="${INK}" stroke-width="4"/><path d="M20 110 q60 -30 110 0 M240 90 q60 -24 120 8 M40 250 q70 30 130 4 M250 256 q60 20 110 -10" fill="none" stroke="#e98f86" stroke-width="10" stroke-linecap="round"/>`;
const BUTTON = `<g stroke="${INK}" stroke-width="4"><circle cx="200" cy="200" r="36" fill="#4a90c2"/><circle cx="200" cy="200" r="25" fill="none"/></g><g fill="${INK}"><circle cx="191" cy="191" r="5"/><circle cx="209" cy="191" r="5"/><circle cx="191" cy="209" r="5"/><circle cx="209" cy="209" r="5"/></g>`;

const TREAT = {
  pull(t, c, w, ui) {
    const back = t.stomach ? STOMACH : animalInner(c.sp, c.look, 'sick', c.marks.filter(m => m !== t.item));
    ui.scene.innerHTML = `<svg class="work" viewBox="${t.view.join(' ')}">${back}<g id="item" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${t.stomach ? BUTTON : MARKS[t.item]}</g></svg>`;
    ui.panel(t.say);
    const svg = ui.scene.firstChild, item = svg.querySelector('#item'), far = t.view[3] * .4;
    let start = null, d = 0;
    onDrag(svg, e => { const p = svgPos(e, svg); start = Math.hypot(p.x - t.x, p.y - t.y) < t.r ? p : null; if (!start) ui.panel('물건 위에 손가락을 올리고 끌어 주세요.'); },
      e => {
        if (!start) return;
        const p = svgPos(e, svg); d = start.y - p.y;
        item.setAttribute('transform', `translate(${p.x - start.x},${p.y - start.y})`);
        if (d > far) { start = null; item.remove(); ui.sound('good'); ui.next('쏙! 깨끗하게 빠졌어요.'); }
      },
      () => { if (start) { start = null; item.removeAttribute('transform'); ui.panel('조금만 더! 위로 길게 끌어 주세요.'); } });
  },

  rub(t, c, w, ui) {
    const v = t.view, r = v[2] * .055, full = t.tool ? 30 : 8; // full: 다 닦일 때까지 문지를 횟수
    const marks = c.marks.filter(m => m !== 'thornItem' && m !== 'cheek' && m !== 'ear');
    ui.scene.innerHTML = `<svg class="work" viewBox="${v.join(' ')}"><g id="body">${animalInner(c.sp, c.look, 'sick', marks)}</g>
      ${t.dots.map(([x, y]) => `<circle class="dot" ${t.tool ? 'visibility="hidden"' : ''} cx="${x}" cy="${y}" r="${r}" fill="${t.color}" stroke="${INK}" stroke-width="1"/>`).join('')}
      <circle id="pad" cx="${v[0] + v[2] * .85}" cy="${v[1] + v[3] * .2}" r="${v[2] * .09}" fill="${t.tool ? '#b9c2d0' : '#fff'}" stroke="${INK}" stroke-width="1.500"/></svg>`;
    ui.panel(t.say);
    const svg = ui.scene.firstChild, pad = svg.querySelector('#pad');
    const dots = [...svg.querySelectorAll('.dot')].map((el, i) => ({ el, x: t.dots[i][0], y: t.dots[i][1], hp: full }));
    let left = dots.length, last = null;
    const go = e => {
      const p = svgPos(e, svg);
      pad.setAttribute('cx', p.x); pad.setAttribute('cy', p.y);
      const moved = !last || Math.hypot(p.x - last.x, p.y - last.y) > .4; last = p;
      if (moved) dots.forEach(d => {
        if (d.hp > 0 && Math.hypot(p.x - d.x, p.y - d.y) < v[2] * .11) {
          d.hp--; d.el.setAttribute('opacity', d.hp / full);
          // 이 갈기: 문지른 만큼 이가 짧아진다
          if (t.tool) svg.querySelector('#body').innerHTML = animalInner(c.sp, { ...c.look, longTeeth: 13 + 27 * dots.reduce((a, o) => a + o.hp, 0) / (full * dots.length) }, 'sick', marks);
          if (!d.hp) { left--; ui.sound('tick'); if (!left) ui.next('반짝반짝 깨끗해졌어요.'); }
        }
      });
    };
    onDrag(svg, go, go);
  },

  wrap(t, c, w, ui) {
    const clean = c.marks.filter(m => m !== 'thornItem');
    ui.scene.innerHTML = `<svg class="work" viewBox="${t.view.join(' ')}">${animalInner(c.sp, c.look, 'sick', clean)}<g id="bands"></g></svg>`;
    ui.panel(t.say);
    const svg = ui.scene.firstChild, bands = svg.querySelector('#bands');
    let side = 0, n = 0;
    onDrag(svg, () => { side = 0; }, e => {
      const x = svgPos(e, svg).x - t.x, now = x > 12 ? 1 : x < -12 ? -1 : 0;
      if (!now || now === side || n >= 6) return;
      if (side) {
        bands.innerHTML += `<rect x="${t.x - t.w / 2}" y="${t.y + 14 - n * 9}" width="${t.w}" height="13" rx="5" fill="#fff" stroke="${INK}" stroke-width="2" transform="rotate(${n % 2 ? 6 : -6} ${t.x} ${t.y})"/>`;
        n++; ui.sound('tick');
        if (n === 6) ui.next('튼튼하게 감았어요!');
      }
      side = now;
    });
  },

  dose(t, c, w, ui) {
    const need = doseNeed(t, w), X = 90, W = 560;
    let val = 0, miss = 0;
    const per = t.times ? `1${t.timesUnit}에` : `${t.base || 1}${c.unit}에`;
    const facts = [t.times ? `${t.timesUnit} ${t.times}개` : `몸무게 ${w}${c.unit}`, `${per} ${t.per}${t.unit}`];
    const ticks = Array.from({ length: t.max + 1 }, (_, i) => {
      const big = i % 5 === 0, x = X + W * i / t.max;
      return `<path d="M${x} 210 v${big ? 26 : 14}" stroke-width="${big ? 5 : 3}"/>${big ? `<text x="${x}" y="268" text-anchor="middle" stroke="none" fill="${INK}" font-size="28" font-weight="800">${i}</text>` : ''}`;
    }).join('');
    ui.scene.innerHTML = `<svg class="work" viewBox="0 0 824 440"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M90 165 H60 V175 H22" fill="none" stroke-width="8"/><rect x="${X}" y="120" width="${W}" height="90" rx="10" fill="#fff"/><rect id="liq" x="${X}" y="123" width="0" height="84" fill="#7cc6e8" stroke="none"/>${ticks}
      <g id="plunger"><rect x="${X}" y="122" width="16" height="86" fill="${INK}"/><path d="M${X + 16} 165 h110" stroke-width="16"/><rect x="${X + 118}" y="105" width="26" height="120" rx="10" fill="#e4574a"/></g></g>
      <text id="val" x="370" y="350" text-anchor="middle" font-size="60" font-weight="900" fill="${INK}"></text></svg>
      <div class="chips" style="position:absolute;left:24px;top:20px">${facts.map(f => `<span>${f}</span>`).join('')}</div>`;
    const svg = ui.scene.querySelector('svg');
    const set = v => {
      val = Math.max(0, Math.min(t.max, Math.round(v / t.step) * t.step));
      const px = W * val / t.max;
      svg.querySelector('#liq').setAttribute('width', px);
      svg.querySelector('#plunger').setAttribute('transform', `translate(${px},0)`);
      svg.querySelector('#val').textContent = val + t.unit;
    };
    const buttons = [
      { label: '1 줄이기', do: () => set(val - 1) }, { label: '1 늘리기', do: () => set(val + 1) },
      { label: '약 주기', go: true, do: () => {
        if (val === need) { ui.sound('good'); return ui.next('딱 맞는 양이에요!'); }
        miss++; ui.sound('soft');
        const k = need / t.per, many = val > need ? '조금 많아요.' : '조금 모자라요.';
        const unit = t.times ? t.timesUnit : c.unit, base = t.times ? 1 : t.base || 1;
        ui.panel(miss === 1 ? `${many} ${base}${unit}에 ${t.per}${t.unit}, ${base * 2}${unit}에는 ${t.per * 2}${t.unit}이에요.` : `${many} ${t.per}${t.unit}씩 ${k}번이니까 ${t.per} × ${k}만큼 필요해요.`, buttons);
      } }];
    set(0); ui.panel(t.say, buttons);
    let grab = 0;
    const toVal = x => (x - X) / W * t.max;
    onDrag(svg, e => { const x = svgPos(e, svg).x, head = X + W * val / t.max; grab = x > head - 20 && x < head + 170 ? x - head : 0; set(toVal(x - grab)); }, e => set(toVal(svgPos(e, svg).x - grab)));
  },

  split(t, c, w, ui) {
    let cups;
    const each = t.total / t.cups.length;
    const draw = () => {
      const left = t.total - cups.reduce((a, b) => a + b);
      ui.scene.innerHTML = `<div class="remain">남은 ${t.thing} ${left}${t.unit}</div><div class="cups">${t.cups.map((n, i) => `<button class="cup"><i style="height:${Math.min(75, cups[i] / each * 50)}%"></i><b>${n}</b><em>${cups[i]}${t.unit}</em></button>`).join('')}</div>`;
      ui.scene.querySelectorAll('.cup').forEach((el, i) => el.onclick = () => {
        if (left <= 0) return ui.panel('다 나눴어요. 세 그릇이 똑같은지 보세요.', buttons);
        cups[i] += t.step; ui.sound('tick'); draw();
      });
    };
    const reset = () => { cups = t.cups.map(() => 0); draw(); };
    const buttons = [{ label: '다시 담기', do: () => { reset(); ui.panel(t.say, buttons); } }, { label: '다 나눴어요', go: true, do: () => {
      if (cups.every(v => v === each)) { ui.sound('good'); return ui.next('세 번 모두 똑같아요!'); }
      ui.sound('soft');
      ui.panel(cups.reduce((a, b) => a + b) < t.total ? '아직 다 담지 않았어요. 남은 양도 모두 나눠 주세요.' : `똑같지 않아요. ${t.total} ÷ ${t.cups.length}을 떠올리고 다시 담아 볼까요?`, buttons);
    } }];
    reset(); ui.panel(`${t.say} 누를 때마다 ${t.step}${t.unit}씩 담겨요.`, buttons);
  },

  lamp(t, c, w, ui) {
    ui.scene.innerHTML = `<svg class="work" viewBox="0 0 824 440"><rect y="360" width="824" height="80" fill="#f0d9a4"/><path d="M300 0 V400" stroke="${INK}" stroke-width="10"/><svg x="120" y="120" width="300" height="290" viewBox="0 -30 400 430">${animalInner(c.sp, c.look, 'sick', c.marks)}</svg>
      <g id="lamp"><path d="M190 30 L110 400 H440 L360 30Z" fill="#ffc94d" opacity=".25"/><path d="M190 30 a85 60 0 0 1 170 0z" fill="#e4574a" stroke="${INK}" stroke-width="5"/><circle cx="275" cy="34" r="16" fill="#fff3c4" stroke="${INK}" stroke-width="4"/></g>
      <text id="deg" x="620" y="230" text-anchor="middle" font-size="84" font-weight="900" fill="${INK}"></text><text x="620" y="290" text-anchor="middle" font-size="26" font-weight="700" fill="${INK}">목표 ${t.lo}~${t.hi}℃</text></svg>`;
    const svg = ui.scene.firstChild; let y = 0, deg = 20, y0 = 0, from = 0;
    const set = v => { y = Math.max(0, Math.min(140, v)); deg = Math.round(20 + y / 140 * 24); svg.querySelector('#lamp').setAttribute('transform', `translate(0,${y})`); svg.querySelector('#deg').textContent = deg + '℃'; };
    const buttons = [{ label: '1℃ 낮추기', do: () => set((deg - 1 - 20) / 24 * 140) }, { label: '1℃ 높이기', do: () => set((deg + 1 - 20) / 24 * 140) }, { label: '여기로 고정', go: true, do: () => {
      if (deg >= t.lo && deg <= t.hi) { ui.sound('good'); return ui.next('따뜻하고 딱 좋아요!'); }
      ui.sound('soft'); ui.panel(deg < t.lo ? '아직 추워요. 등을 더 가까이 내려 주세요.' : '너무 뜨거워요. 등을 위로 올려 주세요.', buttons);
    } }];
    set(0); ui.panel(t.say, buttons);
    onDrag(svg, e => { y0 = svgPos(e, svg).y; from = y; }, e => set(from + svgPos(e, svg).y - y0));
  }
};
if (typeof module !== 'undefined') module.exports = { doseNeed, TREAT };
