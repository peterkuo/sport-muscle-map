'use strict';

const el = id => document.getElementById(id);
const storageKey = 'sport-muscle-map.language';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;

function showToast(message, durationMs = 1800) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

const sportById = new Map(SPORTS_DATA.map(s => [s.id, s]));
const CATEGORIES = ['all', 'racket', 'ball', 'precision', 'endurance', 'water', 'strength', 'combat', 'action'];
const COMPARE_PRESETS = [
  ['badminton', 'swimming'],
  ['running', 'swimming'],
  ['tennis', 'yoga'],
  ['cycling', 'rowing']
];

const state = {
  mode: 'single',
  cat: 'all',
  sportA: 'badminton',
  moveIdx: -1, // -1 = sport average, 0..4 = representative move
  compareA: 'badminton',
  compareB: 'swimming',
  selectedMuscle: 20, // quadrizeps default
  leftHanded: false,
  sortBy: 'load', // 'load' | 'asym'
  mobileView: 'map'
};

// Parse deep-link parameters
(() => {
  const p = new URLSearchParams(location.search);
  const m = p.get('mode');
  if (m === 'single' || m === 'compare' || m === 'muscle') state.mode = m;
  const a = p.get('a');
  if (a && sportById.has(a)) { state.sportA = a; state.compareA = a; }
  const b = p.get('b');
  if (b && sportById.has(b)) state.compareB = b;
  const mu = p.get('m');
  if (mu) {
    const idx = MUSCLE_IDS.indexOf(mu);
    if (idx >= 0) state.selectedMuscle = idx;
  }
  if (p.get('hand') === 'left') state.leftHanded = true;
})();

function langCode() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function txt() {
  return messages[langCode()] || messages.en;
}

function sportLabel(id) {
  const c = langCode();
  return (LOCALE_SPORTS[c] && LOCALE_SPORTS[c][id]) || (LOCALE_SPORTS.en && LOCALE_SPORTS.en[id]) || id;
}

function muscleLabel(idx) {
  const c = langCode();
  const key = MUSCLE_IDS[idx];
  return (LOCALE_MUSCLES[c] && LOCALE_MUSCLES[c][key]) || (LOCALE_MUSCLES.en && LOCALE_MUSCLES.en[key]) || key;
}

function catLabel(cat) {
  const c = langCode();
  return (LOCALE_CATS[c] && LOCALE_CATS[c][cat]) || (LOCALE_CATS.en && LOCALE_CATS.en[cat]) || cat;
}

function orientedMatrix(matrix) {
  if (!state.leftHanded) return matrix;
  return matrix.map(([l, r]) => [r, l]);
}

function activeSingleMatrix() {
  const sp = sportById.get(state.sportA) || SPORTS_DATA[0];
  if (state.moveIdx >= 0 && sp.moves[state.moveIdx]) {
    return orientedMatrix(sp.moves[state.moveIdx][2]);
  }
  return orientedMatrix(sp.m);
}

function evidenceSummary(sp) {
  const t = txt();
  if (state.moveIdx >= 0 && sp.moves[state.moveIdx]) {
    const code = sp.moves[state.moveIdx][1];
    if (code === 'm') return { text: t.evMeasured, cls: '' };
    if (code === 'p') return { text: t.evPartial, cls: 'is-partial' };
    return { text: t.evCalc, cls: 'is-calc' };
  }
  const [m, p] = sp.ev;
  if (m > 0) return { text: t.evMeasuredMix.replace('{n}', String(m)).replace('{total}', String(sp.n)), cls: '' };
  if (p > 0) return { text: t.evPartialMix.replace('{n}', String(p)).replace('{total}', String(sp.n)), cls: 'is-partial' };
  return { text: t.evCalcCount.replace('{total}', String(sp.n)), cls: 'is-calc' };
}

function renderCategories() {
  const strip = el('catStrip');
  strip.innerHTML = '';
  for (const cat of CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-pill' + (state.cat === cat ? ' is-active' : '');
    btn.setAttribute('aria-pressed', String(state.cat === cat));
    const span = document.createElement('span');
    span.textContent = catLabel(cat);
    btn.append(span);
    btn.onclick = () => {
      state.cat = cat;
      const list = filteredSports();
      if (!list.some(s => s.id === state.sportA) && list[0]) {
        state.sportA = list[0].id;
        state.moveIdx = -1;
      }
      renderAll();
    };
    strip.append(btn);
  }
}

function filteredSports() {
  if (state.cat === 'all') return SPORTS_DATA;
  return SPORTS_DATA.filter(s => s.cat === state.cat);
}

function populateSelect(selectEl, items, selectedId) {
  selectEl.innerHTML = '';
  for (const sp of items) {
    selectEl.add(new Option(sportLabel(sp.id), sp.id, false, sp.id === selectedId));
  }
  selectEl.value = selectedId;
}

function populateMuscleSelect() {
  const sel = el('muscleSelect');
  sel.innerHTML = '';
  MUSCLE_IDS.forEach((id, idx) => {
    sel.add(new Option(muscleLabel(idx), String(idx), false, idx === state.selectedMuscle));
  });
  sel.value = String(state.selectedMuscle);
}

function renderMoveChips(sp) {
  const box = el('moveChips');
  box.innerHTML = '';
  const t = txt();
  const makeChip = (label, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'move-chip' + (state.moveIdx === idx ? ' is-active' : '');
    btn.setAttribute('aria-pressed', String(state.moveIdx === idx));
    const span = document.createElement('span');
    span.textContent = label;
    btn.append(span);
    btn.onclick = () => { state.moveIdx = idx; renderAll(); };
    return btn;
  };
  box.append(makeChip(t.sportAverage, -1));
  sp.moves.forEach((mv, i) => box.append(makeChip(mv[0], i)));
}

function renderComparePresets() {
  const row = el('comparePresets');
  row.innerHTML = '';
  for (const [a, b] of COMPARE_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    const span = document.createElement('span');
    span.textContent = `${sportLabel(a)} × ${sportLabel(b)}`;
    btn.append(span);
    btn.onclick = () => {
      state.compareA = a;
      state.compareB = b;
      renderAll();
    };
    row.append(btn);
  }
}

function renderLegend() {
  const bar = el('legendBar');
  const t = txt();
  if (state.mode === 'single') {
    bar.innerHTML = `
      <span class="legend-gradient"><span>${t.lowLoad}</span><span class="legend-swatch-bar"></span><span>${t.highLoad}</span></span>
      <span>${t.tapMuscleHint}</span>`;
  } else if (state.mode === 'compare') {
    bar.innerHTML = `
      <span class="legend-item"><span class="legend-dot" style="background:var(--warm)"></span>${sportLabel(state.compareA)}</span>
      <span class="legend-item"><span class="legend-dot" style="background:var(--cool)"></span>${sportLabel(state.compareB)}</span>
      <span class="legend-item"><span class="legend-dot" style="background:var(--both)"></span>${t.sharedHigh}</span>
      <span class="legend-item"><span class="legend-dot" style="background:#eae8de;border:1px solid #d5d3c8"></span>${t.coldZone}</span>`;
  } else {
    bar.innerHTML = `
      <span class="legend-item"><span class="legend-dot" style="background:var(--accent)"></span>${muscleLabel(state.selectedMuscle)}</span>
      <span>${t.tapMuscleHint}</span>`;
  }
}

function renderInspectStrip(matA, matB) {
  const strip = el('muscleInspect');
  const t = txt();
  const idx = state.selectedMuscle;
  const name = muscleLabel(idx);
  if (state.mode === 'single') {
    const [l, r] = matA[idx];
    const diff = Math.abs(l - r);
    const sideNote = diff >= 8 ? (r > l ? ` · ${t.sideRightShort}+${diff}` : ` · ${t.sideLeftShort}+${diff}`) : '';
    strip.innerHTML = `<span class="inspect-name">${name}</span><span class="inspect-nums">${t.sideLeftShort} ${l}% · ${t.sideRightShort} ${r}%${sideNote}</span>`;
  } else if (state.mode === 'compare') {
    const aPeak = Math.max(matA[idx][0], matA[idx][1]);
    const bPeak = Math.max(matB[idx][0], matB[idx][1]);
    strip.innerHTML = `<span class="inspect-name">${name}</span><span class="inspect-nums">A ${aPeak}% · B ${bPeak}%</span>`;
  } else {
    const topSport = SPORTS_DATA.map(s => ({ s, v: Math.max(s.m[idx][0], s.m[idx][1]) })).sort((x, y) => y.v - x.v)[0];
    strip.innerHTML = `<span class="inspect-name">${name}</span><span class="inspect-nums">${t.topSportPrefix}: ${sportLabel(topSport.s.id)} (${topSport.v}%)</span>`;
  }
}

function kpiHTML(cards) {
  return cards.map(c => `
    <div class="kpi-card">
      <span class="kpi-label">${c.label}</span>
      <span class="kpi-val">${c.val}</span>
      <span class="kpi-sub">${c.sub || ''}</span>
    </div>`).join('');
}

function renderBreakdownAndKPIs(matA, matB) {
  const t = txt();
  const kpi = el('kpiGrid');
  const list = el('breakdownList');
  const sortSwitch = el('sortSwitch');
  list.innerHTML = '';

  if (state.mode === 'single') {
    sortSwitch.hidden = false;
    el('breakdownTitle').textContent = t.breakdownSingle;
    const rows = MUSCLE_IDS.map((_, i) => {
      const [l, r] = matA[i];
      return { i, l, r, peak: Math.max(l, r), diff: Math.abs(l - r) };
    });
    const topPeak = [...rows].sort((a, b) => b.peak - a.peak)[0];
    const topAsym = [...rows].sort((a, b) => b.diff - a.diff)[0];
    const activeCount = rows.filter(x => x.peak >= 40).length;

    kpi.innerHTML = kpiHTML([
      { label: t.kpiPeak, val: `${topPeak.peak}%`, sub: muscleLabel(topPeak.i) },
      { label: t.kpiAsym, val: `Δ${topAsym.diff}%`, sub: topAsym.diff >= 8 ? muscleLabel(topAsym.i) : t.balanced },
      { label: t.kpiActive, val: `${activeCount} / 25`, sub: t.kpiActiveSub }
    ]);

    rows.sort((a, b) => state.sortBy === 'asym' ? (b.diff - a.diff || b.peak - a.peak) : (b.peak - a.peak || b.diff - a.diff));
    for (const r of rows) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-row' + (r.i === state.selectedMuscle ? ' is-selected' : '');
      const deltaTag = r.diff >= 8 ? `<span class="delta-tag">Δ${r.diff}</span>` : '';
      btn.innerHTML = `
        <span class="bar-name">${muscleLabel(r.i)}</span>
        <span class="bar-stat">${t.sideLeftShort} ${r.l} · ${t.sideRightShort} ${r.r}${deltaTag}</span>
        <div class="dual-bars" aria-hidden="true">
          <div class="track track-left"><div class="fill" style="width:${r.l}%;background:${BODY_SVG.heatColor(r.l)}"></div></div>
          <div class="track"><div class="fill" style="width:${r.r}%;background:${BODY_SVG.heatColor(r.r)}"></div></div>
        </div>`;
      btn.onclick = () => { state.selectedMuscle = r.i; renderAll(); };
      list.append(btn);
    }
  } else if (state.mode === 'compare') {
    sortSwitch.hidden = true;
    el('breakdownTitle').textContent = t.breakdownCompare;
    const rows = MUSCLE_IDS.map((_, i) => {
      const a = Math.max(matA[i][0], matA[i][1]);
      const b = Math.max(matB[i][0], matB[i][1]);
      const diff = a - b;
      let grp = 'cold';
      if (a >= 42 && b >= 42 && Math.abs(diff) < 16) grp = 'both';
      else if (diff >= 12 && a >= 28) grp = 'a';
      else if (diff <= -12 && b >= 28) grp = 'b';
      else if (Math.max(a, b) >= 32) grp = 'both';
      return { i, a, b, diff: Math.abs(diff), grp };
    });
    const shared = rows.filter(x => x.grp === 'both').length;
    const comp = rows.filter(x => x.grp === 'a' || x.grp === 'b').length;
    const cold = rows.filter(x => x.grp === 'cold').length;

    kpi.innerHTML = kpiHTML([
      { label: t.kpiShared, val: `${shared}`, sub: t.kpiMuscles },
      { label: t.kpiComplement, val: `${comp}`, sub: t.kpiMuscles },
      { label: t.kpiCold, val: `${cold}`, sub: t.kpiColdSub }
    ]);

    const order = { both: 0, a: 1, b: 2, cold: 3 };
    const tagText = { both: t.tagBoth, a: t.tagA, b: t.tagB, cold: t.tagCold };
    rows.sort((x, y) => order[x.grp] - order[y.grp] || Math.max(y.a, y.b) - Math.max(x.a, x.b));

    for (const r of rows) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-row' + (r.i === state.selectedMuscle ? ' is-selected' : '');
      btn.innerHTML = `
        <span class="bar-name"><span class="group-tag t-${r.grp}">${tagText[r.grp]}</span>${muscleLabel(r.i)}</span>
        <span class="bar-stat">A ${r.a}% · B ${r.b}%</span>
        <div class="dual-bars" aria-hidden="true">
          <div class="track"><div class="fill" style="width:${r.a}%"></div></div>
          <div class="track"><div class="fill is-b" style="width:${r.b}%"></div></div>
        </div>`;
      btn.onclick = () => { state.selectedMuscle = r.i; renderAll(); };
      list.append(btn);
    }
  } else {
    sortSwitch.hidden = true;
    el('breakdownTitle').textContent = t.breakdownMuscle;
    const idx = state.selectedMuscle;
    const ranked = SPORTS_DATA.map(sp => {
      const m = orientedMatrix(sp.m)[idx];
      return { sp, l: m[0], r: m[1], peak: Math.max(m[0], m[1]), diff: Math.abs(m[0] - m[1]) };
    }).sort((a, b) => b.peak - a.peak);

    const avgLoad = Math.round(ranked.reduce((acc, x) => acc + x.peak, 0) / ranked.length);
    const highCount = ranked.filter(x => x.peak >= 50).length;

    kpi.innerHTML = kpiHTML([
      { label: t.kpiTopSport, val: `${ranked[0].peak}%`, sub: sportLabel(ranked[0].sp.id) },
      { label: t.kpiHighSports, val: `${highCount}`, sub: t.kpiOutOf64 },
      { label: t.kpiAvgLoad, val: `${avgLoad}%`, sub: muscleLabel(idx) }
    ]);

    for (const r of ranked.slice(0, 12)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-row';
      btn.innerHTML = `
        <span class="bar-name">${sportLabel(r.sp.id)}</span>
        <span class="bar-stat">${t.sideLeftShort} ${r.l} · ${t.sideRightShort} ${r.r}</span>
        <div class="dual-bars" aria-hidden="true">
          <div class="track track-left"><div class="fill is-accent" style="width:${r.l}%"></div></div>
          <div class="track"><div class="fill is-accent" style="width:${r.r}%"></div></div>
        </div>`;
      btn.onclick = () => {
        state.mode = 'single';
        state.cat = 'all';
        state.sportA = r.sp.id;
        state.moveIdx = -1;
        state.mobileView = 'map';
        renderAll();
      };
      list.append(btn);
    }
  }
}

function renderAll() {
  const t = txt();
  // Mode tabs & blocks
  for (const [id, m] of [['modeSingle', 'single'], ['modeCompare', 'compare'], ['modeMuscle', 'muscle']]) {
    const b = el(id);
    const on = state.mode === m;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  }
  el('controlsSingle').hidden = state.mode !== 'single';
  el('controlsCompare').hidden = state.mode !== 'compare';
  el('controlsMuscle').hidden = state.mode !== 'muscle';

  // Mobile view switch
  el('workspace').dataset.mobileView = state.mobileView;
  el('viewMap').classList.toggle('is-active', state.mobileView === 'map');
  el('viewData').classList.toggle('is-active', state.mobileView === 'data');

  // Sort buttons
  el('sortLoad').classList.toggle('is-active', state.sortBy === 'load');
  el('sortAsym').classList.toggle('is-active', state.sortBy === 'asym');

  // Handedness toggle
  const flipBtn = el('flipHand');
  flipBtn.setAttribute('aria-pressed', String(state.leftHanded));
  el('flipHandLabel').textContent = state.leftHanded ? t.domLeft : t.domRight;
  flipBtn.hidden = state.mode === 'muscle';

  // Controls population
  renderCategories();
  populateSelect(el('sportA'), filteredSports(), state.sportA);
  populateSelect(el('compareA'), SPORTS_DATA, state.compareA);
  populateSelect(el('compareB'), SPORTS_DATA, state.compareB);
  populateMuscleSelect();
  renderComparePresets();

  const spA = sportById.get(state.sportA) || SPORTS_DATA[0];
  const spCompA = sportById.get(state.compareA) || SPORTS_DATA[0];
  const spCompB = sportById.get(state.compareB) || SPORTS_DATA[1];
  renderMoveChips(spA);

  // Stage heading & badge
  const badge = el('evidenceBadge');
  if (state.mode === 'single') {
    const moveSuffix = state.moveIdx >= 0 && spA.moves[state.moveIdx] ? ` · ${spA.moves[state.moveIdx][0]}` : '';
    el('stageHeading').textContent = sportLabel(spA.id) + moveSuffix;
    const ev = evidenceSummary(spA);
    badge.textContent = ev.text;
    badge.className = 'badge ' + ev.cls;
    badge.hidden = false;
  } else if (state.mode === 'compare') {
    el('stageHeading').textContent = `${sportLabel(spCompA.id)} vs ${sportLabel(spCompB.id)}`;
    badge.textContent = t.compareBadge;
    badge.className = 'badge is-partial';
    badge.hidden = false;
  } else {
    el('stageHeading').textContent = muscleLabel(state.selectedMuscle);
    badge.textContent = t.muscleBadge;
    badge.className = 'badge';
    badge.hidden = false;
  }

  // Matrices & SVG update
  const matA = state.mode === 'compare' ? orientedMatrix(spCompA.m) : activeSingleMatrix();
  const matB = orientedMatrix(spCompB.m);
  const muscleNames = MUSCLE_IDS.map((_, i) => muscleLabel(i));
  BODY_SVG.updateColors(el('bodyStage'), {
    mode: state.mode,
    matrixA: matA,
    matrixB: matB,
    selectedMuscle: state.selectedMuscle,
    muscleNames,
    sideNames: { left: t.sideLeftShort, right: t.sideRightShort }
  });

  // Update SVG labels for locale
  const frontLbl = el('svgFrontLabel');
  const backLbl = el('svgBackLabel');
  if (frontLbl) frontLbl.textContent = t.viewFront;
  if (backLbl) backLbl.textContent = t.viewBack;
  for (const id of ['svgFrontL', 'svgBackL']) { const n = el(id); if (n) n.textContent = t.sideLeftShort; }
  for (const id of ['svgFrontR', 'svgBackR']) { const n = el(id); if (n) n.textContent = t.sideRightShort; }

  renderLegend();
  renderInspectStrip(matA, matB);
  renderBreakdownAndKPIs(matA, matB);
}

function translate() {
  const code = langCode();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  el('share').setAttribute('aria-label', t.share);
  el('swapSports').setAttribute('aria-label', t.swap);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (t[node.dataset.text] !== undefined) node.textContent = t[node.dataset.text];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'sport-muscle-map', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAll();
}

// Wire controls
BODY_SVG.render(el('bodyStage'), { front: 'FRONT', back: 'BACK', ariaLabel: 'Bilateral muscle map' }, muscleIdx => {
  state.selectedMuscle = muscleIdx;
  renderAll();
});

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => dialog.showModal();

for (const id of ['modeSingle', 'modeCompare', 'modeMuscle']) {
  el(id).onclick = () => {
    state.mode = el(id).dataset.mode;
    renderAll();
  };
}
el('viewMap').onclick = () => { state.mobileView = 'map'; renderAll(); };
el('viewData').onclick = () => { state.mobileView = 'data'; renderAll(); };
el('flipHand').onclick = () => { state.leftHanded = !state.leftHanded; renderAll(); };
el('sportA').onchange = e => { state.sportA = e.target.value; state.moveIdx = -1; renderAll(); };
el('compareA').onchange = e => { state.compareA = e.target.value; renderAll(); };
el('compareB').onchange = e => { state.compareB = e.target.value; renderAll(); };
el('swapSports').onclick = () => { [state.compareA, state.compareB] = [state.compareB, state.compareA]; renderAll(); };
el('muscleSelect').onchange = e => { state.selectedMuscle = Number(e.target.value); renderAll(); };
el('sortLoad').onclick = () => { state.sortBy = 'load'; renderAll(); };
el('sortAsym').onclick = () => { state.sortBy = 'asym'; renderAll(); };

function buildSharePayload() {
  const t = txt();
  let url = '';
  if (/^https?:$/.test(location.protocol)) {
    const u = new URL(location.origin + location.pathname);
    u.searchParams.set('mode', state.mode);
    if (state.mode === 'single') u.searchParams.set('a', state.sportA);
    else if (state.mode === 'compare') { u.searchParams.set('a', state.compareA); u.searchParams.set('b', state.compareB); }
    else u.searchParams.set('m', MUSCLE_IDS[state.selectedMuscle]);
    if (state.leftHanded) u.searchParams.set('hand', 'left');
    url = u.toString();
  }
  let text = t.appTitle;
  if (state.mode === 'single') {
    const mat = activeSingleMatrix();
    const top = MUSCLE_IDS.map((_, i) => ({ i, p: Math.max(mat[i][0], mat[i][1]), d: Math.abs(mat[i][0] - mat[i][1]) }));
    const hi = [...top].sort((a, b) => b.p - a.p)[0];
    const asym = [...top].sort((a, b) => b.d - a.d)[0];
    text = `${t.appTitle}: ${sportLabel(state.sportA)} — ${muscleLabel(hi.i)} ${hi.p}% · ${t.kpiAsym} Δ${asym.d}% (${muscleLabel(asym.i)})`;
  } else if (state.mode === 'compare') {
    text = `${t.appTitle}: ${sportLabel(state.compareA)} vs ${sportLabel(state.compareB)}`;
  } else {
    text = `${t.appTitle}: ${muscleLabel(state.selectedMuscle)}`;
  }
  return { title: t.appTitle, text, url, summary: url ? `${text}\n${url}` : text };
}

el('share').onclick = async () => {
  const t = txt();
  const payload = buildSharePayload();
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(payload.summary);
      showToast(t.shareCopied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = payload.summary;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.shareCopied : t.shareFailed);
  } catch {
    showToast(t.shareFailed);
  }
};

globalThis.webAppCanReload = () => true;
translate();
