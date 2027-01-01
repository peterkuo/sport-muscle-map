'use strict';

// Original 2D bilateral anatomical SVG map (Front + Back views) covering all 25 muscle groups.
// Note on anatomical orientation:
// - Front view (center x = 110): viewer's left (x < 110) is the person's RIGHT (side 1); viewer's right (x > 110) is the person's LEFT (side 0).
// - Back view (center x = 310): viewer's left (x < 310) is the person's LEFT (side 0); viewer's right (x > 310) is the person's RIGHT (side 1).
const BODY_SVG = (() => {
  const mirrorPath = (d, cx) => d.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, cmd, raw) => {
    const nums = raw.trim().match(/-?\d*\.?\d+/g);
    if (!nums) return cmd;
    const vals = nums.map(Number);
    const c = cmd.toUpperCase();
    if (c === 'H') return cmd + vals.map(x => +(2 * cx - x).toFixed(1)).join(' ');
    if (c === 'V') return cmd + vals.join(' ');
    const out = [];
    for (let i = 0; i < vals.length; i += 2) {
      out.push(+(2 * cx - vals[i]).toFixed(1), vals[i + 1]);
    }
    return cmd + out.join(' ');
  });

  // Front view muscle shapes defined on viewer-left half (person's RIGHT, cx = 110)
  const FRONT_SHAPES = [
    { idx: 0,  d: 'M102 64 L109 64 L109 84 L99 81 Z' }, // hals (front neck)
    { idx: 2,  d: 'M99 81 L78 90 L86 98 L103 88 Z' }, // trapez (upper trapezius visible from front)
    { idx: 4,  d: 'M78 91 C68 95 63 107 65 121 L77 119 L82 99 Z' }, // delta_v (front deltoid)
    { idx: 5,  d: 'M65 103 C60 110 58 122 61 131 L68 128 L69 114 Z' }, // delta_s (side deltoid)
    { idx: 8,  d: 'M82 98 L109 94 L109 125 C97 127 84 123 79 116 Z' }, // brust (chest)
    { idx: 9,  d: 'M79 122 L87 126 L88 148 L79 144 Z' }, // serratus
    { idx: 10, d: 'M62 128 L75 125 L73 164 L60 163 Z' }, // bizeps
    { idx: 12, d: 'M59 167 L72 167 L65 212 L54 209 Z' }, // unterarm_b (forearm flexors)
    { idx: 14, d: 'M93 128 L109 128 L109 194 L95 190 Z' }, // bauch (abs)
    { idx: 15, d: 'M81 146 L93 144 L94 188 L82 183 Z' }, // schraeg (obliques)
    { idx: 19, d: 'M83 187 L101 194 L97 215 L81 208 Z' }, // hueftbeuger (hip flexors)
    { idx: 21, d: 'M101 205 L109 208 L106 266 L96 262 Z' }, // adduktoren (inner thigh)
    { idx: 20, d: 'M78 210 L99 216 L96 286 L79 284 C74 260 74 232 78 210 Z' }, // quadrizeps
    { idx: 24, d: 'M80 298 L93 298 L92 364 L81 364 Z' } // schienbein (shin)
  ];

  // Back view muscle shapes defined on viewer-left half (person's LEFT, cx = 310)
  const BACK_SHAPES = [
    { idx: 1,  d: 'M301 64 L309 64 L309 86 L298 83 Z' }, // nacken (back neck)
    { idx: 2,  d: 'M298 83 L309 85 L309 132 L292 114 L278 93 Z' }, // trapez
    { idx: 5,  d: 'M264 103 C259 111 258 122 261 131 L268 127 L269 113 Z' }, // delta_s
    { idx: 6,  d: 'M278 93 L266 101 L267 123 L281 117 Z' }, // delta_h (rear deltoid)
    { idx: 7,  d: 'M282 106 L296 114 L294 132 L280 125 Z' }, // rotatoren (rotator cuff)
    { idx: 3,  d: 'M278 126 L297 133 L296 171 L282 161 Z' }, // latissimus
    { idx: 11, d: 'M262 128 L275 126 L273 165 L260 163 Z' }, // trizeps
    { idx: 13, d: 'M259 167 L272 167 L265 212 L254 209 Z' }, // unterarm_s (forearm extensors)
    { idx: 16, d: 'M297 134 L309 134 L309 190 L297 187 Z' }, // strecker (lower back / erector)
    { idx: 18, d: 'M279 183 L291 187 L286 208 L276 202 Z' }, // glut_med (gluteus medius)
    { idx: 17, d: 'M285 190 L309 191 L309 229 L280 223 Z' }, // gluteus (gluteus maximus)
    { idx: 22, d: 'M279 226 L305 231 L301 286 L280 284 Z' }, // hamstrings
    { idx: 23, d: 'M281 298 L299 298 L295 364 L283 364 Z' } // wade (calf)
  ];

  const silhouette = cx => `
    <g class="body-silhouette">
      <ellipse cx="${cx}" cy="40" rx="18" ry="22"/>
      <path d="M${cx - 10} 60 L${cx + 10} 60 L${cx + 13} 82 L${cx + 42} 93 C${cx + 52} 99 ${cx + 56} 118 ${cx + 53} 145 L${cx + 62} 214 L${cx + 56} 238 L${cx + 46} 235 L${cx + 46} 212 L${cx + 36} 152 L${cx + 32} 190 C${cx + 36} 218 ${cx + 35} 260 ${cx + 31} 296 L${cx + 30} 372 L${cx + 34} 388 L${cx + 14} 388 L${cx + 14} 370 L${cx + 11} 296 L${cx + 3} 218 L${cx - 3} 218 L${cx - 11} 296 L${cx - 14} 370 L${cx - 14} 388 L${cx - 34} 388 L${cx - 30} 372 L${cx - 31} 296 C${cx - 35} 260 ${cx - 36} 218 ${cx - 32} 190 L${cx - 36} 152 L${cx - 46} 212 L${cx - 46} 235 L${cx - 56} 238 L${cx - 62} 214 L${cx - 53} 145 C${cx - 56} 118 ${cx - 52} 99 ${cx - 42} 93 L${cx - 13} 82 Z"/>
    </g>`;

  function render(container, labels, onSelect) {
    const parts = [];
    parts.push(`<svg class="body-svg" viewBox="0 0 420 404" role="img" aria-label="${labels.ariaLabel}">`);
    parts.push(`<text x="110" y="14" text-anchor="middle" class="svg-view-label" id="svgFrontLabel">${labels.front}</text>`);
    parts.push(`<text x="310" y="14" text-anchor="middle" class="svg-view-label" id="svgBackLabel">${labels.back}</text>`);
    parts.push(`<text x="48" y="34" text-anchor="middle" class="svg-side-label" id="svgFrontR">R</text>`);
    parts.push(`<text x="172" y="34" text-anchor="middle" class="svg-side-label" id="svgFrontL">L</text>`);
    parts.push(`<text x="248" y="34" text-anchor="middle" class="svg-side-label" id="svgBackL">L</text>`);
    parts.push(`<text x="372" y="34" text-anchor="middle" class="svg-side-label" id="svgBackR">R</text>`);
    parts.push(silhouette(110));
    parts.push(silhouette(310));

    // Front view: original shape = person's RIGHT (side 1); mirrored = person's LEFT (side 0)
    for (const s of FRONT_SHAPES) {
      parts.push(`<path class="muscle-path" data-muscle="${s.idx}" data-side="1" d="${s.d}" tabindex="0" role="button"/>`);
      parts.push(`<path class="muscle-path" data-muscle="${s.idx}" data-side="0" d="${mirrorPath(s.d, 110)}" tabindex="0" role="button"/>`);
    }
    // Back view: original shape = person's LEFT (side 0); mirrored = person's RIGHT (side 1)
    for (const s of BACK_SHAPES) {
      parts.push(`<path class="muscle-path" data-muscle="${s.idx}" data-side="0" d="${s.d}" tabindex="0" role="button"/>`);
      parts.push(`<path class="muscle-path" data-muscle="${s.idx}" data-side="1" d="${mirrorPath(s.d, 310)}" tabindex="0" role="button"/>`);
    }
    parts.push('</svg>');
    container.innerHTML = parts.join('');

    const svg = container.querySelector('svg');
    const trigger = target => {
      const p = target.closest('.muscle-path');
      if (!p) return;
      onSelect(Number(p.dataset.muscle), Number(p.dataset.side));
    };
    svg.addEventListener('click', e => trigger(e.target));
    svg.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const p = e.target.closest('.muscle-path');
        if (p) { e.preventDefault(); trigger(p); }
      }
    });
  }

  function heatColor(val) {
    const v = Math.max(0, Math.min(100, val));
    if (v < 12) return '#eae8de';
    if (v < 30) return '#e3d5b2';
    if (v < 48) return '#e5b776';
    if (v < 65) return '#d88248';
    if (v < 80) return '#c55233';
    return '#982d1f';
  }

  function compareColor(aVal, bVal) {
    const hiA = aVal >= 42;
    const hiB = bVal >= 42;
    const diff = aVal - bVal;
    if (hiA && hiB && Math.abs(diff) < 16) return '#764468'; // shared high load
    if (diff >= 12 && aVal >= 28) return aVal >= 58 ? '#b33f26' : '#d26b44'; // Sport A dominant
    if (diff <= -12 && bVal >= 28) return bVal >= 58 ? '#1f5a64' : '#4a8c95'; // Sport B dominant
    if (Math.max(aVal, bVal) >= 32) return '#a8839a'; // moderate shared
    return '#eae8de'; // cold / low in both
  }

  function updateColors(container, opts) {
    const { mode, matrixA, matrixB, selectedMuscle, muscleNames, sideNames } = opts;
    for (const path of container.querySelectorAll('.muscle-path')) {
      const idx = Number(path.dataset.muscle);
      const side = Number(path.dataset.side);
      let fill = '#eae8de';
      if (mode === 'single') {
        fill = heatColor(matrixA[idx][side]);
      } else if (mode === 'compare') {
        fill = compareColor(matrixA[idx][side], matrixB[idx][side]);
      } else if (mode === 'muscle') {
        fill = idx === selectedMuscle ? '#345747' : '#e6e4da';
      }
      path.style.fill = fill;
      path.classList.toggle('is-selected', idx === selectedMuscle);
      const mName = muscleNames[idx] || '';
      const sName = side === 0 ? sideNames.left : sideNames.right;
      path.setAttribute('aria-label', `${mName} (${sName})`);
    }
  }

  return { render, updateColors, heatColor, compareColor };
})();
