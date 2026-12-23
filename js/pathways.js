// Complete SNFG-compliant biosynthetic pathways for Streptococcus pneumoniae D39
// teichoic acids (LTA & WTA) and serotype 2 capsular polysaccharide (cps2),
// integrated with peptidoglycan (PG) synthesis, Und-P carrier recycling, and cell division.

import { formatProteinName } from './map.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Exact canonical DB.genes[locus].gene strings referenced by interactive SVG nodes
// and integration cards in this module (audited by tools/audit.py).
// Note: cps2P (non-functional glf pseudogene remnant) is excluded from catalytic arrows,
// and licD4 (S. oralis only, absent in D39) is excluded from D39 pathway nodes.
export const PATHWAY_GENES = [
  'pgcA', 'galU',
  'aatA', 'aatB_TA', 'spr1655', 'spr0091', 'spr1223', 'spr1224',
  'licD3', 'licD1', 'licD2', 'tarI', 'tarJ', 'licB', 'licA', 'licC',
  'tarP', 'tarQ', 'tacF', 'lafA', 'cpoA', 'tacL',
  'lytR', 'psr', 'cps2A',
  'dltX', 'dltA', 'dltB', 'dltC', 'dltD',
  'uppP', 'pgpB', 'uptA', 'popT',
  'mraY', 'murG', 'murJ', 'ftsW', 'pbp2x', 'rodA', 'pbp2b', 'pbp1a',
  'lytA', 'lytB', 'lytC', 'cbpD',
  'cps2K', 'cps2L', 'cps2M', 'cps2N', 'cps2O',
  'cps2E', 'cps2T', 'cps2F', 'cps2G', 'cps2I', 'cps2J', 'cps2H',
  'cps2B', 'cps2C', 'cps2D',
  'walK', 'ftsZ', 'mapZ', 'stkP',
];

const SNFG = {
  Glc:    { fill: '#0090BC', label: 'D-Glc',    shape: 'circle' },
  Gal:    { fill: '#FFD400', label: 'D-Gal',    shape: 'circle' },
  GlcNAc: { fill: '#0090BC', label: 'D-GlcNAc', shape: 'square' },
  GalNAc: { fill: '#FFD400', label: 'D-GalNAc', shape: 'square' },
  GlcA:   { fill: '#0090BC', label: 'D-GlcA',   shape: 'dividedDiamond' },
  Rha:    { fill: '#00A651', label: 'L-Rha',    shape: 'triangle' },
  MurNAc: { fill: '#A54399', label: 'MurNAc',   shape: 'pentagon' },
  AATGal: { fill: '#FFFFFF', label: 'AATGal',   shape: 'flatHex' },
};

const ROLE_PALETTE = {
  precursor:   { fill: '#edf3fa', stroke: '#2c6aa0', text: '#1d4970' },
  gt:          { fill: '#e2f3f6', stroke: '#1d6c7a', text: '#144c57' },
  polymerase:  { fill: '#dff1f5', stroke: '#175a66', text: '#0f3f48' },
  lta:         { fill: '#e4f4ec', stroke: '#247a56', text: '#175239' },
  lcp:         { fill: '#fcece3', stroke: '#b85d27', text: '#7d3a12' },
  dlt:         { fill: '#fbf3df', stroke: '#9e7216', text: '#6e4e0c' },
  cps:         { fill: '#f5e8f5', stroke: '#7b3c79', text: '#532352' },
  cps_reg:     { fill: '#efe4f7', stroke: '#6d3a96', text: '#4a2369' },
  recycle:     { fill: '#f1eaf9', stroke: '#6c4996', text: '#482e66' },
  pg:          { fill: '#fbeee8', stroke: '#a84e24', text: '#733112' },
  hydrolase:   { fill: '#fbe7eb', stroke: '#9e354a', text: '#6e1f2f' },
  divisome:    { fill: '#e4f0fa', stroke: '#225d94', text: '#174066' },
};

const PILL_STYLES = {
  'Rib-ol-5P':   { fill: '#e2f3f1', stroke: '#175a66', text: '#124650' },
  'PCho':        { fill: '#fdeee2', stroke: '#a84e24', text: '#7d3716' },
  'D-Ala':       { fill: '#fdf5d6', stroke: '#8f6814', text: '#66490a' },
  'Und-PP':      { fill: '#f9e7c8', stroke: '#8c5c0c', text: '#613e06' },
  'Und-P':       { fill: '#f9e7c8', stroke: '#8c5c0c', text: '#613e06' },
  'Glc-DAG':     { fill: '#eef4dd', stroke: '#557322', text: '#3a5014' },
  'Gal-Glc-DAG': { fill: '#eef4dd', stroke: '#557322', text: '#3a5014' },
  'metabolite':  { fill: '#f4f2ec', stroke: '#8e8676', text: '#3f4752' },
};

let LAST_VIEW = 'ta';

function el(tag, attrs = {}, parent = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(n);
  return n;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const em = (t) => esc(t || '').replace(/\*([^*]+)\*/g, '<em>$1</em>');

function textEl(x, y, txt, attrs = {}, parent = null) {
  const t = el('text', { x, y, ...attrs }, parent);
  t.textContent = txt;
  return t;
}

function richTextEl(x, y, parts, attrs = {}, parent = null) {
  const t = el('text', { x, y, ...attrs }, parent);
  for (const p of parts) {
    if (typeof p === 'string') {
      t.appendChild(document.createTextNode(p));
    } else if (p && p.em) {
      const ts = el('tspan', { 'font-style': 'italic' }, t);
      ts.textContent = p.em;
    }
  }
  return t;
}

function drawSnfg(parent, kind, cx, cy, r = 9) {
  const spec = SNFG[kind];
  if (!spec) return null;
  const g = el('g', { transform: `translate(${cx},${cy})` }, parent);
  const stroke = '#111111';
  const sw = 1.5;

  switch (spec.shape) {
    case 'circle': {
      el('circle', { cx: 0, cy: 0, r, fill: spec.fill, stroke, 'stroke-width': sw }, g);
      break;
    }
    case 'square': {
      el('rect', { x: -r, y: -r, width: r * 2, height: r * 2, fill: spec.fill, stroke, 'stroke-width': sw }, g);
      break;
    }
    case 'dividedDiamond': {
      const s = r * 1.18;
      // Upper triangle (#0090BC) and lower triangle (#FFFFFF) inside standard SNFG GlcA diamond
      el('polygon', { points: `0,${-s} ${s},0 ${-s},0`, fill: '#0090BC' }, g);
      el('polygon', { points: `${-s},0 ${s},0 0,${s}`, fill: '#FFFFFF' }, g);
      el('line', { x1: -s, y1: 0, x2: s, y2: 0, stroke, 'stroke-width': 1.2 }, g);
      el('polygon', { points: `0,${-s} ${s},0 0,${s} ${-s},0`, fill: 'none', stroke, 'stroke-width': sw }, g);
      break;
    }
    case 'triangle': {
      const s = r * 1.14;
      const top = -s * 0.92;
      const bot = s * 0.85;
      el('polygon', { points: `0,${top} ${s},${bot} ${-s},${bot}`, fill: spec.fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' }, g);
      break;
    }
    case 'pentagon': {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        pts.push(`${(Math.cos(a) * r * 1.12).toFixed(1)},${(Math.sin(a) * r * 1.12).toFixed(1)}`);
      }
      el('polygon', { points: pts.join(' '), fill: spec.fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' }, g);
      break;
    }
    case 'flatHex': {
      const w = r * 1.85;
      const h = r * 0.92;
      const inset = r * 0.48;
      const pts = `${-w},${0} ${-w + inset},${-h} ${w - inset},${-h} ${w},0 ${w - inset},${h} ${-w + inset},${h}`;
      el('polygon', { points: pts, fill: '#FFFFFF', stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' }, g);
      const lbl = textEl(0, 3, 'AATGal', {
        'text-anchor': 'middle',
        'font-size': Math.max(7.2, r * 0.78).toFixed(1),
        'font-weight': '700',
        'font-family': 'var(--sans, sans-serif)',
        fill: '#111111',
      }, g);
      lbl.setAttribute('class', 'pw-snfg-inner');
      break;
    }
  }
  return g;
}

function drawPill(parent, label, cx, cy, styleKey = label, w = null, h = 20) {
  const st = PILL_STYLES[styleKey] || PILL_STYLES.metabolite;
  const width = w || Math.max(46, label.length * 6.8 + 14);
  const g = el('g', { transform: `translate(${cx},${cy})` }, parent);
  el('rect', {
    x: -width / 2, y: -h / 2, width, height: h, rx: h / 2,
    fill: st.fill, stroke: st.stroke, 'stroke-width': 1.25,
  }, g);
  textEl(0, 3.4, label, {
    'text-anchor': 'middle',
    'font-size': '9.8',
    'font-weight': '700',
    'font-family': 'var(--sans, sans-serif)',
    fill: st.text,
  }, g);
  return g;
}

function drawArrow(parent, x1, y1, x2, y2, opts = {}) {
  const {
    dashed = false,
    color = '#606d7d',
    width = 1.5,
    marker = 'pw-arrow',
    curve = null,
    label = null,
    lx = null,
    ly = null,
  } = opts;

  const attrs = {
    fill: 'none',
    stroke: color,
    'stroke-width': width,
    'marker-end': marker ? `url(#${marker})` : null,
  };
  if (dashed) attrs['stroke-dasharray'] = '5,4';

  if (curve) {
    el('path', { d: curve, ...attrs }, parent);
  } else {
    el('line', { x1, y1, x2, y2, ...attrs }, parent);
  }

  if (label) {
    const tx = lx ?? (x1 + x2) / 2;
    const ty = ly ?? (y1 + y2) / 2 - 4;
    textEl(tx, ty, label, {
      'text-anchor': 'middle',
      class: 'pw-bond-tag',
    }, parent);
  }
}

function drawCompartmentShell(svg, { exoLabel }) {
  const defs = el('defs', {}, svg);

  const pgGrad = el('linearGradient', { id: 'pwPgGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#f5ebd6', 'stop-opacity': '0.26' }, pgGrad);
  el('stop', { offset: '100%', 'stop-color': '#ebd9b5', 'stop-opacity': '0.52' }, pgGrad);

  const cytoGrad = el('linearGradient', { id: 'pwCytoGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#eef3f8', 'stop-opacity': '0.78' }, cytoGrad);
  el('stop', { offset: '100%', 'stop-color': '#faf8f4', 'stop-opacity': '0.45' }, cytoGrad);

  const pat = el('pattern', { id: 'pwPgMesh', width: 28, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
  el('line', { x1: 0, y1: 7, x2: 28, y2: 7, stroke: '#d4bc8c', 'stroke-width': 1.1, opacity: 0.45 }, pat);
  el('line', { x1: 14, y1: 0, x2: 14, y2: 14, stroke: '#c7aa72', 'stroke-width': 0.85, 'stroke-dasharray': '2,2', opacity: 0.35 }, pat);

  const makeMarker = (id, color) => {
    const m = el('marker', {
      id, viewBox: '0 0 10 10', refX: 8.5, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
    }, defs);
    el('path', { d: 'M 0 1.2 L 9.5 5 L 0 8.8 z', fill: color }, m);
  };
  makeMarker('pw-arrow', '#5a6778');
  makeMarker('pw-arrow-teal', '#175a66');
  makeMarker('pw-arrow-cps', '#7b3c79');
  makeMarker('pw-arrow-pg', '#a84e24');
  makeMarker('pw-arrow-div', '#225d94');

  const bg = el('g', { class: 'pw-anatomy' }, svg);

  // Extracellular / PG Wall compartment
  el('rect', { x: 14, y: 12, width: 1292, height: 262, rx: 10, fill: 'url(#pwPgGrad)', stroke: '#e2d1ae', 'stroke-width': 1.2 }, bg);
  el('rect', { x: 14, y: 108, width: 1292, height: 78, fill: 'url(#pwPgMesh)', opacity: 0.8 }, bg);
  textEl(26, 24, exoLabel, { class: 'pw-layer-tag' }, bg);

  // 30 A Cytoplasmic Membrane Bilayer
  el('rect', { x: 14, y: 278, width: 1292, height: 58, fill: '#f7e6c4', opacity: 0.92 }, bg);
  el('line', { x1: 14, y1: 278, x2: 1306, y2: 278, stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
  el('line', { x1: 14, y1: 336, x2: 1306, y2: 336, stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
  textEl(24, 311, '30 Å', { class: 'pw-mem-tag' }, bg);
  textEl(24, 324, 'MEMBRANE', { class: 'pw-mem-tag-sub' }, bg);

  // Cytoplasm compartment
  el('rect', { x: 14, y: 340, width: 1292, height: 530, rx: 10, fill: 'url(#pwCytoGrad)', stroke: '#dbe2ea', 'stroke-width': 1.1 }, bg);
  textEl(26, 358, 'CYTOPLASM', { class: 'pw-layer-tag pw-cyto-tag' }, bg);

  return bg;
}

function drawPgStrand(parent, startX, y, nUnits = 14) {
  const g = el('g', { class: 'pw-pg-strand' }, parent);
  const step = 42;
  for (let i = 0; i < nUnits; i++) {
    const x = startX + i * step;
    const isMur = i % 2 === 0;
    if (i > 0) {
      el('line', { x1: x - step + 9, y1: y, x2: x - 9, y2: y, stroke: '#4a4033', 'stroke-width': 1.6 }, g);
    }
    if (isMur) {
      el('line', { x1: x, y1: y + 10, x2: x, y2: y + 20, stroke: '#8c6e4b', 'stroke-width': 1.4, 'stroke-dasharray': '2,2' }, g);
      el('circle', { cx: x, cy: y + 22, r: 2.3, fill: '#8c6e4b' }, g);
      drawSnfg(g, 'MurNAc', x, y, 9.5);
    } else {
      drawSnfg(g, 'GlcNAc', x, y, 8.2);
    }
  }
  textEl(startX + 21, y - 13, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, g);
  textEl(startX + ((nUnits - 1) * step) / 2 + 125, y + 36, 'NASCENT PG GLYCAN STRAND (MurNAc–GlcNAc) · C6-OH ACCEPTORS', {
    'text-anchor': 'middle',
    class: 'pw-subpanel-tag',
  }, g);
  return g;
}

function makeEnzymeBinder(svg, byGene, { onSelectGene, showTooltip, moveTooltip, hideTooltip }) {
  return function drawEnzyme(parent, geneKey, x, y, opts = {}) {
    const {
      role = 'gt',
      label = null,
      sub = null,
      membrane = false,
      w = null,
      h = null,
      rx = 11,
      reaction = '',
    } = opts;

    const g = byGene.get(geneKey.toLowerCase());
    const pal = ROLE_PALETTE[role] || ROLE_PALETTE.gt;
    const display = label || formatProteinName(g ? g.gene : geneKey);
    const width = w || Math.max(52, display.length * 6.8 + 16);
    const height = h || (membrane ? 50 : (sub ? 30 : 24));

    const node = el('g', {
      class: 'pw-enzyme',
      transform: `translate(${x},${y})`,
      tabindex: '0',
      role: 'button',
      'data-gene': g ? g.gene : geneKey,
      'aria-label': `${display}${g ? ` (${g.locus})` : ''} — click to open protein page`,
    }, parent);

    // Subtle TM helices if membrane-spanning
    if (membrane) {
      el('rect', {
        x: -width / 2, y: -height / 2, width, height, rx: 8,
        fill: pal.fill, stroke: pal.stroke, 'stroke-width': 1.7,
      }, node);
      // Membrane leaflet tick marks on left/right
      el('line', { x1: -width / 2 + 4, y1: -height / 2 + 5, x2: -width / 2 + 4, y2: height / 2 - 5, stroke: pal.stroke, 'stroke-width': 1.2, opacity: 0.45 }, node);
      el('line', { x1: width / 2 - 4, y1: -height / 2 + 5, x2: width / 2 - 4, y2: height / 2 - 5, stroke: pal.stroke, 'stroke-width': 1.2, opacity: 0.45 }, node);
    } else {
      el('rect', {
        x: -width / 2, y: -height / 2, width, height, rx,
        fill: pal.fill, stroke: pal.stroke, 'stroke-width': 1.5,
      }, node);
    }

    textEl(0, sub ? -1.5 : 3.5, display, {
      'text-anchor': 'middle',
      class: 'pw-enz-name',
      fill: pal.text,
    }, node);

    if (sub) {
      textEl(0, 9.5, sub, {
        'text-anchor': 'middle',
        class: 'pw-enz-sub',
        fill: pal.text,
      }, node);
    }

    const openGene = () => {
      if (onSelectGene) onSelectGene(g ? g.gene : geneKey);
    };

    const tipInfo = () => {
      const topo = g?.topology;
      const topoStr = topo
        ? `${topo.call}${topo.n_tm ? ` · ${topo.n_tm} TM` : ''}`
        : 'unknown topology';
      return {
        title: display,
        locus: g ? g.locus : '',
        sub: `${g ? `${g.aa} aa · ` : ''}${topoStr}`,
        body: reaction || (g?.tldr || g?.protein_name || '').replace(/\*/g, ''),
        hint: 'Click to open full protein entry, 3D structure & interactions',
      };
    };

    node.addEventListener('mouseenter', (ev) => showTooltip(ev, tipInfo()));
    node.addEventListener('mousemove', moveTooltip);
    node.addEventListener('mouseleave', hideTooltip);
    node.addEventListener('focus', (ev) => showTooltip(ev, tipInfo()));
    node.addEventListener('blur', hideTooltip);
    node.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openGene();
    });
    node.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openGene();
      }
    });

    return node;
  };
}

// ============================================================================
// SUB-VIEW 1: TEICHOIC ACIDS (LTA & WTA) — 5-BAND CLEAN GRID (1320 × 880)
// ============================================================================
function drawTeichoicView(svg, byGene, helpers) {
  const bg = drawCompartmentShell(svg, {
    exoLabel: 'EXTRACELLULAR / PEPTIDOGLYCAN CELL WALL',
  });
  const drawEnzyme = makeEnzymeBinder(svg, byGene, helpers);

  const layerArrows = el('g', { class: 'pw-arrows' }, svg);
  const layerGlycans = el('g', { class: 'pw-glycans' }, svg);
  const layerEnz = el('g', { class: 'pw-enzymes' }, svg);

  // ---- Band 1: Extracellular Mature LTA, Mature WTA, PG Strand & Surface Cards ----
  drawPgStrand(bg, 456, 134, 15);

  // Top-right Card A: Choline-Binding Hydrolases (PCho-anchored)
  el('rect', {
    x: 948, y: 18, width: 344, height: 82, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#9e354a', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(1120, 34, 'CHOLINE-BINDING HYDROLASES (PCho ANCHORED)', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#6e1f2f',
  }, bg);
  drawArrow(layerArrows, 876, 49, 948, 52, { dashed: true, color: '#9e354a', marker: 'pw-arrow-pg' });
  drawEnzyme(layerEnz, 'lytB', 996, 62, { role: 'hydrolase', w: 62, reaction: 'Polar glucosaminidase anchored via PCho repeats for daughter-cell separation.' });
  drawEnzyme(layerEnz, 'lytA', 1076, 62, { role: 'hydrolase', w: 62, reaction: 'Major autolysin (N-acetylmuramoyl-L-alanine amidase) anchored to TA PCho.' });
  drawEnzyme(layerEnz, 'lytC', 1156, 62, { role: 'hydrolase', w: 62, reaction: 'Choline-binding lysozyme / muramidase remodeling the PG cell wall.' });
  drawEnzyme(layerEnz, 'cbpD', 1236, 62, { role: 'hydrolase', w: 64, reaction: 'Competence-induced fratricide murein hydrolase anchored to PCho.' });
  textEl(1120, 90, 'LytB enriches at poles; PCho depletion impairs cell separation & autolysis', {
    'text-anchor': 'middle', class: 'pw-micro-note',
  }, bg);

  // Top-right Card B: PG Strand Synthesis
  el('rect', {
    x: 1030, y: 174, width: 262, height: 90, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#a84e24', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(1161, 191, 'PG STRAND SYNTHESIS (MurNAc DONOR)', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#733112',
  }, bg);
  drawEnzyme(layerEnz, 'ftsW', 1074, 216, { role: 'pg', w: 54, reaction: 'Septal SEDS glycosyltransferase polymerizing nascent PG glycan strands.' });
  drawEnzyme(layerEnz, 'pbp2x', 1138, 216, { role: 'pg', w: 58, reaction: 'Septal class B transpeptidase partnering with FtsW.' });
  drawEnzyme(layerEnz, 'pbp1a', 1222, 216, { role: 'pg', w: 62, reaction: 'Class A bifunctional GT/TPase contributing to nascent PG wall assembly.' });
  drawEnzyme(layerEnz, 'rodA', 1106, 248, { role: 'pg', w: 54, reaction: 'Peripheral SEDS glycosyltransferase partnering with PBP2b.' });
  drawEnzyme(layerEnz, 'pbp2b', 1172, 248, { role: 'pg', w: 58, reaction: 'Peripheral class B transpeptidase supplying MurNAc C6-OH acceptors.' });
  drawArrow(layerArrows, 1086, 174, 1044, 146, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // Mature LTA (Left, anchored on Glc-DAG)
  textEl(288, 42, 'MATURE LIPOTEICHOIC ACID (LTA)', { 'text-anchor': 'middle', class: 'pw-zone-h', fill: '#175239' }, bg);
  drawPill(layerGlycans, 'Glc-DAG', 288, 258, 'Glc-DAG', 64, 20);
  drawPill(layerGlycans, 'Gal-Glc-DAG', 112, 258, 'Gal-Glc-DAG', 82, 20);
  textEl(112, 240, 'Glycolipid (CpoA)', { 'text-anchor': 'middle', class: 'pw-micro-note' }, bg);

  const ltaX = 288;
  el('line', { x1: ltaX, y1: 248, x2: ltaX, y2: 64, stroke: '#175a66', 'stroke-width': 1.8 }, layerGlycans);
  drawSnfg(layerGlycans, 'AATGal', ltaX, 222, 8);
  drawSnfg(layerGlycans, 'Glc', ltaX, 188, 8);
  drawPill(layerGlycans, 'Rib-ol-5P', ltaX, 154, 'Rib-ol-5P', 64, 18);
  drawSnfg(layerGlycans, 'GalNAc', ltaX, 120, 8);
  drawSnfg(layerGlycans, 'GalNAc', ltaX, 88, 8);
  textEl(ltaX, 58, '[Repeat]n', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  el('line', { x1: ltaX + 8, y1: 120, x2: ltaX + 34, y2: 120, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', ltaX + 56, 120, 'PCho', 44, 18);
  el('line', { x1: ltaX + 8, y1: 88, x2: ltaX + 34, y2: 88, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', ltaX + 56, 88, 'PCho', 44, 18);
  el('line', { x1: ltaX - 32, y1: 154, x2: ltaX - 52, y2: 154, stroke: '#8f6814', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'D-Ala', ltaX - 74, 154, 'D-Ala', 44, 18);

  // Mature WTA (Center, linked to PG MurNAc C6-OH at x = 624)
  textEl(706, 32, 'MATURE WALL TEICHOIC ACID (WTA · MurNAc C6-OH)', { 'text-anchor': 'middle', class: 'pw-zone-h', fill: '#7d3a12' }, bg);
  const wtaY = 82;
  el('path', { d: 'M 624,124 L 624,82 L 882,82', fill: 'none', stroke: '#175a66', 'stroke-width': 1.8 }, layerGlycans);
  textEl(604, 108, 'C6-OH', { 'text-anchor': 'end', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);
  drawSnfg(layerGlycans, 'AATGal', 640, wtaY, 8);
  drawSnfg(layerGlycans, 'Glc', 686, wtaY, 8);
  drawPill(layerGlycans, 'Rib-ol-5P', 744, wtaY, 'Rib-ol-5P', 64, 18);
  drawSnfg(layerGlycans, 'GalNAc', 804, wtaY, 8);
  drawSnfg(layerGlycans, 'GalNAc', 852, wtaY, 8);
  textEl(898, wtaY + 3, ']n', { class: 'pw-bond-tag' }, bg);
  el('line', { x1: 744, y1: 73, x2: 744, y2: 58, stroke: '#8f6814', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'D-Ala', 744, 49, 'D-Ala', 44, 17);
  el('line', { x1: 804, y1: 74, x2: 804, y2: 58, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 804, 49, 'PCho', 44, 17);
  el('line', { x1: 852, y1: 74, x2: 852, y2: 58, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 852, 49, 'PCho', 44, 17);

  // Extracytoplasmic Transfer Lane (y = 204..266)
  drawPill(layerGlycans, 'Und-PP–[TA]n', 610, 246, 'Und-PP', 90, 20);
  drawArrow(layerArrows, 686, 282, 656, 255, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 565, 246, 336, 282, {
    color: '#247a56', marker: 'pw-arrow-teal',
    curve: 'M 565,246 Q 445,222 332,282',
  });
  textEl(454, 222, 'LTA branch (Glc-DAG)', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#175239' }, bg);
  drawArrow(layerArrows, 304, 282, 294, 268, { color: '#247a56', marker: 'pw-arrow-teal' });

  drawArrow(layerArrows, 656, 246, 756, 232, { color: '#b85d27', marker: 'pw-arrow-pg' });
  textEl(776, 212, 'WTA branch (LCP)', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);

  // DltD extracytoplasmic domain
  drawEnzyme(layerEnz, 'dltD', 214, 222, { role: 'dlt', w: 54, reaction: 'Bitopic extracytoplasmic transferase partnering with DltB/DltX to esterify D-Ala onto Rib-ol-5P.' });
  drawArrow(layerArrows, 214, 282, 214, 236, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 214, 209, 214, 166, { color: '#8f6814', marker: 'pw-arrow' });

  // ---- Band 2: Membrane-Spanning Proteins (y = 307, 30 Å MEMBRANE clear at x < 92) ----
  drawEnzyme(layerEnz, 'licB',    120, 307, { role: 'precursor', membrane: true, w: 50, reaction: '10-TM choline permease importing exogenous choline.' });
  drawEnzyme(layerEnz, 'dltB',    178, 307, { role: 'dlt',       membrane: true, w: 50, reaction: '10-TM MBOAT transferring D-Ala from cytoplasmic DltC across the membrane.' });
  drawEnzyme(layerEnz, 'dltX',    232, 307, { role: 'dlt',       membrane: true, w: 46, reaction: '43-aa 1-TM microprotein essential for DltABCD-mediated D-alanylation.' });
  drawEnzyme(layerEnz, 'tacL',    304, 307, { role: 'lta',       membrane: true, w: 52, reaction: '9-TM LTA ligase transferring flipped TA polymers from Und-PP onto Glc-DAG.' });
  drawEnzyme(layerEnz, 'aatA',    372, 307, { role: 'precursor', membrane: true, w: 52, reaction: '4-TM UDP-GlcNAc 4,6-dehydratase initiating UDP-AATGal biosynthesis.' });
  drawEnzyme(layerEnz, 'spr1655', 442, 307, { role: 'gt',        membrane: true, w: 62, reaction: '1-TM PHPT initiating transferase loading AATGal-1-P onto Und-P.' });
  drawEnzyme(layerEnz, 'spr0091', 512, 307, { role: 'gt',        membrane: true, w: 62, reaction: '1-TM GT2 glucosyltransferase transferring D-Glc onto AATGal-PP-Und.' });
  drawEnzyme(layerEnz, 'tarP',    578, 307, { role: 'polymerase',membrane: true, w: 50, reaction: '12-TM Wzy-like TA repeating-unit polymerase partnering with TarQ.' });
  drawEnzyme(layerEnz, 'tarQ',    632, 307, { role: 'polymerase',membrane: true, w: 50, reaction: '2-TM essential TA polymerase partner acting with TarP.' });
  drawEnzyme(layerEnz, 'tacF',    694, 307, { role: 'polymerase',membrane: true, w: 54, reaction: '14-TM flippase exporting phosphocholine-decorated TA polymers.' });

  drawEnzyme(layerEnz, 'lytR',  768, 307, { role: 'lcp', membrane: true, w: 50, reaction: 'Primary bitopic LCP ligase transferring TA polymer onto PG MurNAc C6-OH.' });
  drawEnzyme(layerEnz, 'psr',   824, 307, { role: 'lcp', membrane: true, w: 46, reaction: 'Redundant bitopic LCP ligase transferring WTA/CPS onto PG MurNAc.' });
  drawEnzyme(layerEnz, 'cps2A', 884, 307, { role: 'lcp', membrane: true, w: 56, reaction: '3-TM LCP ligase (primary for CPS, redundant for WTA); synthetically lethal with walK.' });
  drawArrow(layerArrows, 768, 280, 628, 146, { color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 768,280 Q 674,218 628,146' });
  drawArrow(layerArrows, 824, 280, 636, 146, { dashed: true, color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 824,280 Q 704,226 636,146' });

  drawEnzyme(layerEnz, 'uppP', 960,  307, { role: 'recycle', membrane: true, w: 52, reaction: 'Und-PP phosphatase dephosphorylating Und-PP to Und-P.' });
  drawEnzyme(layerEnz, 'pgpB', 1018, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'PAP2-family Und-PP phosphatase redundant with UppP.' });
  drawEnzyme(layerEnz, 'uptA', 1076, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DedA-family Und-P flippase returning Und-P to the cytoplasmic leaflet.' });
  drawEnzyme(layerEnz, 'popT', 1134, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DUF368 Und-P flippase redundant with UptA.' });

  drawEnzyme(layerEnz, 'mraY', 1206, 307, { role: 'pg', membrane: true, w: 54, reaction: '10-TM Lipid I synthase competing for the shared Und-P carrier pool.' });
  drawEnzyme(layerEnz, 'murJ', 1268, 307, { role: 'pg', membrane: true, w: 54, reaction: '14-TM Lipid II flippase competing with TacF/Cps2J via Und-P flux.' });

  // ---- Band 3: Clean Routing Corridor (y = 340..400) ----
  drawArrow(layerArrows, 884, 282, 960, 282, { dashed: true, color: '#6c4996', marker: 'pw-arrow', curve: 'M 884,282 Q 922,248 960,282' });
  textEl(922, 256, 'Und-PP', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#482e66' }, bg);
  drawArrow(layerArrows, 1096, 336, 1096, 362, { color: '#6c4996', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'Und-P', 1096, 374, 'Und-P', 56, 20);
  drawArrow(layerArrows, 1068, 374, 442, 336, {
    dashed: true, color: '#6c4996', marker: 'pw-arrow',
    curve: 'M 1068,374 L 442,374 L 442,336',
  });
  drawArrow(layerArrows, 1124, 374, 1188, 336, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- Band 4: Organized Cytoplasmic Grid (y = 408..754, 18px gutters) ----
  // Card 1 (Left-Top): Choline -> CDP-Choline
  el('rect', { x: 26, y: 408, width: 146, height: 184, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#2c6aa0', 'stroke-width': 1.2 }, bg);
  textEl(99, 424, 'CHOLINE → CDP-Cho', { 'text-anchor': 'middle', class: 'pw-box-title', fill: '#1d4970' }, bg);
  textEl(99, 446, 'Choline', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawArrow(layerArrows, 120, 336, 72, 444, { color: '#2c6aa0', marker: 'pw-arrow', curve: 'M 120,336 L 120,392 L 34,392 L 34,444 L 72,444' });
  drawEnzyme(layerEnz, 'licA', 99, 478, { role: 'precursor', w: 58, reaction: 'Choline kinase phosphorylating imported choline to PCho.' });
  drawArrow(layerArrows, 99, 452, 99, 465, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'licC', 99, 524, { role: 'precursor', w: 58, reaction: 'CTP:phosphocholine cytidylyltransferase synthesizing CDP-choline.' });
  drawArrow(layerArrows, 99, 490, 99, 511, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'CDP-Cho', 99, 570, 'PCho', 68, 20);
  drawArrow(layerArrows, 99, 536, 99, 559, { color: '#a84e24', marker: 'pw-arrow-pg' });

  // Card 2 (Left-Mid): D-Ala & LTA Anchor (title placed cleanly at bottom so top exits never cross it)
  el('rect', { x: 188, y: 408, width: 196, height: 184, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#247a56', 'stroke-width': 1.2 }, bg);
  textEl(286, 583, 'D-ALA & LTA ANCHOR', { 'text-anchor': 'middle', class: 'pw-box-title', fill: '#175239' }, bg);
  drawEnzyme(layerEnz, 'dltC', 228, 446, { role: 'dlt', w: 56, reaction: 'Cytoplasmic carrier protein shuttling D-Ala to DltB.' });
  drawEnzyme(layerEnz, 'dltA', 228, 498, { role: 'dlt', w: 56, reaction: 'D-alanine--D-alanyl carrier protein ligase adenylating D-Ala onto DltC.' });
  drawPill(layerGlycans, 'D-Ala', 228, 550, 'D-Ala', 50, 20);
  drawArrow(layerArrows, 228, 539, 228, 511, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 228, 485, 228, 459, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 228, 433, 178, 336, { color: '#8f6814', marker: 'pw-arrow', curve: 'M 228,433 L 228,392 L 178,392 L 178,336' });

  drawEnzyme(layerEnz, 'lafA', 328, 460, { role: 'lta', w: 58, reaction: '1,2-DAG 3-glucosyltransferase synthesizing the Glc-DAG anchor for LTA.' });
  drawEnzyme(layerEnz, 'cpoA', 328, 526, { role: 'lta', w: 58, reaction: 'Galactosylglucosyldiacylglycerol synthase converting Glc-DAG to Gal-Glc-DAG.' });
  drawArrow(layerArrows, 328, 473, 328, 513, { color: '#247a56', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 328, 447, 304, 336, { color: '#247a56', marker: 'pw-arrow-teal', curve: 'M 328,447 L 328,392 L 304,392 L 304,336' });

  // Card 3 (Left-Bottom): UDP-Glc & UDP-AATGal Precursors
  el('rect', { x: 26, y: 610, width: 358, height: 142, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#2c6aa0', 'stroke-width': 1.2 }, bg);
  textEl(40, 627, 'UDP-Glc & UDP-AATGal PRECURSORS', { class: 'pw-box-title', fill: '#1d4970' }, bg);
  textEl(62, 666, 'Glc-6-P', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawEnzyme(layerEnz, 'pgcA', 132, 662, { role: 'precursor', w: 56, reaction: 'Phosphoglucomutase interconverting Glc-6-P and Glc-1-P.' });
  drawEnzyme(layerEnz, 'galU', 216, 662, { role: 'precursor', w: 56, reaction: 'UTP:glucose-1-phosphate uridylyltransferase synthesizing UDP-Glc.' });
  drawPill(layerGlycans, 'UDP-Glc', 316, 662, 'metabolite', 72, 20);
  drawArrow(layerArrows, 84, 662, 102, 662, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 161, 662, 186, 662, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 245, 662, 279, 662, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 328, 650, 328, 594, { dashed: true, color: '#247a56', marker: 'pw-arrow-teal' });

  textEl(74, 720, 'UDP-GlcNAc', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  textEl(152, 720, '→ AatA (mem.) →', { 'text-anchor': 'middle', class: 'pw-micro-note' }, bg);
  drawEnzyme(layerEnz, 'aatB_TA', 234, 716, { role: 'precursor', w: 58, reaction: 'PLP-dependent aminotransferase completing UDP-AATGal synthesis.' });
  drawPill(layerGlycans, 'UDP-AATGal', 328, 716, 'metabolite', 80, 20);
  drawArrow(layerArrows, 264, 716, 287, 716, { color: '#2c6aa0', marker: 'pw-arrow' });

  // Card 4 (Center-Top): Cytoplasmic Repeat-Unit Assembly on Und-P (title clear of left drops & right exit!)
  el('rect', { x: 404, y: 408, width: 504, height: 222, rx: 10, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#1d6c7a', 'stroke-width': 1.4 }, bg);
  textEl(866, 426, 'CYTOPLASMIC REPEAT-UNIT ASSEMBLY ON Und-P', { 'text-anchor': 'end', class: 'pw-box-title', fill: '#144c57' }, bg);
  textEl(866, 440, 'AATGal–Glc–Rib-ol-5P–GalNAc(PCho)–GalNAc(PCho)', { 'text-anchor': 'end', class: 'pw-micro-note', fill: '#144c57' }, bg);

  const ruY = 516;
  drawPill(layerGlycans, 'Und-PP', 444, ruY, 'Und-PP', 56, 20);
  el('line', { x1: 472, y1: ruY, x2: 494, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'AATGal', 510, ruY, 9);
  el('line', { x1: 527, y1: ruY, x2: 554, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'Glc', 563, ruY, 9);
  el('line', { x1: 572, y1: ruY, x2: 604, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawPill(layerGlycans, 'Rib-ol-5P', 638, ruY, 'Rib-ol-5P', 66, 20);
  el('line', { x1: 672, y1: ruY, x2: 716, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'GalNAc', 725, ruY, 9);
  el('line', { x1: 734, y1: ruY, x2: 794, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'GalNAc', 803, ruY, 9);

  // PCho branches below the two GalNAc squares
  el('line', { x1: 725, y1: ruY + 9, x2: 725, y2: ruY + 28, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 725, ruY + 37, 'PCho', 46, 18);
  el('line', { x1: 803, y1: ruY + 9, x2: 803, y2: ruY + 28, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 803, ruY + 37, 'PCho', 46, 18);

  // Clean vertical drops from Spr1655 & Spr0091 into open top-left of Card 4 (zero title crossing!)
  drawArrow(layerArrows, 442, 336, 504, 502, { color: '#175a66', marker: 'pw-arrow-teal', curve: 'M 442,336 L 442,464 L 504,464 L 504,502' });
  drawArrow(layerArrows, 512, 336, 563, 502, { color: '#175a66', marker: 'pw-arrow-teal', curve: 'M 512,336 L 512,452 L 563,452 L 563,502' });
  drawEnzyme(layerEnz, 'licD3',   638, 472, { role: 'gt', w: 56, reaction: 'Ribitol-5-phosphate transferase incorporating Rib-ol-5P from CDP-ribitol.' });
  drawEnzyme(layerEnz, 'spr1223', 725, 472, { role: 'gt', w: 66, reaction: 'lic3-cluster GT2 glycosyltransferase in TA GalNAc assembly.' });
  drawEnzyme(layerEnz, 'spr1224', 806, 472, { role: 'gt', w: 66, reaction: 'lic3-cluster GT4 glycosyltransferase in TA GalNAc assembly.' });
  drawEnzyme(layerEnz, 'licD1',   725, 602, { role: 'gt', w: 56, reaction: 'Phosphocholine transferase attaching PCho onto the first GalNAc.' });
  drawEnzyme(layerEnz, 'licD2',   803, 602, { role: 'gt', w: 56, reaction: 'Phosphocholine transferase attaching PCho onto the second GalNAc.' });
  drawArrow(layerArrows, 638, 485, 638, 504, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 725, 485, 725, 504, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 803, 485, 803, 504, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 725, 589, 725, 564, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 803, 589, 803, 564, { color: '#a84e24', marker: 'pw-arrow-pg' });

  // Completed repeat unit -> TarP / TarQ polymerase (cleanly out right-top gutter at x=886, clear of x<=866 title!)
  drawArrow(layerArrows, 816, 516, 598, 336, {
    color: '#175a66', marker: 'pw-arrow-teal',
    curve: 'M 816,516 L 886,516 L 886,390 L 598,390 L 598,336',
  });

  // CDP-Cho feed cleanly along y = 638 gutter up to LicD1/LicD2
  drawArrow(layerArrows, 99, 580, 725, 616, {
    dashed: true, color: '#a84e24', marker: 'pw-arrow-pg',
    curve: 'M 99,580 L 99,600 L 392,600 L 392,638 L 725,638 L 725,616',
  });

  // Card 5 (Center-Bottom): CDP-Ribitol Synthesis
  el('rect', { x: 404, y: 650, width: 504, height: 102, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#2c6aa0', 'stroke-width': 1.2 }, bg);
  textEl(418, 668, 'CDP-RIBITOL SYNTHESIS (TarJ / TarI)', { class: 'pw-box-title', fill: '#1d4970' }, bg);
  textEl(458, 712, 'Ribulose-5-P', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawEnzyme(layerEnz, 'tarJ', 554, 708, { role: 'precursor', w: 58, reaction: 'NADPH-dependent reductase converting D-ribulose-5-P to D-ribitol-5-P.' });
  drawEnzyme(layerEnz, 'tarI', 648, 708, { role: 'precursor', w: 58, reaction: 'Cytidylyltransferase activating ribitol-5-P with CTP into CDP-ribitol.' });
  drawPill(layerGlycans, 'CDP-Ribitol', 762, 708, 'Rib-ol-5P', 84, 20);
  drawArrow(layerArrows, 498, 708, 523, 708, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 584, 708, 617, 708, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 678, 708, 718, 708, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 762, 697, 668, 472, {
    dashed: true, color: '#175a66', marker: 'pw-arrow-teal',
    curve: 'M 762,697 L 762,640 L 680,640 L 680,472 L 668,472',
  });

  // Card 6 (Right-Top): PG Lipid II Competition
  el('rect', { x: 928, y: 408, width: 364, height: 152, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#a84e24', 'stroke-width': 1.2 }, bg);
  textEl(942, 426, 'PG LIPID II COMPETITION (SHARED Und-P)', { class: 'pw-box-title', fill: '#733112' }, bg);
  drawEnzyme(layerEnz, 'murG', 1206, 474, { role: 'pg', w: 62, reaction: 'Inner-leaflet glycosyltransferase converting Und-PP-MurNAc-pentapeptide (Lipid I) to Lipid II.' });
  drawArrow(layerArrows, 1206, 336, 1206, 460, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 1238, 474, 1268, 336, { color: '#a84e24', marker: 'pw-arrow-pg', curve: 'M 1238,474 L 1268,474 L 1268,336' });
  drawPill(layerGlycans, 'Lipid II', 1206, 528, 'Und-PP', 64, 20);
  textEl(942, 456, 'Spr1655 / TarPQ / TacF (TA) and', { class: 'pw-int-v' }, bg);
  textEl(942, 474, 'Cps2E / Cps2JH (CPS) draw from the', { class: 'pw-int-v' }, bg);
  textEl(942, 492, 'same inner-leaflet Und-P pool as', { class: 'pw-int-v' }, bg);
  textEl(942, 510, 'MraY / MurG / MurJ (PG Lipid II).', { class: 'pw-int-v' }, bg);
  textEl(942, 536, 'Recycled by UppP/PgpB & UptA/PopT.', { class: 'pw-micro-note' }, bg);

  // Card 7 (Right-Bottom): LCP Ligases & WalRK Homeostasis
  el('rect', { x: 928, y: 578, width: 364, height: 174, rx: 9, fill: '#ffffff', 'fill-opacity': '0.92', stroke: '#225d94', 'stroke-width': 1.2 }, bg);
  textEl(942, 596, 'LCP LIGASES & WalRK HOMEOSTASIS', { class: 'pw-box-title', fill: '#174066' }, bg);
  textEl(942, 622, 'LytR (primary WTA), Psr, and Cps2A', { class: 'pw-int-v' }, bg);
  textEl(942, 640, 'attach chains onto MurNAc C6-OH.', { class: 'pw-int-v' }, bg);
  drawEnzyme(layerEnz, 'walK', 980, 682, { role: 'divisome', w: 62, h: 24, reaction: 'WalRK two-component sensor kinase; Δcps2A ΔwalK is synthetically lethal in D39.' });
  richTextEl(1020, 678, ['Synthetically lethal with ', { em: 'cps2A' }, ';'], { class: 'pw-int-v' }, bg);
  textEl(1020, 694, 'coordinates FtsW–PBP2x & RodA–PBP2b', { class: 'pw-int-v' }, bg);
  textEl(1020, 710, 'peptidoglycan synthesis.', { class: 'pw-int-v' }, bg);
  drawArrow(layerArrows, 948, 682, 884, 336, {
    dashed: true, color: '#225d94', marker: 'pw-arrow-div',
    curve: 'M 948,682 L 918,682 L 918,382 L 884,382 L 884,336',
  });

  // ---- Band 5: Bottom Summary Strip (y = 772..858, ZERO crossing arrows) ----
  el('rect', {
    x: 26, y: 772, width: 1266, height: 84, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.92',
    stroke: '#8a929c', 'stroke-width': 1.2, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(42, 792, 'KEY PATHWAY INTEGRATION POINTS', { class: 'pw-box-title', fill: '#1c2229' }, bg);
  textEl(42, 814, '• Shared repeat unit: LTA (anchored to Glc-DAG by TacL) and WTA (ligated to PG MurNAc C6-OH by LytR/Psr/Cps2A) share the identical PCho-decorated pseudo-pentasaccharide repeat.', { class: 'pw-int-v' }, bg);
  textEl(42, 836, '• Division & surface coupling: PCho residues recruit choline-binding hydrolases (LytB, LytA, LytC, CbpD); DltXABCD D-alanylation modulates surface charge and antibiotic susceptibility.', { class: 'pw-int-v' }, bg);
}

// ============================================================================
// SUB-VIEW 2: SEROTYPE 2 CAPSULE (CPS) — 5-BAND CLEAN GRID (1320 × 880)
// ============================================================================
function drawCapsuleView(svg, byGene, helpers) {
  const bg = drawCompartmentShell(svg, {
    exoLabel: 'EXTRACELLULAR / SEROTYPE 2 CAPSULE & PEPTIDOGLYCAN WALL',
  });
  const drawEnzyme = makeEnzymeBinder(svg, byGene, helpers);

  const layerArrows = el('g', { class: 'pw-arrows' }, svg);
  const layerGlycans = el('g', { class: 'pw-glycans' }, svg);
  const layerEnz = el('g', { class: 'pw-enzymes' }, svg);

  // ---- Band 1: Extracellular Mature Serotype 2 Capsule & PG Strand ----
  el('path', { d: 'M 420,98 Q 680,14 960,98 Z', fill: '#f2e1f4', opacity: 0.72 }, bg);
  textEl(26, 44, 'SEROTYPE 2 CAPSULAR POLYSACCHARIDE', { class: 'pw-zone-h', fill: '#532352' }, bg);
  textEl(26, 59, '[→4)-β-D-Glcp-(1→3)-[α-D-GlcpA-(1→6)-α-D-Glcp-(1→2)]-α-L-Rhap-(1→3)-α-L-Rhap-(1→3)-β-L-Rhap-(1→]n', {
    class: 'pw-micro-note', fill: '#532352',
  }, bg);

  drawPgStrand(bg, 456, 134, 15);

  // Mature Serotype 2 Hexasaccharide attached to PG MurNAc C6-OH at x = 624
  const matY = 82;
  el('path', { d: 'M 624,124 L 624,82 L 854,82', fill: 'none', stroke: '#532352', 'stroke-width': 1.8 }, layerGlycans);
  textEl(602, 108, 'C6-OH', { 'text-anchor': 'end', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);
  drawSnfg(layerGlycans, 'Glc', 640, matY, 8.5);
  textEl(666, matY - 6, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 694, matY, 9);
  textEl(722, matY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 750, matY, 9);
  textEl(778, matY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 806, matY, 9);
  textEl(864, matY + 3, ']n', { class: 'pw-bond-tag' }, bg);

  el('line', { x1: 806, y1: 72, x2: 806, y2: 46, stroke: '#532352', 'stroke-width': 1.6 }, layerGlycans);
  textEl(824, 62, 'α1→2', { 'text-anchor': 'start', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Glc', 806, 46, 8.5);
  el('line', { x1: 815, y1: 46, x2: 856, y2: 46, stroke: '#532352', 'stroke-width': 1.6 }, layerGlycans);
  textEl(836, 39, 'α1→6', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'GlcA', 868, 46, 8.5);

  // Top-right PG Strand Synthesis Box
  el('rect', {
    x: 1030, y: 174, width: 262, height: 90, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#a84e24', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(1161, 191, 'PG STRAND SYNTHESIS (MurNAc DONOR)', { 'text-anchor': 'middle', class: 'pw-box-title', fill: '#733112' }, bg);
  drawEnzyme(layerEnz, 'ftsW', 1074, 216, { role: 'pg', w: 54, reaction: 'Septal SEDS glycosyltransferase supplying nascent PG strands.' });
  drawEnzyme(layerEnz, 'pbp2x', 1138, 216, { role: 'pg', w: 58, reaction: 'Septal class B transpeptidase partnering with FtsW.' });
  drawEnzyme(layerEnz, 'pbp1a', 1222, 216, { role: 'pg', w: 62, reaction: 'Class A bifunctional GT/TPase assembling nascent PG.' });
  drawEnzyme(layerEnz, 'rodA', 1106, 248, { role: 'pg', w: 54, reaction: 'Peripheral SEDS glycosyltransferase partnering with PBP2b.' });
  drawEnzyme(layerEnz, 'pbp2b', 1172, 248, { role: 'pg', w: 58, reaction: 'Peripheral class B transpeptidase providing MurNAc acceptors.' });
  drawArrow(layerArrows, 1086, 174, 1044, 146, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // Extracytoplasmic Export, Polymerization & LCP Ligation
  drawPill(layerGlycans, 'Und-PP–[CPS]', 490, 242, 'Und-PP', 90, 20);
  drawArrow(layerArrows, 502, 282, 496, 254, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 536, 242, 578, 282, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawPill(layerGlycans, 'Und-PP–[CPS]n', 604, 212, 'Und-PP', 96, 20);
  drawArrow(layerArrows, 586, 282, 598, 224, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 650, 222, 672, 282, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 882, 282, 610, 282, {
    dashed: true, color: '#6d3a96', marker: 'pw-arrow-cps',
    curve: 'M 882,282 Q 746,246 610,282',
  });
  textEl(800, 232, 'chain-length regulation', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#4a2369' }, bg);

  // ---- Band 2: Membrane-Spanning Proteins (y = 307) ----
  drawEnzyme(layerEnz, 'cps2E', 226, 307, { role: 'cps', membrane: true, w: 60, reaction: 'Initiating transferase (WchA) loading Glc-1-P onto Und-P (step 1).' });
  drawEnzyme(layerEnz, 'cps2J', 502, 307, { role: 'cps', membrane: true, w: 58, reaction: '14-TM Wzx flippase exporting Und-PP-linked hexasaccharide repeat units.' });
  drawEnzyme(layerEnz, 'cps2H', 586, 307, { role: 'cps', membrane: true, w: 58, reaction: '11-TM Wzy polymerase elongating flipped serotype 2 capsule repeats.' });
  drawEnzyme(layerEnz, 'cps2A', 682, 307, { role: 'lcp', membrane: true, w: 58, reaction: 'Primary capsule LCP ligase transferring CPS from Und-PP onto PG MurNAc C6-OH.' });
  drawEnzyme(layerEnz, 'lytR',  750, 307, { role: 'lcp', membrane: true, w: 52, reaction: 'Redundant LCP ligase capable of attaching CPS/WTA to MurNAc.' });
  drawEnzyme(layerEnz, 'psr',   810, 307, { role: 'lcp', membrane: true, w: 48, reaction: 'Redundant LCP ligase acting alongside Cps2A and LytR.' });
  drawEnzyme(layerEnz, 'cps2C', 882, 307, { role: 'cps_reg', membrane: true, w: 58, reaction: '2-TM PCP-2b co-polymerase scaffolding Cps2D at midcell and coupling capsule export to division.' });

  // LCP transfer to PG MurNAc C6-OH
  drawArrow(layerArrows, 682, 280, 628, 146, { color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 682,280 Q 674,202 628,146' });
  drawArrow(layerArrows, 750, 280, 636, 146, { dashed: true, color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 750,280 Q 726,204 636,146' });

  drawEnzyme(layerEnz, 'uppP', 956,  307, { role: 'recycle', membrane: true, w: 52, reaction: 'Und-PP phosphatase dephosphorylating Und-PP to Und-P.' });
  drawEnzyme(layerEnz, 'pgpB', 1014, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'PAP2-family Und-PP phosphatase redundant with UppP.' });
  drawEnzyme(layerEnz, 'uptA', 1072, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DedA-family Und-P flippase returning Und-P to inner leaflet.' });
  drawEnzyme(layerEnz, 'popT', 1130, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DUF368 Und-P flippase redundant with UptA.' });

  drawEnzyme(layerEnz, 'mraY', 1204, 307, { role: 'pg', membrane: true, w: 54, reaction: '10-TM Lipid I synthase competing for the shared Und-P carrier pool.' });
  drawEnzyme(layerEnz, 'murJ', 1268, 307, { role: 'pg', membrane: true, w: 54, reaction: '14-TM Lipid II flippase coordinated with midcell Cps2C–Cps2D–Cps2B.' });

  // ---- Band 3: Clean Routing Corridor (y = 340..400) ----
  drawArrow(layerArrows, 810, 282, 956, 282, { dashed: true, color: '#6c4996', marker: 'pw-arrow', curve: 'M 810,282 Q 883,242 956,282' });
  textEl(883, 248, 'Und-PP', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#482e66' }, bg);
  drawArrow(layerArrows, 1096, 336, 1096, 362, { color: '#6c4996', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'Und-P', 1096, 374, 'Und-P', 56, 20);
  drawArrow(layerArrows, 1068, 374, 226, 336, {
    dashed: true, color: '#6c4996', marker: 'pw-arrow',
    curve: 'M 1068,374 L 226,374 L 226,336',
  });
  drawArrow(layerArrows, 1124, 374, 1188, 336, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- Band 4: Organized Cytoplasmic Grid (y = 408..754, 18px gutters) ----
  // Card 1 (Left-Top): UDP-Glc & UDP-GlcA Precursors
  el('rect', { x: 26, y: 408, width: 258, height: 214, rx: 9, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#2c6aa0', 'stroke-width': 1.2 }, bg);
  textEl(40, 426, 'UDP-Glc & UDP-GlcA PRECURSORS', { class: 'pw-box-title', fill: '#1d4970' }, bg);
  drawEnzyme(layerEnz, 'pgcA', 76, 588, { role: 'precursor', w: 58, reaction: 'Phosphoglucomutase converting Glc-6-P to Glc-1-P.' });
  drawPill(layerGlycans, 'Glc-1-P', 184, 588, 'metabolite', 64, 20);
  drawArrow(layerArrows, 106, 588, 150, 588, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'galU', 184, 530, { role: 'precursor', w: 58, reaction: 'UTP:glucose-1-phosphate uridylyltransferase synthesizing UDP-Glc.' });
  drawArrow(layerArrows, 184, 577, 184, 543, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'UDP-Glc', 184, 468, 'metabolite', 68, 20);
  drawArrow(layerArrows, 184, 517, 184, 479, { color: '#2c6aa0', marker: 'pw-arrow' });

  drawEnzyme(layerEnz, 'cps2K', 76, 468, { role: 'cps', w: 58, reaction: 'UDP-glucose 6-dehydrogenase (Ugd) oxidizing UDP-Glc to UDP-GlcA.' });
  drawArrow(layerArrows, 148, 468, 106, 468, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawPill(layerGlycans, 'UDP-GlcA', 76, 526, 'metabolite', 72, 20);
  drawArrow(layerArrows, 76, 481, 76, 515, { color: '#7b3c79', marker: 'pw-arrow-cps' });

  // Clean gutter arrows from UDP-Glc -> Cps2E & Cps2G, and UDP-GlcA -> Cps2I (zero title/GalU crossing!)
  drawArrow(layerArrows, 218, 464, 214, 336, { color: '#7b3c79', marker: 'pw-arrow-cps', curve: 'M 218,464 L 250,464 L 250,394 L 214,394 L 214,336' });
  drawArrow(layerArrows, 218, 472, 636, 444, {
    dashed: true, color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 218,472 L 296,472 L 296,396 L 636,396 L 636,444',
  });
  drawArrow(layerArrows, 76, 536, 718, 444, {
    dashed: true, color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 76,536 L 76,554 L 290,554 L 290,388 L 718,388 L 718,444',
  });

  // Card 2 (Center-Top): Inner-Leaflet Hexasaccharide Assembly on Und-P (title left-aligned so x > 620 top drops clear it!)
  el('rect', { x: 304, y: 408, width: 492, height: 214, rx: 10, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#7b3c79', 'stroke-width': 1.4 }, bg);
  textEl(318, 426, 'INNER-LEAFLET HEXASACCHARIDE ASSEMBLY ON Und-P', { class: 'pw-box-title', fill: '#532352' }, bg);

  const cpsY = 542;
  drawPill(layerGlycans, 'Und-PP', 346, cpsY, 'Und-PP', 56, 20);
  el('line', { x1: 374, y1: cpsY, x2: 398, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'Glc', 407, cpsY, 8.5);
  el('line', { x1: 416, y1: cpsY, x2: 468, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(442, cpsY - 6, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 478, cpsY, 9);
  el('line', { x1: 488, y1: cpsY, x2: 540, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(514, cpsY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 550, cpsY, 9);
  el('line', { x1: 560, y1: cpsY, x2: 626, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(593, cpsY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 636, cpsY, 9);

  // Branch above terminal Rha (x = 636)
  el('line', { x1: 636, y1: cpsY - 10, x2: 636, y2: cpsY - 38, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(654, cpsY - 22, 'α1→2', { 'text-anchor': 'start', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Glc', 636, cpsY - 46, 8.5);
  el('line', { x1: 645, y1: cpsY - 46, x2: 704, y2: cpsY - 46, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(674, cpsY - 53, 'α1→6', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'GlcA', 716, cpsY - 46, 8.5);

  // Enzyme pills cleanly aligned at y = 458 (Cps2E drop cleanly at x=310, left of title at x=318!)
  drawArrow(layerArrows, 238, 336, 404, 530, { color: '#7b3c79', marker: 'pw-arrow-cps', curve: 'M 238,336 L 238,382 L 310,382 L 310,516 L 396,516 L 404,530' });
  drawEnzyme(layerEnz, 'cps2T', 466, 458, { role: 'cps', w: 58, reaction: 'β-1,4-rhamnosyltransferase (WchF) adding the 2nd sugar (1st L-Rha) onto Und-PP-Glc.' });
  drawEnzyme(layerEnz, 'cps2F', 550, 458, { role: 'cps', w: 58, reaction: 'Processive α-1,3-rhamnosyltransferase adding BOTH α1→3 L-Rha residues (3rd & 4th sugars).' });
  drawEnzyme(layerEnz, 'cps2G', 636, 458, { role: 'cps', w: 58, reaction: 'α-1,2-glucosyltransferase adding the 5th sugar (branch D-Glc).' });
  drawEnzyme(layerEnz, 'cps2I', 718, 458, { role: 'cps', w: 56, reaction: 'α-1,6-glucuronosyltransferase adding the 6th terminal sugar (D-GlcA).' });

  drawArrow(layerArrows, 470, 471, 478, 530, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 550, 471, 550, 530, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 566, 471, 628, 530, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 636, 471, 636, 486, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 718, 471, 716, 486, { color: '#7b3c79', marker: 'pw-arrow-cps' });

  // Completed repeat unit -> Cps2J (Wzx) cleanly up right-inside edge -> gutter -> Cps2J
  drawArrow(layerArrows, 730, 536, 502, 336, {
    color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 730,536 L 774,536 L 774,382 L 502,382 L 502,336',
  });

  richTextEl(318, 606, ['Note: ', { em: 'cps2P' }, ' (SPD_0327) is a non-functional ', { em: 'glf' }, ' pseudogene remnant.'], {
    'text-anchor': 'start', class: 'pw-micro-note',
  }, bg);

  // Card 3 (Bottom-Left + Center): dTDP-L-Rhamnose Precursor Pathway
  el('rect', { x: 26, y: 642, width: 770, height: 108, rx: 9, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#7b3c79', 'stroke-width': 1.2 }, bg);
  textEl(40, 661, 'dTDP-L-RHAMNOSE PRECURSOR PATHWAY (RfbA / RfbB / RfbC / RfbD)', { class: 'pw-box-title', fill: '#532352' }, bg);
  drawEnzyme(layerEnz, 'cps2L', 112, 704, { role: 'cps', w: 68, sub: 'RfbA', reaction: 'Glc-1-P thymidylyltransferase (step 1 of dTDP-L-Rha synthesis).' });
  drawEnzyme(layerEnz, 'cps2N', 238, 704, { role: 'cps', w: 68, sub: 'RfbB', reaction: 'dTDP-glucose 4,6-dehydratase (step 2 of dTDP-L-Rha synthesis).' });
  drawEnzyme(layerEnz, 'cps2M', 364, 704, { role: 'cps', w: 68, sub: 'RfbC', reaction: 'dTDP-4-dehydrorhamnose 3,5-epimerase (step 3).' });
  drawEnzyme(layerEnz, 'cps2O', 490, 704, { role: 'cps', w: 68, sub: 'RfbD', reaction: 'dTDP-4-dehydrorhamnose reductase (step 4).' });
  drawPill(layerGlycans, 'dTDP-L-Rha', 636, 704, 'metabolite', 86, 20);
  drawArrow(layerArrows, 184, 599, 76, 704, {
    color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 184,599 L 184,630 L 34,630 L 34,704 L 76,704',
  });
  drawArrow(layerArrows, 148, 704, 202, 704, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 274, 704, 328, 704, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 400, 704, 454, 704, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 526, 704, 591, 704, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 636, 693, 636, 554, { dashed: true, color: '#00A651', marker: 'pw-arrow-teal' });

  // Card 4 (Right-Top): Midcell Cps2C-Cps2D-Cps2B Hub & Divisome Coupling
  el('rect', { x: 816, y: 408, width: 476, height: 214, rx: 10, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#225d94', 'stroke-width': 1.3, 'stroke-dasharray': '5,4' }, bg);
  textEl(830, 426, 'MIDCELL Cps2C–Cps2D–Cps2B HUB & DIVISOME COUPLING', { class: 'pw-box-title', fill: '#174066' }, bg);

  drawEnzyme(layerEnz, 'cps2D', 882, 464, { role: 'cps_reg', w: 64, reaction: 'BY-kinase activated by Cps2C to coordinate capsule polymerization at midcell.' });
  drawEnzyme(layerEnz, 'cps2B', 976, 464, { role: 'cps_reg', w: 64, reaction: 'PHP-family tyrosine phosphatase cycling Cps2D phosphorylation.' });
  drawArrow(layerArrows, 882, 336, 882, 450, { color: '#6d3a96', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 943, 460, 916, 460, { color: '#6d3a96', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 916, 468, 943, 468, { color: '#6d3a96', marker: 'pw-arrow-cps' });

  drawEnzyme(layerEnz, 'murG', 1204, 464, { role: 'pg', w: 58, reaction: 'Lipid II glycosyltransferase competing via Und-P flux.' });
  drawArrow(layerArrows, 1204, 336, 1204, 450, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 1234, 464, 1268, 336, { color: '#a84e24', marker: 'pw-arrow-pg', curve: 'M 1234,464 L 1268,464 L 1268,336' });

  // Cps2D -> MurJ coordination routed cleanly below Cps2B and MurG (ZERO pill crossing!)
  drawArrow(layerArrows, 882, 478, 1278, 336, {
    dashed: true, color: '#225d94', marker: 'pw-arrow-div',
    curve: 'M 882,478 L 882,500 L 1278,500 L 1278,336',
  });
  textEl(1110, 495, 'Cps2D–MurJ midcell coordination', { 'text-anchor': 'middle', class: 'pw-micro-note', fill: '#174066' }, bg);

  drawEnzyme(layerEnz, 'ftsZ', 874, 558, { role: 'divisome', w: 58, reaction: 'Tubulin-like GTPase forming the midcell Z-ring; co-localizes with Cps2BCD.' });
  drawEnzyme(layerEnz, 'mapZ', 964, 558, { role: 'divisome', w: 58, reaction: 'Equatorial positioning protein guiding FtsZ ring placement and midcell CPS hub.' });
  drawEnzyme(layerEnz, 'stkP', 1054, 558, { role: 'divisome', w: 58, reaction: 'Ser/Thr kinase coordinating septal PG synthesis with midcell morphogenesis.' });
  drawEnzyme(layerEnz, 'walK', 1148, 558, { role: 'divisome', w: 58, reaction: 'WalRK sensor kinase; cps2A–walK double loss is synthetically lethal in D39.' });

  drawArrow(layerArrows, 874, 500, 874, 544, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  drawArrow(layerArrows, 964, 500, 964, 544, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  drawArrow(layerArrows, 1054, 500, 1054, 544, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  richTextEl(1054, 604, [{ em: 'cps2A' }, '–', { em: 'walK' }, ' synthetic lethality · Cps2BCD couples CPS export to FtsZ / MapZ / StkP / MurJ'], {
    'text-anchor': 'middle', class: 'pw-micro-note', fill: '#6e1f2f',
  }, bg);

  // Card 5 (Right-Bottom): Shared Und-P & LCP Redundancy Summary
  el('rect', { x: 816, y: 642, width: 476, height: 108, rx: 9, fill: '#ffffff', 'fill-opacity': '0.94', stroke: '#a84e24', 'stroke-width': 1.2 }, bg);
  textEl(830, 661, 'Und-P COMPETITION & LCP REDUNDANCY', { class: 'pw-box-title', fill: '#733112' }, bg);
  textEl(830, 686, '• Cps2E / Cps2J / Cps2H compete with MraY / MurG / MurJ (PG) and TA enzymes', { class: 'pw-int-v' }, bg);
  textEl(830, 704, '  for the shared inner-leaflet Und-P pool (recycled by UppP/PgpB & UptA/PopT).', { class: 'pw-int-v' }, bg);
  textEl(830, 726, '• Cps2A is the primary CPS LCP ligase; LytR and Psr provide partial redundancy.', { class: 'pw-int-v' }, bg);

  // ---- Band 5: Bottom Integration Strip (y = 772..858, ZERO crossing arrows) ----
  el('rect', {
    x: 26, y: 772, width: 1266, height: 84, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.92',
    stroke: '#8a929c', 'stroke-width': 1.2, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(42, 792, 'INTEGRATION WITH PEPTIDOGLYCAN SYNTHESIS & CELL DIVISION', { class: 'pw-box-title', fill: '#1c2229' }, bg);
  textEl(42, 814, '• Nascent PG attachment: Cps2A (redundant with LytR/Psr) transfers polymerized serotype 2 CPS onto MurNAc C6-OH of nascent PG strands synthesized by FtsW–PBP2x, RodA–PBP2b, and PBP1a.', { class: 'pw-int-v' }, bg);
  richTextEl(42, 836, ['• Midcell coordination: Cps2C–Cps2D–Cps2B positions capsule assembly at the division septum alongside FtsZ, MapZ, StkP, and MurJ; ', { em: 'cps2A' }, ' is synthetically lethal with ', { em: 'walK' }, '.'], { class: 'pw-int-v' }, bg);
}

// ============================================================================
// SNFG SYMBOL LEGEND (PURE INLINE SVG BADGES)
// ============================================================================
function renderSnfgLegend(host) {
  const sugars = [
    ['Glc',    'D-Glc',    'Blue circle (#0090BC)'],
    ['Gal',    'D-Gal',    'Yellow circle (#FFD400)'],
    ['GlcNAc', 'D-GlcNAc', 'Blue square (#0090BC)'],
    ['GalNAc', 'D-GalNAc', 'Yellow square (#FFD400)'],
    ['GlcA',   'D-GlcA',   'Blue/white divided diamond'],
    ['Rha',    'L-Rha',    'Green triangle (#00A651)'],
    ['MurNAc', 'MurNAc',   'Purple pentagon (#A54399)'],
    ['AATGal', 'AATGal',   'Flat white hexagon (SNFG custom)'],
  ];
  const pills = [
    'Rib-ol-5P', 'PCho', 'D-Ala', 'Und-PP', 'Und-P', 'Glc-DAG', 'Gal-Glc-DAG',
  ];

  host.innerHTML = `
    <div class="pw-legend-grid">
      <div class="pw-legend-group">
        <div class="pw-legend-title">SNFG Monosaccharide Symbols</div>
        <div class="pw-legend-items" id="pw-legend-sugars"></div>
      </div>
      <div class="pw-legend-group">
        <div class="pw-legend-title">Non-Sugar Linkers, Decorations &amp; Lipid Carriers</div>
        <div class="pw-legend-items" id="pw-legend-pills"></div>
      </div>
    </div>`;

  const sugarHost = host.querySelector('#pw-legend-sugars');
  for (const [kind, name, title] of sugars) {
    const item = document.createElement('span');
    item.className = 'pw-leg-item';
    item.title = title;
    const svg = el('svg', { width: kind === 'AATGal' ? 44 : 26, height: 24, viewBox: kind === 'AATGal' ? '-22 -12 44 24' : '-13 -12 26 24', 'aria-hidden': 'true' });
    drawSnfg(svg, kind, 0, 0, 8.5);
    const lbl = document.createElement('span');
    lbl.textContent = name;
    item.append(svg, lbl);
    sugarHost.appendChild(item);
  }

  const pillHost = host.querySelector('#pw-legend-pills');
  for (const p of pills) {
    const item = document.createElement('span');
    item.className = 'pw-leg-item';
    const w = Math.max(54, p.length * 6.8 + 18);
    const svg = el('svg', { width: w, height: 24, viewBox: `${-w / 2} -12 ${w} 24`, 'aria-hidden': 'true' });
    drawPill(svg, p, 0, 0, p, w - 4, 19);
    item.appendChild(svg);
    pillHost.appendChild(item);
  }
}

// ============================================================================
// STRUCTURED INTEGRATION SUMMARY CARDS (BELOW SVG)
// ============================================================================
function renderIntegrationCards(host, byGene, onSelectGene) {
  const chip = (geneKey) => {
    const g = byGene.get(geneKey.toLowerCase());
    const display = g ? g.gene : geneKey;
    return `<button type="button" class="cmem pw-gene-chip" data-gene="${display}"><em>${display}</em></button>`;
  };

  host.innerHTML = `
    <div class="pw-integration-grid">
      <section class="card pw-int-card">
        <h2>1. Shared Und-P Lipid Carrier Competition</h2>
        <p class="pw-int-desc">
          Teichoic acid synthesis (${chip('spr1655')}, ${chip('tarP')}/${chip('tarQ')}, ${chip('tacF')}) and serotype 2 capsule assembly (${chip('cps2E')}, ${chip('cps2J')}, ${chip('cps2H')}) draw from the same inner-leaflet undecaprenyl-phosphate (Und-P) pool required for peptidoglycan Lipid II synthesis (${chip('mraY')}, ${chip('murG')}, ${chip('murJ')}).
        </p>
        <p class="pw-int-desc">
          After LCP transfer or polymerization releases Und-PP on the outer leaflet, redundant phosphatases (${chip('uppP')}, ${chip('pgpB')}) and DedA/DUF368 flippases (${chip('uptA')}, ${chip('popT')}) regenerate cytoplasmic Und-P.
        </p>
      </section>

      <section class="card pw-int-card">
        <h2>2. PG MurNAc C6-OH Attachment via LCP Ligases</h2>
        <p class="pw-int-desc">
          LytR–Cps2A–Psr (LCP) phosphotransferases transfer both WTA and CPS chains from Und-PP onto the C6-OH of <em>MurNAc</em> residues in nascent peptidoglycan glycan strands synthesized by septal (${chip('ftsW')}–${chip('pbp2x')}), peripheral (${chip('rodA')}–${chip('pbp2b')}), and class A (${chip('pbp1a')}) synthases.
        </p>
        <p class="pw-int-desc">
          ${chip('lytR')} serves as the primary WTA ligase, ${chip('cps2A')} serves as the primary CPS ligase, and ${chip('psr')} provides overlapping redundancy across both polymers. In contrast, ${chip('tacL')} routes TA chains onto glycolipid anchors (${chip('lafA')}, ${chip('cpoA')}) to form LTA.
        </p>
      </section>

      <section class="card pw-int-card">
        <h2>3. Cell Division &amp; Surface Remodeling Coordination</h2>
        <p class="pw-int-desc">
          <strong>PCho-anchored hydrolases:</strong> Phosphocholine residues installed by ${chip('licD1')} and ${chip('licD2')} anchor choline-binding proteins including polar chain-separating ${chip('lytB')}, major autolysin ${chip('lytA')}, ${chip('lytC')}, and ${chip('cbpD')}.
        </p>
        <p class="pw-int-desc">
          <strong>Midcell capsule–divisome coupling:</strong> The ${chip('cps2C')}–${chip('cps2D')}–${chip('cps2B')} tyrosine-kinase hub localizes to the division septum, coordinating capsule export with ${chip('ftsZ')}, ${chip('mapZ')}, ${chip('stkP')}, and ${chip('murJ')}, while <em>cps2A</em>–${chip('walK')} synthetic lethality couples LCP polymer attachment to WalRK cell-wall homeostasis.
        </p>
      </section>
    </div>

    <div class="card pw-notes-card">
      <h2>D39 Biochemical &amp; Locus Caveats</h2>
      <ul class="pw-note-list">
        <li><strong>Repeating-unit structures:</strong> D39 TA chains share the pseudo-pentasaccharide repeat <em>AATGal–D-Glc–Rib-ol-5P–GalNAc(PCho)–GalNAc(PCho)</em> across both LTA (anchored to Glc-DAG) and WTA (linked to PG <em>MurNAc</em> C6-OH), modulated by <em>DltXABCD</em> (${chip('dltX')}, ${chip('dltA')}, ${chip('dltB')}, ${chip('dltC')}, ${chip('dltD')}) D-alanylation. Serotype 2 CPS consists of the branched hexasaccharide <em>[→4)-β-D-Glcp-(1→3)-[α-D-GlcpA-(1→6)-α-D-Glcp-(1→2)]-α-L-Rhap-(1→3)-α-L-Rhap-(1→3)-β-L-Rhap-(1→]<sub>n</sub></em>.</li>
        <li><strong><em>cps2P</em> pseudogene exclusion:</strong> <em>cps2P</em> (<em>SPD_0327</em>) is a truncated <em>glf</em> (UDP-galactopyranose mutase) remnant; serotype 2 CPS contains no galactofuranose, so <em>cps2P</em> has no catalytic role in this pathway.</li>
        <li><strong>Absence of <em>licD4</em> in D39:</strong> <em>licD4</em> (<em>Sor_0762</em>) is native to <em>S. oralis</em> and is absent in wild-type <em>S. pneumoniae</em> D39.</li>
      </ul>
    </div>`;

  host.querySelectorAll('.pw-gene-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (onSelectGene) onSelectGene(btn.dataset.gene);
    });
  });
}

// ============================================================================
// SCOPED ZERO-SPECIFICITY FALLBACK STYLES (overridden cleanly by css/style.css)
// ============================================================================
function ensureFallbackStyles() {
  if (document.getElementById('pw-fallback-css')) return;
  const style = document.createElement('style');
  style.id = 'pw-fallback-css';
  style.textContent = `
    :where(.pw-page) { display: block; }
    :where(.pw-subnav) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    :where(.pw-toolbar-row) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    :where(.pw-legend) { background: var(--surface, #fff); border: 1px solid var(--line, #e2ddd2); border-radius: 10px; padding: 12px 16px; margin-bottom: 12px; }
    :where(.pw-legend[hidden]) { display: none; }
    :where(.pw-legend-grid) { display: grid; grid-template-columns: 1.35fr 1fr; gap: 14px; }
    :where(.pw-legend-title) { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted, #5a6470); margin-bottom: 8px; }
    :where(.pw-legend-items) { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
    :where(.pw-leg-item) { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text, #1c2229); }
    :where(.pw-svg-wrap) { position: relative; background: var(--surface, #fff); border: 1px solid var(--line, #e2ddd2); border-radius: 12px; padding: 10px; overflow-x: auto; box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,.05)); }
    :where(.pw-svg) { display: block; width: 100%; height: auto; user-select: none; }
    :where(.pw-tooltip) { position: absolute; pointer-events: none; z-index: 30; width: 270px; background: rgba(28,34,41,0.96); color: #f4f6f8; border-radius: 9px; padding: 10px 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.22); font-size: 12px; line-height: 1.45; }
    :where(.pw-tooltip[hidden]) { display: none; }
    :where(.pw-integration-grid) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
    :where(.pw-int-card) { margin-bottom: 0; }
    :where(.pw-int-desc) { margin: 0 0 10px; font-size: 13px; line-height: 1.55; color: var(--text, #1c2229); }
    :where(.pw-int-desc:last-child) { margin-bottom: 0; }
    :where(.pw-notes-card) { margin-top: 16px; }
    :where(.pw-note-list) { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; color: var(--muted, #5a6470); }
    :where(.pw-note-list li) { margin-bottom: 6px; }
    :where(.pw-gene-chip) { font: inherit; cursor: pointer; padding: 1px 7px; vertical-align: baseline; }
    :where(.pw-enzyme) { cursor: pointer; transition: filter 0.12s, transform 0.12s; }
    :where(.pw-enzyme:hover), :where(.pw-enzyme:focus) { filter: brightness(0.95); outline: none; }
    :where(.pw-enz-name) { font: 700 10.5px var(--sans, sans-serif); font-style: normal; }
    :where(.pw-enz-sub) { font: 600 8.5px var(--sans, sans-serif); opacity: 0.88; }
    :where(.pw-layer-tag) { font: 700 9.5px var(--sans, sans-serif); letter-spacing: 0.1em; fill: #96876c; }
    :where(.pw-cyto-tag) { fill: #69788b; }
    :where(.pw-mem-tag) { font: 800 9.5px var(--sans, sans-serif); letter-spacing: 0.08em; fill: #8f631d; }
    :where(.pw-mem-tag-sub) { font: 700 8px var(--sans, sans-serif); letter-spacing: 0.08em; fill: #9c722a; }
    :where(.pw-zone-h) { font: 700 10.5px var(--sans, sans-serif); letter-spacing: 0.06em; }
    :where(.pw-subpanel-tag) { font: 700 8.5px var(--sans, sans-serif); letter-spacing: 0.06em; fill: #786b58; }
    :where(.pw-box-title) { font: 700 9.5px var(--sans, sans-serif); letter-spacing: 0.06em; }
    :where(.pw-bond-tag) { font: 700 9px var(--sans, sans-serif); fill: #3f4752; paint-order: stroke; stroke: rgba(255,255,255,0.92); stroke-width: 3px; }
    :where(.pw-met-tag) { font: 600 9.5px var(--sans, sans-serif); fill: #354150; }
    :where(.pw-micro-note) { font: 500 9px var(--sans, sans-serif); fill: #5a6470; }
    :where(.pw-int-k) { font: 700 10px var(--sans, sans-serif); }
    :where(.pw-int-v) { font: 500 10px var(--sans, sans-serif); fill: #333c47; }
    @media (max-width: 960px) {
      :where(.pw-subnav), :where(.pw-legend-grid), :where(.pw-integration-grid) { grid-template-columns: 1fr; }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// PUBLIC RENDER ENTRYPOINT
// ============================================================================
export function renderPathwaysPage(container, DB, { onSelectGene, initialView = 'ta', onViewChange } = {}) {
  ensureFallbackStyles();

  const byGene = new Map();
  for (const g of Object.values(DB.genes || {})) {
    byGene.set(g.gene.toLowerCase(), g);
  }

  let activeView = initialView === 'cps' ? 'cps' : (initialView === 'ta' ? 'ta' : LAST_VIEW);
  let showLegend = true;

  const CAPTIONS = {
    ta: 'Lipoteichoic acid (LTA) and wall teichoic acid (WTA) synthesis in D39: cytoplasmic precursors (PgcA/GalU, AatA/AatB, TarIJ, and LicABC), Und-P assembly of the AATGal–Glc–Rib-ol-5P–GalNAc(PCho)–GalNAc(PCho) repeat unit, TarP/TarQ polymerization, TacF export, bifurcation to TacL (LTA) or LCP ligases (LytR/Psr/Cps2A onto PG MurNAc C6-OH), DltXABCD D-alanylation, Und-P recycling, and PCho-anchored hydrolases.',
    cps: 'Serotype 2 capsular polysaccharide (*cps2*) synthesis in D39: nucleotide-sugar precursors (PgcA/GalU, Cps2K, and Cps2L/N/M/O), inner-leaflet hexasaccharide assembly on Und-P (Cps2E, Cps2T, Cps2F, Cps2G, and Cps2I), Wzx flipping (Cps2J), Wzy polymerization (Cps2H) regulated by the midcell Cps2C–Cps2D–Cps2B hub, LCP ligation onto PG MurNAc C6-OH (Cps2A, redundant with LytR/Psr), and Und-P recycling.',
  };

  container.innerHTML = `
    <div class="pw-page">
      <div class="map-hero">
        <div class="map-hero-text">
          <div class="eyebrow"><em>Streptococcus pneumoniae</em> D39 (Serotype 2) &middot; SNFG Glycobiology Pathways</div>
          <h1>Teichoic Acid &amp; Serotype 2 Capsule Pathways</h1>
          <p class="map-lead">Symbol Nomenclature for Glycans (SNFG) pathways for LTA, WTA, and serotype 2 CPS integrated with peptidoglycan synthesis, shared Und-P carrier recycling, and midcell cell division. Click any enzyme pill to inspect its D39 locus, 3D model, and genetic interactions.</p>
        </div>
        <div class="map-stats">
          <div class="stat"><span class="stat-n">22</span><span class="stat-l">TA Enzymes</span></div>
          <div class="stat"><span class="stat-n">16</span><span class="stat-l">Catalytic CPS</span></div>
          <div class="stat"><span class="stat-n">${PATHWAY_GENES.length}</span><span class="stat-l">Linked Nodes</span></div>
        </div>
      </div>

      <div class="map-toolbar">
        <div class="pw-toolbar-row">
          <div class="pw-subnav" role="tablist" aria-label="Glycan synthesis pathways" style="flex:1">
            <button class="process-tab pw-tab${activeView === 'ta' ? ' on' : ''}" data-view="ta" role="tab" aria-selected="${activeView === 'ta'}">
              <span>1. Teichoic Acids (LTA &amp; WTA)</span><span class="pt-n">SNFG</span>
            </button>
            <button class="process-tab pw-tab${activeView === 'cps' ? ' on' : ''}" data-view="cps" role="tab" aria-selected="${activeView === 'cps'}">
              <span>2. Serotype 2 Capsule (CPS)</span><span class="pt-n"><em>cps2</em></span>
            </button>
          </div>
          <button type="button" class="btn pw-legend-toggle on" id="pw-legend-toggle" aria-expanded="true">SNFG Legend</button>
        </div>
      </div>

      <div class="pw-legend" id="pw-legend"></div>
      <div class="stage-caption" id="pw-caption"></div>

      <div class="pw-svg-wrap map-canvas-wrap">
        <svg class="pw-svg" id="pw-svg" viewBox="0 0 1320 880" role="img" aria-label="Interactive SNFG cell-envelope pathway diagram"></svg>
        <div class="pw-tooltip map-tooltip" id="pw-tooltip" hidden></div>
      </div>

      <div id="pw-integration-host"></div>
    </div>`;

  const svg = container.querySelector('#pw-svg');
  const tooltip = container.querySelector('#pw-tooltip');
  const wrap = container.querySelector('.pw-svg-wrap');
  const captionEl = container.querySelector('#pw-caption');
  const legendEl = container.querySelector('#pw-legend');
  const legendToggle = container.querySelector('#pw-legend-toggle');
  const intHost = container.querySelector('#pw-integration-host');

  renderSnfgLegend(legendEl);
  renderIntegrationCards(intHost, byGene, onSelectGene);

  function showTooltip(ev, info) {
    tooltip.innerHTML = `
      <div class="tt-head">
        <strong>${esc(info.title)}</strong>
        ${info.locus ? `<span class="tt-locus">${esc(info.locus)}</span>` : ''}
      </div>
      <div class="tt-sub">${esc(info.sub)}</div>
      ${info.body ? `<div class="tt-body">${esc(info.body)}</div>` : ''}
      <div class="tt-hint">${esc(info.hint)}</div>`;
    tooltip.hidden = false;
    moveTooltip(ev);
  }

  function moveTooltip(ev) {
    if (!ev || ev.clientX == null) return;
    const r = wrap.getBoundingClientRect();
    let x = ev.clientX - r.left + 14;
    let y = ev.clientY - r.top + 14;
    const tw = tooltip.offsetWidth || 270;
    const th = tooltip.offsetHeight || 110;
    if (x + tw > r.width - 10) x = Math.max(10, ev.clientX - r.left - tw - 14);
    if (y + th > r.height - 10) y = Math.max(10, ev.clientY - r.top - th - 14);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }

  function hideTooltip() {
    tooltip.hidden = true;
  }

  function drawCurrentView() {
    LAST_VIEW = activeView;
    svg.innerHTML = '';
    captionEl.innerHTML = em(CAPTIONS[activeView]);

    container.querySelectorAll('.pw-tab').forEach((btn) => {
      const on = btn.dataset.view === activeView;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', String(on));
    });

    const helpers = { onSelectGene, showTooltip, moveTooltip, hideTooltip };
    if (activeView === 'cps') {
      drawCapsuleView(svg, byGene, helpers);
    } else {
      drawTeichoicView(svg, byGene, helpers);
    }
  }

  container.querySelectorAll('.pw-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.view;
      if (next === activeView) return;
      activeView = next;
      if (onViewChange) onViewChange(next);
      drawCurrentView();
    });
  });

  legendToggle.addEventListener('click', () => {
    showLegend = !showLegend;
    legendEl.hidden = !showLegend;
    legendToggle.classList.toggle('on', showLegend);
    legendToggle.setAttribute('aria-expanded', String(showLegend));
  });

  drawCurrentView();
}
