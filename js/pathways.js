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
  el('rect', { x: 14, y: 340, width: 1292, height: 446, rx: 10, fill: 'url(#pwCytoGrad)', stroke: '#dbe2ea', 'stroke-width': 1.1 }, bg);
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
      // Peptide stem descending slightly from MurNAc
      el('line', { x1: x, y1: y + 10, x2: x, y2: y + 20, stroke: '#8c6e4b', 'stroke-width': 1.4, 'stroke-dasharray': '2,2' }, g);
      el('circle', { cx: x, cy: y + 22, r: 2.3, fill: '#8c6e4b' }, g);
      drawSnfg(g, 'MurNAc', x, y, 9.5);
    } else {
      drawSnfg(g, 'GlcNAc', x, y, 8.2);
    }
  }
  textEl(startX + 21, y - 13, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, g);
  textEl(startX + ((nUnits - 1) * step) / 2 + 120, y + 36, 'NASCENT PG GLYCAN STRAND (MurNAc–GlcNAc) · C6-OH ACCEPTORS', {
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
        title: g ? g.gene : display,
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
// SUB-VIEW 1: TEICHOIC ACIDS (LTA & WTA)
// ============================================================================
function drawTeichoicView(svg, byGene, helpers) {
  const bg = drawCompartmentShell(svg, {
    exoLabel: 'EXTRACELLULAR / PEPTIDOGLYCAN CELL WALL',
  });
  const drawEnzyme = makeEnzymeBinder(svg, byGene, helpers);

  const layerArrows = el('g', { class: 'pw-arrows' }, svg);
  const layerGlycans = el('g', { class: 'pw-glycans' }, svg);
  const layerEnz = el('g', { class: 'pw-enzymes' }, svg);

  // ---- PG Strand (MurNAc-GlcNAc) ----
  drawPgStrand(bg, 456, 134, 15);

  // ---- Integration Callout: PG Synthesis & Division (top right wall) ----
  el('rect', {
    x: 1030, y: 172, width: 262, height: 92, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.86',
    stroke: '#a84e24', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(1161, 189, 'PG STRAND SYNTHESIS (MurNAc DONOR)', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#733112',
  }, bg);
  drawEnzyme(layerEnz, 'ftsW', 1074, 214, { role: 'pg', w: 54, reaction: 'Septal SEDS glycosyltransferase polymerizing nascent PG glycan strands.' });
  drawEnzyme(layerEnz, 'pbp2x', 1138, 214, { role: 'pg', w: 58, reaction: 'Septal class B transpeptidase partnering with FtsW.' });
  drawEnzyme(layerEnz, 'pbp1a', 1222, 214, { role: 'pg', w: 62, reaction: 'Class A bifunctional GT/TPase contributing to nascent PG wall assembly.' });
  drawEnzyme(layerEnz, 'rodA', 1106, 246, { role: 'pg', w: 54, reaction: 'Peripheral SEDS glycosyltransferase partnering with PBP2b.' });
  drawEnzyme(layerEnz, 'pbp2b', 1172, 246, { role: 'pg', w: 58, reaction: 'Peripheral class B transpeptidase supplying MurNAc C6-OH acceptors.' });
  drawArrow(layerArrows, 1086, 172, 1044, 146, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- Mature LTA (Left, anchored on Glc-DAG in outer leaflet) ----
  textEl(268, 44, 'MATURE LIPOTEICHOIC ACID (LTA)', { 'text-anchor': 'middle', class: 'pw-zone-h', fill: '#175239' }, bg);
  drawPill(layerGlycans, 'Glc-DAG', 268, 258, 'Glc-DAG', 64, 20);
  drawPill(layerGlycans, 'Gal-Glc-DAG', 132, 258, 'Gal-Glc-DAG', 82, 20);
  textEl(114, 240, 'Glycolipid (CpoA)', { 'text-anchor': 'middle', class: 'pw-micro-note' }, bg);

  // LTA polymer chain growing vertically from Glc-DAG (y=248 up to y=66)
  const ltaX = 268;
  el('line', { x1: ltaX, y1: 248, x2: ltaX, y2: 66, stroke: '#175a66', 'stroke-width': 1.8 }, layerGlycans);
  drawSnfg(layerGlycans, 'AATGal', ltaX, 222, 8);
  drawSnfg(layerGlycans, 'Glc', ltaX, 188, 8);
  drawPill(layerGlycans, 'Rib-ol-5P', ltaX, 154, 'Rib-ol-5P', 64, 18);
  drawSnfg(layerGlycans, 'GalNAc', ltaX, 120, 8);
  drawSnfg(layerGlycans, 'GalNAc', ltaX, 88, 8);
  textEl(ltaX, 60, '[Repeat]n', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);

  // PCho decorations on LTA GalNAc
  el('line', { x1: ltaX + 8, y1: 120, x2: ltaX + 34, y2: 120, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', ltaX + 56, 120, 'PCho', 44, 18);
  el('line', { x1: ltaX + 8, y1: 88, x2: ltaX + 34, y2: 88, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', ltaX + 56, 88, 'PCho', 44, 18);

  // D-Ala esterified on LTA Rib-ol-5P
  el('line', { x1: ltaX - 32, y1: 154, x2: ltaX - 52, y2: 154, stroke: '#8f6814', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'D-Ala', ltaX - 74, 154, 'D-Ala', 44, 18);

  // ---- Mature WTA (Center, phosphodiester-linked to PG MurNAc C6-OH at x=624, y=134) ----
  textEl(710, 32, 'MATURE WALL TEICHOIC ACID (WTA · MurNAc C6-OH)', { 'text-anchor': 'middle', class: 'pw-zone-h', fill: '#7d3a12' }, bg);
  const wtaY = 82;
  // C6-OH vertical link from MurNAc at (750, 124) -> (750, 92) -> wait: MurNAc positions are 456 + 42*(even): 456, 540, 624, 708, 792, 876
  // Use MurNAc at x = 624!
  el('path', { d: 'M 624,124 L 624,82 L 882,82', fill: 'none', stroke: '#175a66', 'stroke-width': 1.8 }, layerGlycans);
  textEl(602, 108, 'C6-OH', { 'text-anchor': 'end', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);
  drawSnfg(layerGlycans, 'AATGal', 640, wtaY, 8);
  drawSnfg(layerGlycans, 'Glc', 686, wtaY, 8);
  drawPill(layerGlycans, 'Rib-ol-5P', 744, wtaY, 'Rib-ol-5P', 64, 18);
  drawSnfg(layerGlycans, 'GalNAc', 804, wtaY, 8);
  drawSnfg(layerGlycans, 'GalNAc', 852, wtaY, 8);
  textEl(898, wtaY + 3, ']n', { class: 'pw-bond-tag' }, bg);

  // PCho & D-Ala on WTA
  el('line', { x1: 744, y1: 73, x2: 744, y2: 58, stroke: '#8f6814', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'D-Ala', 744, 49, 'D-Ala', 44, 17);
  el('line', { x1: 804, y1: 74, x2: 804, y2: 58, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 804, 49, 'PCho', 44, 17);
  el('line', { x1: 852, y1: 74, x2: 852, y2: 58, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 852, 49, 'PCho', 44, 17);

  // ---- Choline-Binding Hydrolases (PCho-anchored) ----
  el('rect', {
    x: 948, y: 18, width: 344, height: 82, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.88',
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

  // ---- Extracytoplasmic Transfer / Bifurcation Arrows ----
  // TacF flipped Und-PP-[TA]n emerges at (676, 240)
  drawPill(layerGlycans, 'Und-PP–[TA]n', 610, 246, 'Und-PP', 90, 20);
  drawArrow(layerArrows, 676, 282, 652, 255, { color: '#175a66', marker: 'pw-arrow-teal' });

  // Bifurcation left to TacL (LTA)
  drawArrow(layerArrows, 565, 246, 336, 282, {
    color: '#247a56',
    marker: 'pw-arrow-teal',
    curve: 'M 565,246 Q 430,224 316,282',
  });
  textEl(440, 224, 'LTA branch (Glc-DAG)', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#175239' }, bg);
  drawArrow(layerArrows, 284, 282, 274, 268, { color: '#247a56', marker: 'pw-arrow-teal' });

  // Bifurcation right to LCP ligases (WTA -> PG MurNAc C6-OH)
  drawArrow(layerArrows, 655, 246, 756, 232, { color: '#b85d27', marker: 'pw-arrow-pg' });
  textEl(748, 198, 'WTA branch (LCP)', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);

  // DltD extracytoplasmic domain above DltB/DltX
  drawEnzyme(layerEnz, 'dltD', 220, 222, { role: 'dlt', w: 54, reaction: 'Bitopic extracytoplasmic transferase partnering with DltB/DltX to esterify D-Ala onto Rib-ol-5P.' });
  drawArrow(layerArrows, 220, 282, 220, 236, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 220, 209, 220, 166, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 246, 214, 720, 56, {
    dashed: true, color: '#8f6814', marker: 'pw-arrow',
    curve: 'M 246,214 Q 455,185 720,56',
  });

  // ---- Membrane-Spanning Proteins (y = 307) ----
  drawEnzyme(layerEnz, 'licB',    112, 307, { role: 'precursor', membrane: true, w: 50, reaction: '10-TM choline permease importing exogenous choline.' });
  drawEnzyme(layerEnz, 'dltB',    170, 307, { role: 'dlt',       membrane: true, w: 50, reaction: '10-TM MBOAT transferring D-Ala from cytoplasmic DltC across the membrane.' });
  drawEnzyme(layerEnz, 'dltX',    224, 307, { role: 'dlt',       membrane: true, w: 46, reaction: '43-aa 1-TM microprotein essential for DltABCD-mediated D-alanylation.' });
  drawEnzyme(layerEnz, 'tacL',    288, 307, { role: 'lta',       membrane: true, w: 52, reaction: '9-TM LTA ligase transferring flipped TA polymers from Und-PP onto Glc-DAG.' });
  drawEnzyme(layerEnz, 'aatA',    356, 307, { role: 'precursor', membrane: true, w: 52, reaction: '4-TM UDP-GlcNAc 4,6-dehydratase initiating UDP-AATGal biosynthesis.' });
  drawEnzyme(layerEnz, 'spr1655', 426, 307, { role: 'gt',        membrane: true, w: 62, reaction: '1-TM PHPT initiating transferase loading AATGal-1-P onto Und-P.' });
  drawEnzyme(layerEnz, 'spr0091', 496, 307, { role: 'gt',        membrane: true, w: 62, reaction: '1-TM GT2 glucosyltransferase transferring D-Glc onto AATGal-PP-Und.' });
  drawEnzyme(layerEnz, 'tarP',    564, 307, { role: 'polymerase',membrane: true, w: 50, reaction: '12-TM Wzy-like TA repeating-unit polymerase partnering with TarQ.' });
  drawEnzyme(layerEnz, 'tarQ',    618, 307, { role: 'polymerase',membrane: true, w: 50, reaction: '2-TM essential TA polymerase partner acting with TarP.' });
  drawEnzyme(layerEnz, 'tacF',    680, 307, { role: 'polymerase',membrane: true, w: 54, reaction: '14-TM flippase exporting phosphocholine-decorated TA polymers.' });

  // LCP cluster (extracellular catalytic domains above membrane + TM stems)
  drawEnzyme(layerEnz, 'lytR',  754, 307, { role: 'lcp', membrane: true, w: 50, reaction: 'Primary bitopic LCP ligase transferring TA polymer onto PG MurNAc C6-OH.' });
  drawEnzyme(layerEnz, 'psr',   810, 307, { role: 'lcp', membrane: true, w: 46, reaction: 'Redundant bitopic LCP ligase transferring WTA/CPS onto PG MurNAc.' });
  drawEnzyme(layerEnz, 'cps2A', 868, 307, { role: 'lcp', membrane: true, w: 56, reaction: '3-TM LCP ligase (primary for CPS, redundant for WTA); synthetically lethal with walK.' });
  drawArrow(layerArrows, 754, 280, 646, 138, { color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 754,280 Q 676,208 646,138' });
  drawArrow(layerArrows, 810, 280, 650, 140, { dashed: true, color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 810,280 Q 702,216 650,140' });

  // Und-P Recycling Cluster
  drawEnzyme(layerEnz, 'uppP', 948,  307, { role: 'recycle', membrane: true, w: 52, reaction: 'Und-PP phosphatase dephosphorylating Und-PP to Und-P.' });
  drawEnzyme(layerEnz, 'pgpB', 1006, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'PAP2-family Und-PP phosphatase redundant with UppP.' });
  drawEnzyme(layerEnz, 'uptA', 1064, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DedA-family Und-P flippase returning Und-P to the cytoplasmic leaflet.' });
  drawEnzyme(layerEnz, 'popT', 1122, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DUF368 Und-P flippase redundant with UptA.' });

  // PG Und-P Competition Membrane Enzymes
  drawEnzyme(layerEnz, 'mraY', 1200, 307, { role: 'pg', membrane: true, w: 54, reaction: '10-TM Lipid I synthase competing for the shared Und-P carrier pool.' });
  drawEnzyme(layerEnz, 'murJ', 1264, 307, { role: 'pg', membrane: true, w: 54, reaction: '14-TM Lipid II flippase competing with TacF/Cps2J via Und-P flux.' });

  // Und-PP release & recycling arrows
  drawArrow(layerArrows, 868, 282, 948, 282, { dashed: true, color: '#6c4996', marker: 'pw-arrow', curve: 'M 868,282 Q 908,248 948,282' });
  textEl(908, 256, 'Und-PP', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#482e66' }, bg);
  drawArrow(layerArrows, 1085, 336, 1085, 382, { color: '#6c4996', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'Und-P', 1085, 396, 'Und-P', 56, 20);
  drawArrow(layerArrows, 1057, 396, 426, 366, {
    dashed: true, color: '#6c4996', marker: 'pw-arrow',
    curve: 'M 1057,396 Q 890,362 456,366',
  });
  drawArrow(layerArrows, 1113, 396, 1185, 336, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- CYTOPLASMIC PRECURSORS & INNER-LEAFLET ASSEMBLY ----

  // 1. Choline -> CDP-Choline
  textEl(96, 376, 'Choline', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawArrow(layerArrows, 106, 336, 98, 364, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'licA', 96, 408, { role: 'precursor', w: 54, reaction: 'Choline kinase phosphorylating imported choline to PCho.' });
  drawArrow(layerArrows, 96, 382, 96, 396, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'licC', 96, 466, { role: 'precursor', w: 54, reaction: 'CTP:phosphocholine cytidylyltransferase synthesizing CDP-choline.' });
  drawArrow(layerArrows, 96, 420, 96, 454, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'CDP-Cho', 96, 514, 'PCho', 66, 20);
  drawArrow(layerArrows, 96, 478, 96, 504, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 96, 524, 690, 574, {
    color: '#a84e24', marker: 'pw-arrow-pg',
    curve: 'M 96,524 L 96,658 L 719,658 L 719,586',
  });

  // 2. D-Ala -> DltC -> DltB/X
  drawPill(layerGlycans, 'D-Ala', 170, 488, 'D-Ala', 48, 20);
  drawEnzyme(layerEnz, 'dltA', 170, 440, { role: 'dlt', w: 54, reaction: 'D-alanine--D-alanyl carrier protein ligase adenylating D-Ala onto DltC.' });
  drawEnzyme(layerEnz, 'dltC', 170, 390, { role: 'dlt', w: 54, reaction: 'Cytoplasmic carrier protein shuttling D-Ala to DltB.' });
  drawArrow(layerArrows, 170, 478, 170, 452, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 170, 428, 170, 402, { color: '#8f6814', marker: 'pw-arrow' });
  drawArrow(layerArrows, 170, 378, 170, 336, { color: '#8f6814', marker: 'pw-arrow' });

  // 3. PgcA -> GalU -> UDP-Glc -> LafA / CpoA -> Glc-DAG
  drawEnzyme(layerEnz, 'pgcA', 226, 616, { role: 'precursor', w: 58, reaction: 'Phosphoglucomutase interconverting Glc-6-P and Glc-1-P.' });
  drawEnzyme(layerEnz, 'galU', 226, 560, { role: 'precursor', w: 58, reaction: 'UTP:glucose-1-phosphate uridylyltransferase synthesizing UDP-Glc.' });
  drawArrow(layerArrows, 226, 604, 226, 572, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'UDP-Glc', 226, 512, 'metabolite', 66, 20);
  drawArrow(layerArrows, 226, 548, 226, 522, { color: '#2c6aa0', marker: 'pw-arrow' });

  drawEnzyme(layerEnz, 'lafA', 282, 444, { role: 'lta', w: 54, reaction: '1,2-DAG 3-glucosyltransferase synthesizing the Glc-DAG anchor for LTA.' });
  drawEnzyme(layerEnz, 'cpoA', 214, 444, { role: 'lta', w: 54, reaction: 'Galactosylglucosyldiacylglycerol synthase converting Glc-DAG to Gal-Glc-DAG.' });
  drawArrow(layerArrows, 240, 502, 276, 456, { color: '#247a56', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 255, 444, 241, 444, { color: '#247a56', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 282, 432, 282, 336, { color: '#247a56', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 214, 432, 146, 270, { dashed: true, color: '#557322', marker: 'pw-arrow', curve: 'M 214,432 Q 186,356 146,270' });

  // 4. UDP-GlcNAc -> AatA -> AatB_TA -> UDP-AATGal
  textEl(356, 376, 'UDP-GlcNAc', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawArrow(layerArrows, 356, 366, 356, 336, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'aatB_TA', 356, 424, { role: 'precursor', w: 66, reaction: 'PLP-dependent aminotransferase completing UDP-AATGal synthesis.' });
  drawArrow(layerArrows, 356, 336, 356, 412, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'UDP-AATGal', 356, 474, 'metabolite', 78, 20);
  drawArrow(layerArrows, 356, 436, 356, 464, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 388, 464, 426, 336, { color: '#175a66', marker: 'pw-arrow-teal' });

  // 5. Inner-Leaflet SNFG Repeating Unit Assembly Frame (x = 434 .. 846, y = 410 .. 588)
  el('rect', {
    x: 422, y: 396, width: 420, height: 204, rx: 10,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#1d6c7a', 'stroke-width': 1.4,
  }, bg);
  textEl(632, 412, 'CYTOPLASMIC REPEAT-UNIT ASSEMBLY ON Und-P', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#144c57',
  }, bg);
  textEl(632, 425, 'AATGal–Glc–Rib-ol-5P–GalNAc(PCho)–GalNAc(PCho)', {
    'text-anchor': 'middle', class: 'pw-micro-note', fill: '#144c57',
  }, bg);

  // Repeating unit chain at y = 486
  const ruY = 486;
  drawPill(layerGlycans, 'Und-PP', 462, ruY, 'Und-PP', 56, 20);
  el('line', { x1: 490, y1: ruY, x2: 512, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'AATGal', 528, ruY, 9);
  el('line', { x1: 545, y1: ruY, x2: 572, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'Glc', 581, ruY, 9);
  el('line', { x1: 590, y1: ruY, x2: 618, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawPill(layerGlycans, 'Rib-ol-5P', 650, ruY, 'Rib-ol-5P', 64, 20);
  el('line', { x1: 682, y1: ruY, x2: 710, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'GalNAc', 719, ruY, 9);
  el('line', { x1: 728, y1: ruY, x2: 774, y2: ruY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'GalNAc', 783, ruY, 9);

  // PCho branches below the two GalNAc squares
  el('line', { x1: 719, y1: ruY + 9, x2: 719, y2: ruY + 26, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 719, ruY + 35, 'PCho', 44, 18);
  el('line', { x1: 783, y1: ruY + 9, x2: 783, y2: ruY + 26, stroke: '#a84e24', 'stroke-width': 1.4 }, layerGlycans);
  drawPill(layerGlycans, 'PCho', 783, ruY + 35, 'PCho', 44, 18);

  // Transferase pills positioned neatly above/below their sugar additions
  drawArrow(layerArrows, 426, 336, 514, 474, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 496, 336, 574, 474, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawEnzyme(layerEnz, 'licD3',   650, 446, { role: 'gt', w: 54, reaction: 'Ribitol-5-phosphate transferase incorporating Rib-ol-5P from CDP-ribitol.' });
  drawEnzyme(layerEnz, 'spr1223', 719, 446, { role: 'gt', w: 62, reaction: 'lic3-cluster GT2 glycosyltransferase in TA GalNAc assembly.' });
  drawEnzyme(layerEnz, 'spr1224', 790, 446, { role: 'gt', w: 62, reaction: 'lic3-cluster GT4 glycosyltransferase in TA GalNAc assembly.' });
  drawEnzyme(layerEnz, 'licD1',   719, 572, { role: 'gt', w: 54, reaction: 'Phosphocholine transferase attaching PCho onto the first GalNAc.' });
  drawEnzyme(layerEnz, 'licD2',   783, 572, { role: 'gt', w: 54, reaction: 'Phosphocholine transferase attaching PCho onto the second GalNAc.' });
  drawArrow(layerArrows, 650, 458, 650, 474, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 719, 458, 719, 474, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 783, 458, 783, 474, { color: '#175a66', marker: 'pw-arrow-teal' });
  drawArrow(layerArrows, 719, 560, 719, 531, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 783, 560, 783, 531, { color: '#a84e24', marker: 'pw-arrow-pg' });

  // Completed repeat unit -> TarP / TarQ polymerase
  drawArrow(layerArrows, 815, 486, 588, 336, {
    color: '#175a66', marker: 'pw-arrow-teal',
    curve: 'M 815,486 Q 890,374 605,336',
  });

  // 6. TarJ -> TarI (CDP-Ribitol synthesis)
  textEl(428, 636, 'Ribulose-5-P', { 'text-anchor': 'middle', class: 'pw-met-tag' }, bg);
  drawEnzyme(layerEnz, 'tarJ', 514, 632, { role: 'precursor', w: 54, reaction: 'NADPH-dependent reductase converting D-ribulose-5-P to D-ribitol-5-P.' });
  drawEnzyme(layerEnz, 'tarI', 592, 632, { role: 'precursor', w: 54, reaction: 'Cytidylyltransferase activating ribitol-5-P with CTP into CDP-ribitol.' });
  drawPill(layerGlycans, 'CDP-Ribitol', 682, 632, 'Rib-ol-5P', 78, 20);
  drawArrow(layerArrows, 466, 632, 485, 632, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 542, 632, 563, 632, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 620, 632, 642, 632, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawArrow(layerArrows, 682, 620, 660, 456, {
    dashed: true, color: '#175a66', marker: 'pw-arrow-teal',
    curve: 'M 682,620 Q 674,540 660,456',
  });

  // 7. PG Lipid II Branch (MurG beneath MraY) & Bottom Integration Strip
  drawEnzyme(layerEnz, 'murG', 1200, 396, { role: 'pg', w: 56, reaction: 'Inner-leaflet glycosyltransferase converting Und-PP-MurNAc-pentapeptide (Lipid I) to Lipid II.' });
  drawArrow(layerArrows, 1200, 336, 1200, 382, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 1228, 396, 1264, 336, { color: '#a84e24', marker: 'pw-arrow-pg' });
  textEl(1248, 382, 'Lipid II', { 'text-anchor': 'middle', class: 'pw-micro-note', fill: '#733112' }, bg);

  // Bottom Integration Strip (y = 674 .. 774)
  el('rect', {
    x: 26, y: 672, width: 1266, height: 100, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#8a929c', 'stroke-width': 1.2, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(42, 691, 'PG SYNTHESIS, CARRIER COMPETITION & CELL-DIVISION COUPLING', { class: 'pw-box-title', fill: '#1c2229' }, bg);

  // Sub-block A: Und-P competition
  textEl(42, 712, '1. Shared Und-P Carrier Pool:', { class: 'pw-int-k', fill: '#482e66' }, bg);
  textEl(42, 729, 'Spr1655 / TarPQ / TacF (TA) & Cps2E / Cps2JH (CPS) compete with MraY / MurG / MurJ (PG Lipid II).', { class: 'pw-int-v' }, bg);
  textEl(42, 745, 'Recycled by UppP / PgpB (Und-PP → Und-P) and flipped back by UptA / PopT.', { class: 'pw-int-v' }, bg);

  // Sub-block B: LCP & WalRK
  el('line', { x1: 635, y1: 682, x2: 635, y2: 762, stroke: '#e2ddd2', 'stroke-width': 1.2 }, bg);
  textEl(652, 712, '2. LCP Ligases & WalRK Homeostasis:', { class: 'pw-int-k', fill: '#7d3a12' }, bg);
  textEl(652, 729, 'LytR (primary WTA), Psr, and Cps2A attach polymers onto MurNAc C6-OH.', { class: 'pw-int-v' }, bg);
  drawEnzyme(layerEnz, 'walK', 700, 750, { role: 'divisome', w: 56, h: 22, reaction: 'WalRK two-component sensor kinase; Δcps2A ΔwalK is synthetically lethal in D39.' });
  richTextEl(736, 754, ['← synthetic lethality with ', { em: 'cps2A' }, '; coordinates FtsW–PBP2x & RodA–PBP2b wall growth'], { class: 'pw-int-v' }, bg);
  drawArrow(layerArrows, 1082, 750, 886, 336, {
    dashed: true, color: '#225d94', marker: 'pw-arrow-div',
    curve: 'M 1082,750 Q 1082,530 886,336',
  });
}

// ============================================================================
// SUB-VIEW 2: SEROTYPE 2 CAPSULE (CPS)
// ============================================================================
function drawCapsuleView(svg, byGene, helpers) {
  const bg = drawCompartmentShell(svg, {
    exoLabel: 'EXTRACELLULAR / SEROTYPE 2 CAPSULE & PEPTIDOGLYCAN WALL',
  });
  const drawEnzyme = makeEnzymeBinder(svg, byGene, helpers);

  const layerArrows = el('g', { class: 'pw-arrows' }, svg);
  const layerGlycans = el('g', { class: 'pw-glycans' }, svg);
  const layerEnz = el('g', { class: 'pw-enzymes' }, svg);

  // Capsule polysaccharide halo across top extracellular space
  el('path', {
    d: 'M 420,98 Q 680,14 960,98 Z',
    fill: '#f2e1f4', opacity: 0.72,
  }, bg);
  textEl(26, 44, 'SEROTYPE 2 CAPSULAR POLYSACCHARIDE', {
    class: 'pw-zone-h', fill: '#532352',
  }, bg);
  textEl(26, 59, '[→4)-β-D-Glcp-(1→3)-[α-D-GlcpA-(1→6)-α-D-Glcp-(1→2)]-α-L-Rhap-(1→3)-α-L-Rhap-(1→3)-β-L-Rhap-(1→]n', {
    class: 'pw-micro-note', fill: '#532352',
  }, bg);

  // PG Strand
  drawPgStrand(bg, 456, 134, 15);

  // Mature Serotype 2 Hexasaccharide attached to PG MurNAc C6-OH at x = 624, y = 134
  const matY = 82;
  el('path', { d: 'M 624,124 L 624,82 L 854,82', fill: 'none', stroke: '#532352', 'stroke-width': 1.8 }, layerGlycans);
  textEl(602, 108, 'C6-OH', { 'text-anchor': 'end', class: 'pw-bond-tag', fill: '#7d3a12' }, bg);

  // Backbone: Glc ->(b1->4) Rha ->(a1->3) Rha ->(a1->3) Rha
  drawSnfg(layerGlycans, 'Glc', 640, matY, 8.5);
  textEl(666, matY - 6, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 694, matY, 9);
  textEl(722, matY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 750, matY, 9);
  textEl(778, matY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 806, matY, 9);
  textEl(864, matY + 3, ']n', { class: 'pw-bond-tag' }, bg);

  // Branch: α1->2 D-Glc -> α1->6 D-GlcA
  el('line', { x1: 806, y1: 72, x2: 806, y2: 46, stroke: '#532352', 'stroke-width': 1.6 }, layerGlycans);
  textEl(824, 62, 'α1→2', { 'text-anchor': 'start', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Glc', 806, 46, 8.5);
  el('line', { x1: 815, y1: 46, x2: 856, y2: 46, stroke: '#532352', 'stroke-width': 1.6 }, layerGlycans);
  textEl(836, 39, 'α1→6', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'GlcA', 868, 46, 8.5);

  // ---- PG Strand Synthesis Box (top right wall) ----
  el('rect', {
    x: 1030, y: 172, width: 262, height: 92, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.86',
    stroke: '#a84e24', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(1161, 189, 'PG STRAND SYNTHESIS (MurNAc DONOR)', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#733112',
  }, bg);
  drawEnzyme(layerEnz, 'ftsW', 1074, 214, { role: 'pg', w: 54, reaction: 'Septal SEDS glycosyltransferase supplying nascent PG strands.' });
  drawEnzyme(layerEnz, 'pbp2x', 1138, 214, { role: 'pg', w: 58, reaction: 'Septal class B transpeptidase partnering with FtsW.' });
  drawEnzyme(layerEnz, 'pbp1a', 1222, 214, { role: 'pg', w: 62, reaction: 'Class A bifunctional GT/TPase assembling nascent PG.' });
  drawEnzyme(layerEnz, 'rodA', 1106, 246, { role: 'pg', w: 54, reaction: 'Peripheral SEDS glycosyltransferase partnering with PBP2b.' });
  drawEnzyme(layerEnz, 'pbp2b', 1172, 246, { role: 'pg', w: 58, reaction: 'Peripheral class B transpeptidase providing MurNAc acceptors.' });
  drawArrow(layerArrows, 1086, 172, 1044, 146, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- Extracytoplasmic Export, Polymerization & LCP Ligation ----
  drawPill(layerGlycans, 'Und-PP–[CPS]', 518, 242, 'Und-PP', 90, 20);
  drawArrow(layerArrows, 535, 282, 526, 254, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 565, 242, 608, 282, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawPill(layerGlycans, 'Und-PP–[CPS]n', 625, 224, 'Und-PP', 94, 20);
  drawArrow(layerArrows, 610, 282, 622, 236, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 668, 236, 688, 282, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  // Cps2C extracellular PCP-2b loop modulating Cps2H polymerase
  drawArrow(layerArrows, 882, 282, 628, 282, {
    dashed: true, color: '#6d3a96', marker: 'pw-arrow-cps',
    curve: 'M 882,282 Q 768,246 628,282',
  });
  textEl(776, 260, 'chain-length regulation', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#4a2369' }, bg);

  // ---- Membrane-Spanning Proteins (y = 307) ----
  drawEnzyme(layerEnz, 'cps2E', 226, 307, { role: 'cps', membrane: true, w: 60, reaction: 'Initiating transferase (WchA) loading Glc-1-P onto Und-P (step 1).' });
  drawEnzyme(layerEnz, 'cps2J', 535, 307, { role: 'cps', membrane: true, w: 58, reaction: '14-TM Wzx flippase exporting Und-PP-linked hexasaccharide repeat units.' });
  drawEnzyme(layerEnz, 'cps2H', 610, 307, { role: 'cps', membrane: true, w: 58, reaction: '11-TM Wzy polymerase elongating flipped serotype 2 capsule repeats.' });
  drawEnzyme(layerEnz, 'cps2A', 690, 307, { role: 'lcp', membrane: true, w: 58, reaction: 'Primary capsule LCP ligase transferring CPS from Und-PP onto PG MurNAc C6-OH.' });
  drawEnzyme(layerEnz, 'lytR',  754, 307, { role: 'lcp', membrane: true, w: 52, reaction: 'Redundant LCP ligase capable of attaching CPS/WTA to MurNAc.' });
  drawEnzyme(layerEnz, 'psr',   810, 307, { role: 'lcp', membrane: true, w: 48, reaction: 'Redundant LCP ligase acting alongside Cps2A and LytR.' });
  drawEnzyme(layerEnz, 'cps2C', 882, 307, { role: 'cps_reg', membrane: true, w: 58, reaction: '2-TM PCP-2b co-polymerase scaffolding Cps2D at midcell and coupling capsule export to division.' });

  // LCP transfer to PG MurNAc C6-OH
  drawArrow(layerArrows, 690, 280, 628, 138, { color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 690,280 Q 652,208 628,138' });
  drawArrow(layerArrows, 754, 280, 634, 140, { dashed: true, color: '#b85d27', marker: 'pw-arrow-pg', curve: 'M 754,280 Q 705,215 634,140' });

  // Und-P Recycling Cluster
  drawEnzyme(layerEnz, 'uppP', 954,  307, { role: 'recycle', membrane: true, w: 52, reaction: 'Und-PP phosphatase dephosphorylating Und-PP to Und-P.' });
  drawEnzyme(layerEnz, 'pgpB', 1012, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'PAP2-family Und-PP phosphatase redundant with UppP.' });
  drawEnzyme(layerEnz, 'uptA', 1070, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DedA-family Und-P flippase returning Und-P to inner leaflet.' });
  drawEnzyme(layerEnz, 'popT', 1128, 307, { role: 'recycle', membrane: true, w: 52, reaction: 'DUF368 Und-P flippase redundant with UptA.' });

  // PG Und-P Competition Membrane Enzymes
  drawEnzyme(layerEnz, 'mraY', 1200, 307, { role: 'pg', membrane: true, w: 54, reaction: '10-TM Lipid I synthase competing for the shared Und-P carrier pool.' });
  drawEnzyme(layerEnz, 'murJ', 1264, 307, { role: 'pg', membrane: true, w: 54, reaction: '14-TM Lipid II flippase coordinated with midcell Cps2C–Cps2D–Cps2B.' });

  // Und-PP release & recycling arrows
  drawArrow(layerArrows, 810, 282, 954, 282, { dashed: true, color: '#6c4996', marker: 'pw-arrow', curve: 'M 810,282 Q 882,244 954,282' });
  textEl(882, 250, 'Und-PP', { 'text-anchor': 'middle', class: 'pw-bond-tag', fill: '#482e66' }, bg);
  drawArrow(layerArrows, 1096, 336, 1096, 378, { color: '#6c4996', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'Und-P', 1096, 392, 'Und-P', 56, 20);
  drawArrow(layerArrows, 1068, 392, 256, 360, {
    dashed: true, color: '#6c4996', marker: 'pw-arrow',
    curve: 'M 1068,392 Q 660,348 256,360',
  });
  drawArrow(layerArrows, 1124, 392, 1185, 336, { dashed: true, color: '#a84e24', marker: 'pw-arrow-pg' });

  // MurG beneath MraY
  drawEnzyme(layerEnz, 'murG', 1200, 392, { role: 'pg', w: 56, reaction: 'Lipid II glycosyltransferase competing via Und-P flux.' });
  drawArrow(layerArrows, 1200, 336, 1200, 378, { color: '#a84e24', marker: 'pw-arrow-pg' });
  drawArrow(layerArrows, 1228, 392, 1264, 336, { color: '#a84e24', marker: 'pw-arrow-pg' });

  // ---- CYTOPLASMIC PRECURSORS ----
  // PgcA -> Glc-1-P -> GalU -> UDP-Glc -> Cps2K -> UDP-GlcA
  drawEnzyme(layerEnz, 'pgcA', 76, 560, { role: 'precursor', w: 58, reaction: 'Phosphoglucomutase converting Glc-6-P to Glc-1-P.' });
  drawPill(layerGlycans, 'Glc-1-P', 158, 560, 'metabolite', 62, 20);
  drawArrow(layerArrows, 106, 560, 125, 560, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawEnzyme(layerEnz, 'galU', 158, 504, { role: 'precursor', w: 58, reaction: 'UTP:glucose-1-phosphate uridylyltransferase synthesizing UDP-Glc.' });
  drawArrow(layerArrows, 158, 550, 158, 516, { color: '#2c6aa0', marker: 'pw-arrow' });
  drawPill(layerGlycans, 'UDP-Glc', 158, 446, 'metabolite', 66, 20);
  drawArrow(layerArrows, 158, 492, 158, 456, { color: '#2c6aa0', marker: 'pw-arrow' });

  // Cps2K: UDP-Glc -> UDP-GlcA
  drawEnzyme(layerEnz, 'cps2K', 66, 446, { role: 'cps', w: 58, reaction: 'UDP-glucose 6-dehydrogenase (Ugd) oxidizing UDP-Glc to UDP-GlcA.' });
  drawArrow(layerArrows, 124, 446, 96, 446, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawPill(layerGlycans, 'UDP-GlcA', 66, 392, 'metabolite', 70, 20);
  drawArrow(layerArrows, 66, 434, 66, 402, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 102, 392, 586, 422, {
    dashed: true, color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 102,388 L 102,374 L 586,374 L 586,422',
  });

  // UDP-Glc feeds Cps2E and Cps2G
  drawArrow(layerArrows, 174, 436, 214, 336, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 192, 446, 504, 422, {
    dashed: true, color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 192,446 L 204,446 L 204,386 L 504,386 L 504,422',
  });

  // dTDP-L-Rha pathway: Glc-1-P -> Cps2L (RfbA) -> Cps2N (RfbB) -> Cps2M (RfbC) -> Cps2O (RfbD) -> dTDP-L-Rha
  el('rect', {
    x: 40, y: 598, width: 526, height: 64, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#7b3c79', 'stroke-width': 1.2,
  }, bg);
  textEl(54, 615, 'dTDP-L-RHAMNOSE PRECURSOR PATHWAY (RfbA / RfbB / RfbC / RfbD)', {
    class: 'pw-box-title', fill: '#532352',
  }, bg);
  drawEnzyme(layerEnz, 'cps2L', 94,  640, { role: 'cps', w: 66, sub: 'RfbA', reaction: 'Glc-1-P thymidylyltransferase (step 1 of dTDP-L-Rha synthesis).' });
  drawEnzyme(layerEnz, 'cps2N', 194, 640, { role: 'cps', w: 66, sub: 'RfbB', reaction: 'dTDP-glucose 4,6-dehydratase (step 2 of dTDP-L-Rha synthesis).' });
  drawEnzyme(layerEnz, 'cps2M', 294, 640, { role: 'cps', w: 66, sub: 'RfbC', reaction: 'dTDP-4-dehydrorhamnose 3,5-epimerase (step 3).' });
  drawEnzyme(layerEnz, 'cps2O', 394, 640, { role: 'cps', w: 66, sub: 'RfbD', reaction: 'dTDP-4-dehydrorhamnose reductase (step 4).' });
  drawPill(layerGlycans, 'dTDP-L-Rha', 504, 640, 'metabolite', 80, 20);
  drawArrow(layerArrows, 158, 570, 60, 640, {
    color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 158,570 L 158,588 L 48,588 L 48,640 L 60,640',
  });
  drawArrow(layerArrows, 128, 640, 160, 640, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 228, 640, 260, 640, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 328, 640, 360, 640, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 428, 640, 464, 640, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 504, 628, 504, 528, {
    dashed: true, color: '#00A651', marker: 'pw-arrow-teal',
  });

  // ---- Inner-Leaflet Hexasaccharide Assembly Frame (x = 216 .. 648, y = 398 .. 576) ----
  el('rect', {
    x: 214, y: 398, width: 448, height: 184, rx: 10,
    fill: '#ffffff', 'fill-opacity': '0.92',
    stroke: '#7b3c79', 'stroke-width': 1.4,
  }, bg);
  textEl(438, 416, 'INNER-LEAFLET HEXASACCHARIDE ASSEMBLY ON Und-P', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#532352',
  }, bg);

  // Completed repeat unit SNFG schematic at y = 516
  const cpsY = 516;
  drawPill(layerGlycans, 'Und-PP', 252, cpsY, 'Und-PP', 56, 20);
  el('line', { x1: 280, y1: cpsY, x2: 304, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  drawSnfg(layerGlycans, 'Glc', 313, cpsY, 8.5);
  el('line', { x1: 322, y1: cpsY, x2: 366, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(344, cpsY - 6, 'β1→4', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 376, cpsY, 9);
  el('line', { x1: 386, y1: cpsY, x2: 430, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(408, cpsY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 440, cpsY, 9);
  el('line', { x1: 450, y1: cpsY, x2: 494, y2: cpsY, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(472, cpsY - 6, 'α1→3', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Rha', 504, cpsY, 9);

  // Branch above terminal Rha (x = 504)
  el('line', { x1: 504, y1: cpsY - 10, x2: 504, y2: cpsY - 38, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(524, cpsY - 22, 'α1→2', { 'text-anchor': 'start', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'Glc', 504, cpsY - 46, 8.5);
  el('line', { x1: 513, y1: cpsY - 46, x2: 562, y2: cpsY - 46, stroke: '#111', 'stroke-width': 1.5 }, layerGlycans);
  textEl(538, cpsY - 53, 'α1→6', { 'text-anchor': 'middle', class: 'pw-bond-tag' }, bg);
  drawSnfg(layerGlycans, 'GlcA', 574, cpsY - 46, 8.5);

  // Enzyme pills for steps 1..5 cleanly aligned above
  drawArrow(layerArrows, 226, 336, 310, 504, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawEnzyme(layerEnz, 'cps2T', 350, 442, { role: 'cps', w: 58, reaction: 'β-1,4-rhamnosyltransferase (WchF) adding the 2nd sugar (1st L-Rha) onto Und-PP-Glc.' });
  drawEnzyme(layerEnz, 'cps2F', 426, 442, { role: 'cps', w: 58, reaction: 'Processive α-1,3-rhamnosyltransferase adding BOTH α1→3 L-Rha residues (3rd & 4th sugars).' });
  drawEnzyme(layerEnz, 'cps2G', 504, 434, { role: 'cps', w: 58, reaction: 'α-1,2-glucosyltransferase adding the 5th sugar (branch D-Glc).' });
  drawEnzyme(layerEnz, 'cps2I', 586, 434, { role: 'cps', w: 56, reaction: 'α-1,6-glucuronosyltransferase adding the 6th terminal sugar (D-GlcA).' });

  drawArrow(layerArrows, 354, 454, 374, 504, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 430, 454, 440, 504, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 444, 454, 496, 504, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 504, 446, 504, 460, { color: '#7b3c79', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 582, 446, 576, 460, { color: '#7b3c79', marker: 'pw-arrow-cps' });

  // Export arrow up to Cps2J (Wzx)
  drawArrow(layerArrows, 608, 498, 540, 336, {
    color: '#7b3c79', marker: 'pw-arrow-cps',
    curve: 'M 608,498 Q 642,412 544,336',
  });

  // Note on cps2P exclusion inside assembly box (left-aligned to stay clear of dTDP-L-Rha feed at x=504)
  richTextEl(226, 568, ['Note: ', { em: 'cps2P' }, ' (SPD_0327) is a non-functional ', { em: 'glf' }, ' pseudogene remnant.'], {
    'text-anchor': 'start', class: 'pw-micro-note',
  }, bg);

  // ---- Midcell Cps2C–Cps2D–Cps2B Hub & Divisome Coupling (x = 700 .. 1130, y = 398 .. 620) ----
  el('rect', {
    x: 690, y: 398, width: 416, height: 222, rx: 10,
    fill: '#ffffff', 'fill-opacity': '0.92',
    stroke: '#225d94', 'stroke-width': 1.3, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(898, 416, 'MIDCELL Cps2C–Cps2D–Cps2B HUB & DIVISOME COUPLING', {
    'text-anchor': 'middle', class: 'pw-box-title', fill: '#174066',
  }, bg);

  drawEnzyme(layerEnz, 'cps2D', 882, 446, { role: 'cps_reg', w: 62, reaction: 'BY-kinase activated by Cps2C to coordinate capsule polymerization at midcell.' });
  drawEnzyme(layerEnz, 'cps2B', 964, 446, { role: 'cps_reg', w: 62, reaction: 'PHP-family tyrosine phosphatase cycling Cps2D phosphorylation.' });
  drawArrow(layerArrows, 882, 336, 882, 434, { color: '#6d3a96', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 933, 446, 914, 446, { color: '#6d3a96', marker: 'pw-arrow-cps' });
  drawArrow(layerArrows, 914, 452, 933, 452, { color: '#6d3a96', marker: 'pw-arrow-cps' });

  // Divisome coupling nodes: FtsZ, MapZ, StkP, WalK
  drawEnzyme(layerEnz, 'ftsZ', 760, 520, { role: 'divisome', w: 58, reaction: 'Tubulin-like GTPase forming the midcell Z-ring; co-localizes with Cps2BCD.' });
  drawEnzyme(layerEnz, 'mapZ', 846, 520, { role: 'divisome', w: 58, reaction: 'Equatorial positioning protein guiding FtsZ ring placement and midcell CPS hub.' });
  drawEnzyme(layerEnz, 'stkP', 932, 520, { role: 'divisome', w: 58, reaction: 'Ser/Thr kinase coordinating septal PG synthesis with midcell morphogenesis.' });
  drawEnzyme(layerEnz, 'walK', 1024, 520, { role: 'divisome', w: 58, reaction: 'WalRK sensor kinase; cps2A–walK double loss is synthetically lethal in D39.' });

  drawArrow(layerArrows, 862, 458, 774, 508, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  drawArrow(layerArrows, 876, 458, 852, 508, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  drawArrow(layerArrows, 896, 458, 926, 508, { dashed: true, color: '#225d94', marker: 'pw-arrow-div' });
  drawArrow(layerArrows, 882, 458, 1264, 336, {
    dashed: true, color: '#225d94', marker: 'pw-arrow-div',
    curve: 'M 882,458 Q 1090,492 1264,336',
  });
  textEl(1124, 480, 'Cps2D–MurJ midcell coordination', { 'text-anchor': 'middle', class: 'pw-micro-note', fill: '#174066' }, bg);

  // Synthetic lethality arrow: cps2A <-> walK
  drawArrow(layerArrows, 690, 336, 1024, 534, {
    dashed: true, color: '#c94c38', marker: 'pw-arrow-pg',
    curve: 'M 690,336 Q 740,596 1024,534',
  });
  richTextEl(898, 594, [{ em: 'cps2A' }, '–', { em: 'walK' }, ' synthetic lethality · Cps2BCD couples CPS export to FtsZ / MapZ / StkP / MurJ'], {
    'text-anchor': 'middle', class: 'pw-micro-note', fill: '#6e1f2f',
  }, bg);

  // Bottom Integration Strip
  el('rect', {
    x: 26, y: 682, width: 1266, height: 90, rx: 9,
    fill: '#ffffff', 'fill-opacity': '0.9',
    stroke: '#8a929c', 'stroke-width': 1.2, 'stroke-dasharray': '5,4',
  }, bg);
  textEl(42, 701, 'INTEGRATION WITH PEPTIDOGLYCAN SYNTHESIS & CELL DIVISION', { class: 'pw-box-title', fill: '#1c2229' }, bg);
  textEl(42, 722, '• Und-P carrier pool: Cps2E / Cps2J / Cps2H compete with MraY / MurG / MurJ (PG) and Spr1655 / TarPQ / TacF (TA); UppP / PgpB & UptA / PopT recycle Und-P.', { class: 'pw-int-v' }, bg);
  textEl(42, 740, '• PG MurNAc attachment: Cps2A (redundant with LytR / Psr) ligates CPS onto nascent PG strands synthesized by FtsW–PBP2x, RodA–PBP2b, and PBP1a.', { class: 'pw-int-v' }, bg);
  richTextEl(42, 758, ['• Midcell coordination: Cps2C–Cps2D–Cps2B scaffolds capsule synthesis at the division septum alongside FtsZ, MapZ, StkP, and MurJ; ', { em: 'cps2A' }, ' is synthetically lethal with ', { em: 'walK' }, '.'], { class: 'pw-int-v' }, bg);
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
        <svg class="pw-svg" id="pw-svg" viewBox="0 0 1320 796" role="img" aria-label="Interactive SNFG cell-envelope pathway diagram"></svg>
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
