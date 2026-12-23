// Pneumococcal Cell Envelope Atlas.
// Data: shamlokto/pneumo-gi-db + shamlokto/dual-tnseq-explorer + shamlokto/pooled-af3-webapp,
// annotated against UniProtKB. Structures bundled from AlphaFold DB & AlphaFold 3.

import { unlockCore } from './gate.js';
import { renderEnvelopeMap, getGeneMapZone } from './map.js';
import { ASSEMBLIES, renderAssemblyPage } from './assemblies.js';
import { renderPathwaysPage } from './pathways.js';
import { renderGeneticInteractionsPage } from './gi.js';

const SEG_COL = {
  cytoplasmic: '#5b8ff9', tm: '#f0a83c', extracytoplasmic: '#4eb884', signal: '#c574d1',
};
const DOM_PALETTE = [
  '#4e9af1', '#e88b3a', '#44b887', '#c574d1', '#e05c65', '#4ec3cf', '#c4b84b', '#9882f2',
];
const DOM_LINKER = '#5d6778';
const SEG_LABEL = {
  cytoplasmic: 'cytoplasmic', tm: 'transmembrane',
  extracytoplasmic: 'extracytoplasmic', signal: 'signal peptide',
};
const CAT_ORDER = ['divisome', 'elongasome', 'PBP', 'PG_synthesis', 'PG_modification', 'hydrolase', 'teichoic_acid', 'capsule', 'gram_pos_homologs'];
const CAT_LABEL = {
  divisome: 'Divisome', elongasome: 'Elongasome', PBP: 'Penicillin-binding proteins',
  PG_synthesis: 'PG precursor & Und-P cycle', PG_modification: 'PG modification & sorting',
  hydrolase: 'PG hydrolases', teichoic_acid: 'Teichoic acid & choline',
  capsule: 'Serotype 2 capsule (cps2)',
  gram_pos_homologs: 'Gram-positive division & elongation homologs',
};
const SRC_ORDER = ['Sup-seq', 'Dual Tn-seq (strict)', 'Dual Tn-seq',
                   'Dual CRISPRi-seq (Veening)', 'RB-TnSeq', 'STRING'];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const em = (t) => esc(t || '').replace(/\*([^*]+)\*/g, '<em>$1</em>');

let DB = null, VIEW = null, CURRENT_ROUTE = null;

function clearViewer() {
  if (VIEW) {
    try { VIEW.clear(); } catch (e) {}
    VIEW = null;
  }
}

// ---------------------------------------------------------------- structures
function plddtColor(b) {
  if (b >= 90) return '#2f6fd0';
  if (b >= 70) return '#56b0e6';
  if (b >= 50) return '#f5d94e';
  return '#f08a3c';
}

async function fetchStructure(gene) {
  if (gene.pdb) {
    try {
      const r = await fetch(gene.pdb);
      if (r.ok) return { text: await r.text(), url: gene.pdb, local: true };
    } catch (e) {}
  }
  for (const v of ['v6', 'v5', 'v4']) {
    const url = `https://alphafold.ebi.ac.uk/files/AF-${gene.uniprot}-F1-model_${v}.pdb`;
    try {
      const r = await fetch(url);
      if (r.ok) return { text: await r.text(), url, local: false };
    } catch (e) {}
  }
  return null;
}

function domainColorMap(gene) {
  const map = new Map();
  let idx = 0;
  for (const d of (gene.domains || [])) {
    const key = d.id || d.name;
    if (!map.has(key)) {
      map.set(key, DOM_PALETTE[idx % DOM_PALETTE.length]);
      idx++;
    }
  }
  return map;
}

function addDomainLabels(gene, colMap, focusKey) {
  if (!VIEW) return;
  const doms = gene.domains || [];
  if (!doms.length) return;

  // Group by InterPro id so long tandem repeat arrays (>6 copies, e.g. LytB) get one clean label
  const byId = new Map();
  for (const d of doms) {
    const k = d.id || d.name;
    if (!byId.has(k)) byId.set(k, []);
    byId.get(k).push(d);
  }

  for (const [k, list] of byId.entries()) {
    if (focusKey && focusKey !== k) continue;
    const col = colMap.get(k) || DOM_PALETTE[0];
    const collapse = list.length > 5;
    const targets = collapse
      ? [{ short: `${list[0].short || list[0].name} (${list.length}×)`,
           start: Math.min(...list.map((x) => x.start)),
           end: Math.max(...list.map((x) => x.end)) }]
      : list.map((d, i) => ({
          short: list.length > 1 ? `${d.short || d.name} ${i + 1}` : (d.short || d.name),
          start: d.start,
          end: d.end,
        }));

    for (const t of targets) {
      const atoms = VIEW.selectedAtoms({ resi: `${t.start}-${t.end}`, atom: 'CA' });
      if (!atoms || !atoms.length) continue;
      let sx = 0, sy = 0, sz = 0;
      for (const a of atoms) { sx += a.x; sy += a.y; sz += a.z; }
      const n = atoms.length;
      VIEW.addLabel(t.short, {
        position: { x: sx / n, y: sy / n, z: sz / n },
        backgroundColor: col,
        fontColor: '#ffffff',
        fontSize: 11,
        backgroundOpacity: 0.88,
        borderRadius: 4,
        inFront: true,
      });
    }
  }
}

function styleViewer(gene, opts) {
  if (!VIEW) return;
  VIEW.removeAllSurfaces();
  VIEW.removeAllLabels();
  VIEW.setStyle({}, {});
  const op = opts.opacity;

  if (opts.mode === 'plddt') {
    if (opts.cartoon) VIEW.setStyle({}, { cartoon: { colorfunc: (a) => plddtColor(a.b) } });
    if (op > 0) VIEW.addSurface($3Dmol.SurfaceType.VDW,
      { opacity: op, colorfunc: (a) => plddtColor(a.b) });
  } else if (opts.mode === 'domain') {
    const doms = gene.domains || [];
    const colMap = domainColorMap(gene);
    // Base linker/unannotated color
    if (opts.cartoon) {
      VIEW.setStyle({}, { cartoon: { color: DOM_LINKER, opacity: opts.focusDomain ? 0.45 : 0.85 } });
    }
    if (op > 0 && !opts.focusDomain) {
      VIEW.addSurface($3Dmol.SurfaceType.VDW, { opacity: op * 0.35, color: DOM_LINKER });
    }
    // Paint each domain on top (narrower domains last so nested/specific domains remain visible)
    const ordered = doms.slice().sort((a, b) => (b.end - b.start) - (a.end - a.start));
    for (const d of ordered) {
      const key = d.id || d.name;
      const col = colMap.get(key) || DOM_PALETTE[0];
      const lit = !opts.focusDomain || opts.focusDomain === key;
      const sel = { resi: `${d.start}-${d.end}` };
      if (opts.cartoon) VIEW.setStyle(sel, { cartoon: { color: lit ? col : DOM_LINKER, opacity: lit ? 1 : 0.35 } });
      if (op > 0 && lit) VIEW.addSurface($3Dmol.SurfaceType.VDW, { opacity: op, color: col }, sel);
    }
    if (opts.labels) addDomainLabels(gene, colMap, opts.focusDomain);
  } else {
    for (const s of gene.segments) {
      const sel = { resi: `${s.start}-${s.end}` };
      const col = SEG_COL[s.kind] || '#8b93a3';
      if (opts.cartoon) VIEW.setStyle(sel, { cartoon: { color: col } });
      if (op > 0) VIEW.addSurface($3Dmol.SurfaceType.VDW, { opacity: op, color: col }, sel);
    }
  }
  VIEW.render();
}

async function mountViewer(root, gene) {
  const box = $('.viewer', root), status = $('.vstatus', root);
  clearViewer();
  if (typeof $3Dmol === 'undefined') { status.textContent = '3Dmol.js did not load'; return; }

  status.textContent = `loading AF-${gene.uniprot}…`;
  const got = await fetchStructure(gene);
  if (!got) { status.textContent = `no AlphaFold model found for ${gene.uniprot}`; return; }

  VIEW = $3Dmol.createViewer(box, { backgroundColor: '#151921' });
  VIEW.addModel(got.text, 'pdb');

  const opts = {
    opacity: $('.opac', root).valueAsNumber / 100,
    cartoon: $('.chk-cartoon', root).checked,
    labels: $('.chk-labels', root)?.checked ?? true,
    mode: 'segment',
    focusDomain: null,
  };
  const redraw = () => styleViewer(gene, opts);

  styleViewer(gene, opts);
  VIEW.zoomTo();
  VIEW.render();
  status.textContent = '';

  const lblWrap = $('.lbl-wrap', root);
  const syncDomainUi = () => {
    if (lblWrap) lblWrap.hidden = opts.mode !== 'domain';
    renderDomainBar(root, gene, opts, redraw);
    renderSegLegend(root, gene, opts, redraw);
  };

  $('.opac', root).oninput = (e) => { opts.opacity = e.target.valueAsNumber / 100; redraw(); };
  $('.chk-cartoon', root).onchange = (e) => { opts.cartoon = e.target.checked; redraw(); };
  $('.chk-spin', root).onchange = (e) => { VIEW.spin(e.target.checked ? 'y' : false); };
  if ($('.chk-labels', root)) {
    $('.chk-labels', root).onchange = (e) => { opts.labels = e.target.checked; redraw(); };
  }
  root.querySelectorAll('.mode').forEach((b) => {
    b.onclick = () => {
      root.querySelectorAll('.mode').forEach((o) => o.classList.toggle('on', o === b));
      opts.mode = b.dataset.mode;
      opts.focusDomain = null;
      redraw();
      syncDomainUi();
    };
  });
  syncDomainUi();
}

function renderDomainBar(root, gene, opts, redraw) {
  const bar = $('.dombar', root);
  if (!bar) return;
  if (opts.mode !== 'domain') { bar.hidden = true; return; }
  const doms = gene.domains || [];
  if (!doms.length) {
    bar.hidden = false;
    bar.innerHTML = '<div class="locdetail">No InterPro domain boundaries annotated for this protein.</div>';
    return;
  }
  const len = gene.aa_uniprot || gene.aa || 1;
  const colMap = domainColorMap(gene);
  const segs = doms.map((d) => {
    const key = d.id || d.name;
    const col = colMap.get(key) || DOM_PALETTE[0];
    const left = Math.max(0, ((d.start - 1) / len) * 100);
    const width = Math.max(2.2, ((d.end - d.start + 1) / len) * 100);
    const lit = opts.focusDomain === key;
    const dim = opts.focusDomain && !lit;
    return `<div class="dombar-seg${lit ? ' lit' : ''}${dim ? ' dim' : ''}" data-dom="${esc(key)}"
      style="left:${left.toFixed(2)}%;width:${Math.min(100 - left, width).toFixed(2)}%;background:${col}"
      title="${esc(d.name)} (${d.start}–${d.end}) — click to focus">${esc(d.short || d.name)}</div>`;
  }).join('');

  bar.hidden = false;
  bar.innerHTML = `
    <div class="dombar-head"><span>N (1)</span><span>Domain organization (click a domain to isolate in 3D)</span><span>C (${len} aa)</span></div>
    <div class="dombar-track"><div class="dombar-line"></div>${segs}</div>`;

  bar.querySelectorAll('.dombar-seg').forEach((el) => {
    el.onclick = () => {
      const k = el.dataset.dom;
      opts.focusDomain = opts.focusDomain === k ? null : k;
      redraw();
      renderDomainBar(root, gene, opts, redraw);
      renderSegLegend(root, gene, opts, redraw);
    };
  });
}

function renderSegLegend(root, gene, optsOrMode, redraw) {
  const el = $('.seglegend', root);
  const mode = typeof optsOrMode === 'string' ? optsOrMode : optsOrMode.mode;
  const opts = typeof optsOrMode === 'string' ? null : optsOrMode;
  if (mode === 'plddt') {
    el.innerHTML = [[90, 'very high (≥90)'], [70, 'confident (70–90)'],
                    [50, 'low (50–70)'], [0, 'very low (&lt;50)']]
      .map(([b, t]) => `<span><i class="sw" style="background:${plddtColor(b)}"></i>${t}</span>`)
      .join('') + '<span>pLDDT from model B-factor column.</span>';
    return;
  }
  if (mode === 'domain') {
    const doms = gene.domains || [];
    if (!doms.length) {
      el.innerHTML = '<span>No InterPro domains recorded for this entry.</span>';
      return;
    }
    const colMap = domainColorMap(gene);
    const grouped = new Map();
    for (const d of doms) {
      const k = d.id || d.name;
      if (!grouped.has(k)) grouped.set(k, { ...d, ranges: [] });
      grouped.get(k).ranges.push(`${d.start}–${d.end}`);
    }
    const hasIpn = doms.some((d) => d.source === 'InterPro-N');
    el.innerHTML = [...grouped.entries()].map(([k, d]) => {
      const col = colMap.get(k) || DOM_PALETTE[0];
      const lit = opts && opts.focusDomain === k;
      const link = d.id && d.id.startsWith('IPR')
        ? ` <a href="https://www.ebi.ac.uk/interpro/entry/InterPro/${esc(d.id)}/" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(d.id)}</a>`
        : '';
      return `<span class="dom-chip${lit ? ' lit' : ''}" data-dom="${esc(k)}">
        <i class="sw" style="background:${col}"></i>
        <strong>${esc(d.short || d.name)}</strong> (${esc(d.ranges.join(', '))})${link}
      </span>`;
    }).join('') + `<span><i class="sw" style="background:${DOM_LINKER}"></i>inter-domain / linker</span>`
      + `<span>Domains from EMBL-EBI InterPro${hasIpn ? ' (InterPro-N deep-learning prediction)' : ''}.</span>`;

    if (opts && redraw) {
      el.querySelectorAll('.dom-chip').forEach((chip) => {
        chip.onclick = () => {
          const k = chip.dataset.dom;
          opts.focusDomain = opts.focusDomain === k ? null : k;
          redraw();
          renderDomainBar(root, gene, opts, redraw);
          renderSegLegend(root, gene, opts, redraw);
        };
      });
    }
    return;
  }
  const kinds = [...new Set(gene.segments.map((s) => s.kind))];
  el.innerHTML = kinds.map((k) => {
    const rs = gene.segments.filter((s) => s.kind === k)
      .map((s) => `${s.start}–${s.end}`).join(', ');
    return `<span><i class="sw" style="background:${SEG_COL[k]}"></i>${SEG_LABEL[k]} ${rs}</span>`;
  }).join('') + '<span>Segments from UniProtKB TRANSMEM / SIGNAL features.</span>';
}

// ------------------------------------------------------------ complex page
const CPLX_COL = ['#5b8ff9', '#f0a83c', '#4eb884', '#c574d1', '#f2777a', '#6fd3e0',
                  '#c6c96b', '#b0a0ff'];
const DIM = '#3a4150';

async function mountComplexViewer(root, c) {
  const box = $('.viewer', root), status = $('.vstatus', root);
  clearViewer();
  if (typeof $3Dmol === 'undefined') { status.textContent = '3Dmol.js did not load'; return; }

  let text;
  try {
    const r = await fetch(c.pdb);
    if (!r.ok) throw new Error(String(r.status));
    text = await r.text();
  } catch (e) {
    status.textContent = `could not load ${c.pdb}`;
    return;
  }

  VIEW = $3Dmol.createViewer(box, { backgroundColor: '#151921' });
  VIEW.addModel(text, 'pdb');

  const colorOf = {};
  c.chains.forEach((d, i) => { colorOf[d.chain] = CPLX_COL[i % CPLX_COL.length]; });
  const state = { focus: null, all: false, opacity: 0.6 };

  function draw() {
    VIEW.removeAllSurfaces();
    for (const d of c.chains) {
      const lit = !state.focus || state.focus === d.chain;
      VIEW.setStyle({ chain: d.chain },
        { cartoon: { color: lit ? colorOf[d.chain] : DIM, opacity: lit ? 1 : 0.45 } });
    }
    const want = state.all ? c.chains.map((d) => d.chain)
                           : (state.focus ? [state.focus] : []);
    for (const ch of want) {
      VIEW.addSurface($3Dmol.SurfaceType.VDW,
        { opacity: state.opacity, color: colorOf[ch] }, { chain: ch });
    }
    VIEW.render();
  }

  const setFocus = (ch) => { if (state.focus !== ch) { state.focus = ch; draw(); syncList(ch); } };
  function syncList(ch) {
    root.querySelectorAll('.cxmem').forEach((el) =>
      el.classList.toggle('lit', !!ch && el.dataset.chain === ch));
  }

  draw();
  VIEW.zoomTo();
  VIEW.render();
  status.textContent = '';

  VIEW.setHoverable({}, true,
    (atom) => atom && setFocus(atom.chain),
    () => setFocus(null));
  VIEW.setClickable({}, true, (atom) => {
    const d = c.chains.find((x) => x.chain === atom.chain);
    if (d) location.hash = encodeURIComponent(d.gene);
  });

  $('.opac', root).oninput = (e) => { state.opacity = e.target.valueAsNumber / 100; draw(); };
  $('.chk-all', root).onchange = (e) => { state.all = e.target.checked; draw(); };
  $('.chk-spin', root).onchange = (e) => { VIEW.spin(e.target.checked ? 'y' : false); };

  root.querySelectorAll('.cxmem').forEach((el) => {
    el.onmouseenter = () => setFocus(el.dataset.chain);
    el.onmouseleave = () => setFocus(null);
    el.onfocus = () => setFocus(el.dataset.chain);
    el.onblur = () => setFocus(null);
  });
}

function complexEdgeTables(root, c) {
  const loci = new Set(c.member_loci);
  const rows = DB.edges.filter((e) => loci.has(e.a) && loci.has(e.b));
  const box = $('.cxetables', root);
  if (!rows.length) {
    box.innerHTML = `<p class="locdetail">None of the interaction screens recorded here report a pair
      among these components. That reflects screen coverage, not absence of interaction.</p>`;
    return;
  }
  const bySrc = new Map();
  for (const e of rows) { if (!bySrc.has(e.source)) bySrc.set(e.source, []); bySrc.get(e.source).push(e); }
  box.innerHTML = [...bySrc.entries()].map(([src, es]) => `
    <h3 class="srch">${esc(src)} <span class="n">${es.length}</span></h3>
    <table><thead><tr><th>pair</th><th>sign</th><th>score</th></tr></thead><tbody>${
      es.map((e) => `<tr>
        <td class="g"><em>${esc(DB.genes[e.a].gene)}</em> &ndash; <em>${esc(DB.genes[e.b].gene)}</em></td>
        <td class="sign-${esc(e.sign)}">${esc(e.sign || '')}</td><td>${e.score ?? ''}</td></tr>`).join('')
    }</tbody></table>`).join('');
}

function showComplex(id) {
  const c = DB.complexes[id];
  if (!c) return false;
  clearViewer();
  const frag = $('#tpl-complex').content.cloneNode(true);
  const root = frag.querySelector('.cxpage');

  $('.cxname', root).textContent = c.name;
  $('.cxaka', root).textContent = c.aka || '';
  const iptmEl = $('.cx-iptm', root);
  if (iptmEl && c.af3_result?.iptm != null) {
    iptmEl.textContent = `AF3 ipTM ${c.af3_result.iptm}`;
    iptmEl.hidden = false;
  }
  $('.cxstage-badge', root).textContent = c.stage || '';
  $('.cxdoes', root).innerHTML = em(c.does);
  $('.cxdetail', root).innerHTML = em(c.detail);
  $('.cxnote', root).innerHTML = em(c.assembly_note);

  const st = c.stoichiometry || {};
  $('.cxstoich', root).innerHTML = `<span class="srcname">stoichiometry</span> &mdash;
    <b class="${st.assumed ? 'assumed' : ''}">${esc(st.value || 'not established')}</b>${st.note ? ` <span class="locdetail">${esc(st.note)}</span>` : ''}${
      st.doi ? ` <a href="https://doi.org/${esc(st.doi)}" target="_blank" rel="noopener">${esc(st.doi)}</a>` : ''}`;

  const mdl = (c.af3_result || {}).model;
  const ifs = (mdl && mdl.interfaces) || [];
  $('.cxiface', root).innerHTML = !ifs.length ? '' : `
    <h3>Predicted chain-chain contacts (&le; 5 &Aring;)</h3>
    <p class="ifmeta">Heavy-atom residue pairs within 5 &Aring; in the AlphaFold 3 model above. This describes
      the predicted interface rather than an experimental measurement.${
      mdl.chains_predate_reference_switch ? ' ' + esc(mdl.chains_predate_reference_switch) : ''}</p>
    <table class="iftab"><thead><tr><th>pair</th><th>contacts</th><th>residue span</th></tr></thead><tbody>
    ${ifs.slice().sort((a, b) => b.residue_pairs - a.residue_pairs).map((x) => {
      const [p, q] = x.chains.split('-');
      const ra = x[p + '_residues'] || [], rb = x[q + '_residues'] || [];
      const span = (r) => r.length ? `${r[0]}–${r[r.length - 1]}` : '';
      return `<tr><td>${em('*' + x.genes[0] + '*')} <span class="ch">${esc(p)}</span> &middot;
          ${em('*' + x.genes[1] + '*')} <span class="ch">${esc(q)}</span></td>
        <td class="num">${x.residue_pairs}</td>
        <td class="num">${esc(span(ra))} &middot; ${esc(span(rb))}</td></tr>`;
    }).join('')}</tbody></table>`;

  $('.cxsrc', root).innerHTML = `after ${esc(c.source)} &middot;
    <a href="https://doi.org/${esc(c.doi)}" target="_blank" rel="noopener">${esc(c.doi)}</a>`;

  $('.cxmembers', root).innerHTML = c.chains.map((d, i) => {
    const g = DB.genes[d.locus];
    const col = CPLX_COL[i % CPLX_COL.length];
    return `<a class="cxmem" href="#${encodeURIComponent(d.gene)}" data-chain="${esc(d.chain)}">
      <i class="sw" style="background:${col}"></i>
      <span class="cxg">${esc(d.gene)}</span>
      <span class="cxl">${esc(d.locus)} &middot; ${g.aa} aa${
        d.modelled_aa ? ` <span class="mdl" title="modeled from the ${d.modelled_aa}-aa UniProt form">(modeled as ${d.modelled_aa})</span>` : ''}</span>
      ${g.ecoli && g.ecoli.name ? `<span class="cxe"><em>E. coli</em>: ${esc(g.ecoli.name)}</span>` : ''}
      <span class="cxp">${esc(d.placement)}</span>
    </a>`;
  }).join('') + (c.members_absent || []).map((n) =>
    `<span class="cxmem absent"><i class="sw"></i><span class="cxg">${esc(n)}</span>
       <span class="cxl">no page here yet</span></span>`).join('');

  const main = $('#main');
  main.innerHTML = '';
  main.appendChild(frag);
  const live = $('.cxpage', main);

  complexEdgeTables(live, c);
  mountComplexViewer(live, c);
  updateNavActive('complex', id);
  document.title = `${c.name} — Pneumococcal Cell Envelope Atlas`;
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

// ---------------------------------------------------------------- gene page
const BASIS_NOTE = {
  'published': 'stated in the cited paper',
  'shared name': 'same gene name in *E. coli*; nomenclature note, not verified orthology',
  'absent': 'no *E. coli* counterpart',
  'not established': 'correspondence not established',
};

function localizationBlock(g) {
  const t = g.topology;
  const badges = [];
  const unannot = t.call === 'not annotated';
  badges.push(`<span class="badge topo${unannot ? ' none' : ''}">${esc(t.call)}${
    t.attachment ? ` &middot; ${esc(t.attachment)}` : ''}${t.n_tm ? ` &middot; ${t.n_tm} TM` : ''}</span>`);
  if (g.septal.reported) {
    const p = g.septal.pubmed.length
      ? ' ' + g.septal.pubmed.map((id) =>
          `<a href="https://pubmed.ncbi.nlm.nih.gov/${id}/" target="_blank" rel="noopener">${id}</a>`).join(' ')
      : ' <span class="uncited" title="no citation recorded for this claim">uncited</span>';
    badges.push(`<span class="badge sept">septal / midcell${p}</span>`);
  }
  if (t.agree === false) badges.push('<span class="badge clash">sources disagree</span>');

  const rows = [];
  rows.push(`<div class="row"><span class="srcname">call</span> &mdash; ${esc(t.call)}
    <span class="src">(from ${esc(t.basis)})</span></div>`);
  rows.push(`<div class="row"><span class="srcname">UniProt features</span> &mdash; ${
    t.n_tm ? `${t.n_tm} transmembrane segment${t.n_tm > 1 ? 's' : ''}`
           : (t.from_features ? esc(t.from_features) : 'none annotated')}</div>`);
  rows.push(`<div class="row"><span class="srcname">UniProt location</span> &mdash; ${
    t.from_cc ? esc(t.from_cc) + (t.attachment ? `, ${esc(t.attachment)}` : '') : 'not annotated'}</div>`);
  rows.push(`<div class="row"><span class="srcname">GO component</span> &mdash; ${
    t.from_go ? `${esc(t.from_go)} <span class="src">(${(t.go_terms || []).join(', ')})</span>`
              : 'not annotated'}</div>`);
  if (t.sham_lab) {
    rows.push(`<div class="row"><span class="srcname">Sham lab annotation</span> &mdash; ${
      esc(t.sham_lab)} <span class="src">(${esc(t.sham_lab_raw)})</span></div>`);
  }
  if (g.uniprot_location) {
    rows.push(`<div class="row"><span class="srcname">UniProt comment</span> &mdash; ${esc(g.uniprot_location)}</div>`);
  }
  rows.push(`<div class="row"><span class="srcname">accession</span> &mdash; ${esc(g.uniprot_provenance || '')}</div>`);
  if (g.aa_mismatch) {
    rows.push(`<div class="row"><span class="srcname">length</span> &mdash; ${g.aa} aa in lab table, ${g.aa_uniprot} aa in UniProt (UniProt entry modeled).</div>`);
  }
  return { badges: badges.join(''), detail: rows.join('') };
}

function namesBlock(g) {
  const e = g.ecoli;
  const rows = [];
  if (g.aliases && g.aliases.length) {
    rows.push(`<div class="row"><span class="srcname">aliases</span> &mdash; ${
      g.aliases.map((a) => `<b>${esc(a)}</b>`).join(', ')}</div>`);
  }
  if (e) {
    const val = e.name
      ? `<b>${esc(e.name)}</b>${e.gene ? ` <span class="src">(${esc(e.gene)})</span>` : ''}`
      : '<span class="src">no counterpart</span>';
    rows.push(`<div class="row"><span class="srcname">in <em>E. coli</em></span> &mdash; ${val}${
      e.accession ? ` <span class="src">${esc(e.accession)}, ${e.ecoli_length} aa</span>` : ''}
      <span class="src">&mdash; ${em(BASIS_NOTE[e.basis] || e.basis)}${
        e.doi ? `, <a href="https://doi.org/${esc(e.doi)}" target="_blank" rel="noopener">${esc(e.doi)}</a>` : ''}</span></div>`);
    if (e.homology) {
      const good = e.homology === 'shared InterPro family';
      rows.push(`<div class="row ${good ? '' : 'caution'}"><span class="srcname">homology</span> &mdash; ${
        esc(e.homology)}${good ? ` <span class="src">${(e.shared_interpro || []).join(', ')}</span>` : ''}</div>`);
    }
    if (e.note) rows.push(`<div class="row note">${em(e.note)}</div>`);
  }
  if (g.naming_caution) {
    rows.push(`<div class="row caution caution-box"><span class="srcname">caution</span> &mdash; ${em(g.naming_caution)}</div>`);
  }
  return rows.length ? `<div class="names">${rows.join('')}</div>` : '';
}

function homologProvenanceBlock(g) {
  const hp = g.homolog_provenance;
  if (!hp) return '';
  const orgs = (hp.source_organisms || []).map((o) => `<em>${esc(o)}</em>`).join(', ');
  const sgenes = (hp.source_genes || []).map((sg) => `<em>${esc(sg)}</em>`).join(', ');
  return `<section class="card homolog-card">
    <h2>Homolog Provenance</h2>
    <div class="homolog-grid">
      ${orgs ? `<div><div class="homolog-k">Source Organisms</div><div class="homolog-v">${orgs}</div></div>` : ''}
      ${sgenes ? `<div><div class="homolog-k">Source Genes</div><div class="homolog-v">${sgenes}</div></div>` : ''}
      ${hp.conservation ? `<div><div class="homolog-k">Conservation &amp; Domains</div><div class="homolog-v">${em(hp.conservation)}</div></div>` : ''}
      ${hp.evidence ? `<div><div class="homolog-k">Functional Evidence</div><div class="homolog-v">${em(hp.evidence)}${
        hp.doi ? ` (<a href="https://doi.org/${esc(hp.doi)}" target="_blank" rel="noopener">${esc(hp.doi)}</a>)` : ''
      }</div></div>` : ''}
    </div>
  </section>`;
}

function complexBlock(g) {
  const ids = g.complexes || [];
  if (!ids.length) return '';
  const cards = ids.map((id) => {
    const c = DB.complexes[id];
    if (!c) return '';
    const others = c.member_loci.map((l) => {
      const m = DB.genes[l];
      const me = l === g.locus;
      const name = m ? m.gene : l;
      return me
        ? `<span class="cmem self"><em>${esc(name)}</em></span>`
        : `<a class="cmem" href="#${encodeURIComponent(name)}"><em>${esc(name)}</em></a>`;
    }).join('');
    const absent = (c.members_absent || []).map((n) =>
      `<span class="cmem absent" title="discussed in the review, not yet a page here">${esc(n)}</span>`).join('');
    return `<div class="cplx">
      <div class="chead"><a class="cname" href="#complex/${encodeURIComponent(c.id)}">${esc(c.name)} &rarr;</a>${
        c.aka ? `<span class="caka">${esc(c.aka)}</span>` : ''}<span class="cstage">${esc(c.stage)}</span></div>
      <div class="cmems">${others}${absent}</div>
      <p class="cdoes">${em(c.does)}</p>
      <p class="cdetail">${em(c.detail)}</p>
      <div class="csrc">after ${esc(c.source)} &middot; <a href="https://doi.org/${esc(c.doi)}" target="_blank" rel="noopener">${esc(c.doi)}</a></div>
    </div>`;
  }).join('');
  return `<section class="card"><h2>AlphaFold 3 Complexes</h2>${cards}</section>`;
}

function docInteractionsBlock(g) {
  const xs = g.interactions || [];
  if (!xs.length) return '';
  return `<section class="card"><h2>Documented Interactions</h2>
    <p class="panel-note">Reported in the literature, without an AF3 complex model above the 0.4 ipTM threshold.</p>
    ${xs.map((x) => `<div class="ixn">
      <h3>${esc(x.complex_name)}</h3>
      <div class="ipart">with ${(x.with || []).map((m) => `<a href="#${encodeURIComponent(m)}"><em>${esc(m)}</em></a>`).join(', ')}</div>
      ${x.what ? `<p>${em(x.what)}</p>` : ''}
      ${x.detail ? `<p class="idetail">${em(x.detail)}</p>` : ''}
      <div class="csrc">${esc(x.source || '')}${x.doi ? ` &middot; <a href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${esc(x.doi)}</a>` : ''}</div>
    </div>`).join('')}
  </section>`;
}

function externalBlock(g) {
  const e = g.external;
  if (!e) return '';
  const links = [`<a href="${esc(e.pneumowiki_search)}" target="_blank" rel="noopener">PneumoWiki &mdash; ${esc(g.locus)} &nearr;</a>`];
  if (e.pneumowiki_tigr4) {
    links.push(`<a href="${esc(e.pneumowiki_tigr4)}" target="_blank" rel="noopener">PneumoWiki &mdash; ${esc(e.tigr4_tag)} (TIGR4) &nearr;</a>`);
  }
  links.push(`<a href="${esc(e.pneumobrowse)}" target="_blank" rel="noopener">PneumoBrowse 2 &nearr;</a>`);
  return `<section class="card"><h2>External Databases</h2>
    <div class="extrow">${links.join('')}</div>
    <p class="locdetail">${esc(e.pneumowiki_note)} ${esc(e.pneumobrowse_note)}</p></section>`;
}

function reviewBlock(g) {
  const rs = Array.isArray(g.review_notes) ? g.review_notes : (g.review_notes ? [g.review_notes] : []);
  const live = rs.filter((r) => r && r.notes && r.notes.length);
  if (!live.length) return '';
  return `<section class="card"><h2>From the Literature</h2>${live.map((r) => `
    <div class="revsrc">
      <ul class="revlist">${r.notes.map((n) => `<li>${em(n)}</li>`).join('')}</ul>
      <div class="csrc">${esc(r.source)}, read ${esc(r.read)} &middot;
        <a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.doi)}</a></div>
    </div>`).join('')}</section>`;
}

function referenceBlock(g) {
  if (!g.refs || !g.refs.length) {
    return `<section class="card"><h2>Curated References</h2>
      <p class="locdetail">No curated primary reference attached yet for this protein. Interaction tables carry their own dataset citations.</p></section>`;
  }
  const items = g.refs.map((r) =>
    `<li><a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.label)}</a>
     &mdash; ${em(r.note)}</li>`).join('');
  return `<section class="card"><h2>Curated References</h2><ul class="reflist">${items}</ul>
    <p class="locdetail">DOIs verified via Crossref on ${esc(DB.verification?.date || '')}.</p></section>`;
}

function edgesFor(locus) {
  const out = [];
  for (const e of DB.edges) {
    if (e.a === locus) out.push({ ...e, partner: e.b, pg: e.gb });
    else if (e.b === locus) out.push({ ...e, partner: e.a, pg: e.ga });
  }
  return out;
}

function interactionTables(root, g) {
  const all = edgesFor(g.locus);
  const bySrc = new Map();
  for (const e of all) {
    if (!bySrc.has(e.source)) bySrc.set(e.source, []);
    bySrc.get(e.source).push(e);
  }
  const srcs = SRC_ORDER.filter((s) => bySrc.has(s));

  $('.tab-n', root).textContent = all.length;

  const giLink = $('.gi-crosslink', root);
  if (giLink) {
    giLink.href = `#interactions/${encodeURIComponent(g.gene)}`;
    giLink.hidden = false;
  }

  $('.srcfilter', root).innerHTML = srcs.map((s) =>
    `<button class="btn src on" type="button" data-src="${esc(s)}">${esc(s)} <span class="n">${bySrc.get(s).length}</span></button>`
  ).join('') || '<span class="locdetail">No interactions recorded for this gene.</span>';

  const host = $('.itables', root);
  const draw = () => {
    const on = new Set([...root.querySelectorAll('.src.on')].map((b) => b.dataset.src));
    host.innerHTML = srcs.filter((s) => on.has(s)).map((s) => {
      const meta = DB.sources[s] || {};
      const rows = bySrc.get(s).slice().sort((x, y) =>
        (parseFloat(y.score) || 0) - (parseFloat(x.score) || 0));
      const CAP = 40;
      const body = rows.slice(0, CAP).map((e) => {
        const known = DB.genes[e.partner];
        const canonical = known ? known.gene : (e.pg && e.pg !== e.partner ? e.pg : e.partner);
        const name = known
          ? `<a href="#${encodeURIComponent(known.gene)}"><em>${esc(canonical)}</em></a>`
          : esc(canonical);
        const asNamed = (e.pg && e.pg !== e.partner && e.pg !== canonical)
          ? ` <span class="asnamed" title="as named in ${esc(e.source)}">${esc(e.pg)}</span>`
          : '';
        return `<tr>
          <td class="g">${name}${asNamed}</td>
          <td class="src">${esc(e.partner)}</td>
          <td class="sign-${esc(e.sign)}">${esc(e.sign || '')}</td>
          <td>${e.score != null ? esc(e.score) : ''}</td>
          <td>${esc(e.validation || '')}</td>
          <td>${e.query ? `query ${esc(e.query)}${e.polarity ? `, ${esc(e.polarity)}` : ''}` : ''}</td>
        </tr>`;
      }).join('');
      const more = rows.length > CAP
        ? `<p class="more locdetail">Showing the ${CAP} highest-scoring of ${rows.length}.</p>` : '';
      return `<div class="itable">
        <h3>${esc(s)}${s === 'STRING' ? ' <span class="badge">Computational PPI</span>' : ''}</h3>
        <p class="meta">${esc(meta.kind || '')}${meta.assay ? ' &middot; ' + esc(meta.assay) : ''}${
          meta.doi ? ` &middot; <a href="https://doi.org/${esc(meta.doi)}" target="_blank" rel="noopener">${esc(meta.ref)}</a>`
                   : (meta.ref ? ' &middot; ' + esc(meta.ref) : '')}</p>
        <table><thead><tr><th>partner</th><th>locus</th><th>sign</th><th>score</th><th>validation</th><th>note</th></tr></thead>
        <tbody>${body}</tbody></table>${more}
      </div>`;
    }).join('');
  };
  root.querySelectorAll('.src').forEach((b) => {
    b.onclick = () => { b.classList.toggle('on'); draw(); };
  });
  draw();
}

function quickFactsBlock(g) {
  const f = g.quick_facts;
  if (!f) return '';
  const partners = (f.key_partners || []).map((name) => {
    const known = Object.values(DB.genes).find((x) => x.gene.toLowerCase() === name.toLowerCase());
    return known
      ? `<a class="cmem" href="#${encodeURIComponent(known.gene)}"><em>${esc(known.gene)}</em></a>`
      : `<span class="cmem"><em>${esc(name)}</em></span>`;
  }).join('');
  return `<section class="card card-facts">
    <h2>Quick Facts</h2>
    <div class="facts-grid">
      ${f.essentiality ? `<div class="fact-item"><div class="fact-k">Essentiality (D39)</div><div class="fact-v">${em(f.essentiality)}</div></div>` : ''}
      ${f.phenotype ? `<div class="fact-item"><div class="fact-k">Deletion / Depletion Phenotype</div><div class="fact-v">${em(f.phenotype)}</div></div>` : ''}
      ${partners ? `<div class="fact-item"><div class="fact-k">Key Partners</div><div class="partner-chips">${partners}</div></div>` : ''}
      ${f.clinical_note ? `<div class="fact-item"><div class="fact-k">Antibiotic / Host Relevance</div><div class="fact-v">${em(f.clinical_note)}</div></div>` : ''}
    </div>
  </section>`;
}

function showGene(locus) {
  const g = DB.genes[locus];
  if (!g) return false;
  clearViewer();

  const frag = $('#tpl-gene').content.cloneNode(true);
  const root = frag.querySelector('.gene');

  const zoneInfo = getGeneMapZone(g.gene);
  $('.bc-zone', root).textContent = zoneInfo ? zoneInfo.zone : (CAT_LABEL[g.category] || g.category);

  $('.gname', root).textContent = g.gene;
  $('.glocus', root).innerHTML = esc(g.locus) +
    ` &middot; ${g.aa} aa &middot; <a href="https://www.uniprot.org/uniprotkb/${esc(g.uniprot)}" target="_blank" rel="noopener">${esc(g.uniprot)}</a>`;

  if (zoneInfo && zoneInfo.stages.length) {
    $('.stage-chips', root).innerHTML = zoneInfo.stages.map((s) =>
      `<span class="stage-chip">${esc(s)}</span>`).join('');
  }

  $('.pname', root).innerHTML = esc(g.protein_name || g.description || '')
    + (g.name_unverified ? '<span class="unverified">name unverified</span>' : '')
    + (g.name_provenance ? `<div class="name-prov locdetail">${em(g.name_provenance)}</div>` : '');

  if (g.tldr) {
    $('.tldr-box', root).hidden = false;
    $('.tldr-text', root).innerHTML = em(g.tldr);
  }

  const loc = localizationBlock(g);
  $('.badges', root).innerHTML = `<span class="badge">${esc(CAT_LABEL[g.category] || g.category)}</span>` + loc.badges;
  $('.names-host', root).innerHTML = namesBlock(g);
  $('.facts-host', root).innerHTML = quickFactsBlock(g);
  $('.card-loc .locdetail', root).innerHTML = loc.detail;

  if (g.function) {
    $('.card-fn', root).hidden = false;
    $('.fn-body', root).innerHTML = em(g.function);
  }

  $('.complexes-host', root).innerHTML = complexBlock(g);
  $('.homolog-host', root).innerHTML = homologProvenanceBlock(g);
  $('.doc-interactions-host', root).innerHTML = docInteractionsBlock(g);
  $('.ext-host', root).innerHTML = externalBlock(g);
  $('.rev-host', root).innerHTML = reviewBlock(g);
  $('.refs-host', root).innerHTML = referenceBlock(g);

  const litCount = (g.refs?.length || 0) + (Array.isArray(g.review_notes) ? g.review_notes.length : (g.review_notes ? 1 : 0));
  $('.tab-lit-n', root).textContent = litCount;

  $('.afdb', root).href = g.afdb_entry;

  const main = $('#main');
  main.innerHTML = '';
  main.appendChild(frag);
  const live = $('.gene', main);

  renderSegLegend(live, g, 'segment');
  interactionTables(live, g);

  // Lazy-mount 3Dmol when the 3D Structure tab is opened so WebGL sizes cleanly
  let viewerMounted = false;
  live.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      live.querySelectorAll('.tab').forEach((t) => {
        const on = t === btn;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', String(on));
      });
      live.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('on', p.dataset.panel === target);
      });
      if (target === 'structure' && !viewerMounted) {
        viewerMounted = true;
        mountViewer(live, g);
      } else if (target === 'structure' && VIEW) {
        VIEW.resize();
        VIEW.render();
      }
    });
  });

  updateNavActive('gene', locus);
  document.title = `${g.gene} (${g.locus}) — Pneumococcal Cell Envelope Atlas`;
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

// ---------------------------------------------------------------- map & sources
function showMap() {
  clearViewer();
  const main = $('#main');
  renderEnvelopeMap(main, DB, {
    onSelectGene: (gene) => { location.hash = encodeURIComponent(gene); },
    onSelectComplex: (id) => { location.hash = `complex/${encodeURIComponent(id)}`; },
  });
  updateNavActive('map', null);
  document.title = 'Pneumococcal Cell Envelope Atlas';
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

function showPathways(initialView = 'ta') {
  clearViewer();
  const main = $('#main');
  renderPathwaysPage(main, DB, {
    onSelectGene: (gene) => { location.hash = encodeURIComponent(gene); },
    initialView,
    onViewChange: (view) => {
      const next = `pathways/${view === 'cps' ? 'cps' : 'ta'}`;
      if (CURRENT_ROUTE !== next) {
        CURRENT_ROUTE = next;
        history.replaceState(null, '', `#${next}`);
      }
    },
  });
  updateNavActive('pathways', null);
  document.title = 'Pathways (LTA/WTA & CPS) — Pneumococcal Cell Envelope Atlas';
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

function showInteractions(focusGene = null) {
  clearViewer();
  const main = $('#main');
  renderGeneticInteractionsPage(main, DB, {
    onSelectGene: (gene) => { location.hash = encodeURIComponent(gene); },
    initialGene: focusGene,
    focusGene,
    onFocusChange: (gene) => {
      const next = gene ? `interactions/${encodeURIComponent(gene)}` : 'interactions';
      if (CURRENT_ROUTE !== next) {
        CURRENT_ROUTE = next;
        history.replaceState(null, '', `#${next}`);
      }
    },
  });
  updateNavActive('interactions', null);
  document.title = 'Genetic Interactions — Pneumococcal Cell Envelope Atlas';
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

function showSources() {
  clearViewer();
  const rows = SRC_ORDER.filter((s) => DB.sources[s]).map((s) => {
    const m = DB.sources[s];
    const n = DB.edges.filter((e) => e.source === s).length;
    return `<tr><td class="g">${esc(s)}</td><td>${esc(m.kind)}</td><td>${esc(m.assay)}</td>
      <td>${esc(m.origin)}</td><td>${n}</td>
      <td>${m.doi ? `<a href="https://doi.org/${esc(m.doi)}" target="_blank" rel="noopener">${esc(m.ref)}</a>` : esc(m.ref || '')}</td></tr>`;
  }).join('');

  $('#main').innerHTML = `
    <article class="sources-page">
      <div class="breadcrumb">
        <a href="#map" class="back-link">&larr; Envelope Map</a>
        <span class="bc-sep">/</span>
        <span>Sources &amp; References</span>
      </div>
      <header class="entity-header">
        <h1>Sources, Verification &amp; Reference List</h1>
        <p class="pname">Every interaction row retains the source screen it came from; nothing is merged across assays. All 3D structures are AlphaFold predictions rather than experimental crystal or cryo-EM structures.</p>
      </header>
      <section class="card">
        <h2>Interaction Datasets</h2>
        <table><thead><tr><th>source</th><th>kind</th><th>assay</th><th>origin</th><th>edges</th><th>reference</th></tr></thead>
        <tbody>${rows}</tbody></table>
      </section>
      <section class="card">
        <h2>Data Verification</h2>
        <ul class="reflist">
          <li><strong>Accessions</strong> &mdash; ${esc(DB.verification?.accessions || '')}</li>
          <li><strong>References</strong> &mdash; ${esc(DB.verification?.dois || '')}</li>
        </ul>
      </section>
      <section class="card">
        <h2>Curated Reference List (${DB.references.length})</h2>
        <table><thead><tr><th>citation</th><th>journal</th><th>what it establishes here</th></tr></thead>
        <tbody>${DB.references.map((c) => `<tr>
          <td class="g"><a href="https://doi.org/${esc(c.doi)}" target="_blank" rel="noopener">${esc(c.label)}</a></td>
          <td>${esc(c.journal || '')}</td><td>${em(c.note)}</td></tr>`).join('')}</tbody></table>
      </section>
    </article>`;

  updateNavActive('sources', null);
  document.title = 'Sources & References — Pneumococcal Cell Envelope Atlas';
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

// ------------------------------------------------ directory drawer & search
function buildDirectory(filter = '') {
  const f = filter.trim().toLowerCase();
  const match = (g) => !f || g.gene.toLowerCase().includes(f) ||
    g.locus.toLowerCase().includes(f) || g.aliases.some((a) => a.toLowerCase().includes(f)) ||
    (g.protein_name || '').toLowerCase().includes(f);

  const counts = new Map();
  for (const e of DB.edges) for (const k of ['a', 'b']) {
    if (DB.genes[e[k]]) counts.set(e[k], (counts.get(e[k]) || 0) + 1);
  }

  const asmList = Object.values(ASSEMBLIES)
    .filter((a) => !f || a.name.toLowerCase().includes(f) || a.members.some((m) => m.gene.toLowerCase().includes(f)));
  const asmHtml = asmList.length
    ? `<div class="cat">3D Spatial Assemblies (Not Docked)</div>` + asmList.map((a) =>
        `<a href="#assembly/${encodeURIComponent(a.id)}" data-asm="${esc(a.id)}">
           <span>${esc(a.name.replace(' Machinery', ''))}</span><span class="n">${a.members.length}</span></a>`).join('')
    : '';

  const cx = Object.values(DB.complexes || {})
    .filter((c) => !f || c.name.toLowerCase().includes(f) || (c.aka || '').toLowerCase().includes(f)
      || c.chains.some((d) => d.gene.toLowerCase().includes(f)));
  const cxHtml = cx.length
    ? `<div class="cat">AF3-Docked Complexes (${cx.length})</div>` + cx.map((c) =>
        `<a href="#complex/${encodeURIComponent(c.id)}" data-cx="${esc(c.id)}">
           <span>${esc(c.name)}</span><span class="n">${c.chains.length} ch</span></a>`).join('')
    : '';

  const html = CAT_ORDER.map((cat) => {
    const gs = Object.values(DB.genes).filter((g) => g.category === cat && match(g))
      .sort((a, b) => a.gene.localeCompare(b.gene));
    if (!gs.length) return '';
    const divider = cat === 'gram_pos_homologs'
      ? `<div class="side-divider"><div class="side-subhead">Additional Gram-Positive Homologs</div></div>`
      : '';
    return divider + `<div class="cat">${esc(CAT_LABEL[cat])} (${gs.length})</div>` + gs.map((g) =>
      `<a href="#${encodeURIComponent(g.gene)}" data-locus="${esc(g.locus)}">
         <span><em>${esc(g.gene)}</em></span><span class="n">${counts.get(g.locus) || 0}</span></a>`).join('');
  }).join('');

  $('#side').innerHTML = (asmHtml + cxHtml + html) || '<p class="status">No match</p>';
}

function setDrawerOpen(open) {
  $('#drawer').hidden = !open;
  $('#drawer-backdrop').hidden = !open;
  $('#btn-directory').setAttribute('aria-expanded', String(open));
  if (open) $('#drawer-filter').focus();
}

function wireSearch() {
  const input = $('#search');
  const box = $('#search-results');

  const render = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { box.hidden = true; return; }
    const hits = [];
    for (const c of Object.values(DB.complexes || {})) {
      if (c.name.toLowerCase().includes(q) || (c.aka || '').toLowerCase().includes(q)) {
        hits.push(`<a class="sr-item" href="#complex/${encodeURIComponent(c.id)}">
          <span>${esc(c.name)}</span><span class="sr-meta">AF3 complex</span></a>`);
      }
    }
    for (const g of Object.values(DB.genes)) {
      if (g.gene.toLowerCase().includes(q) || g.locus.toLowerCase().includes(q)
          || g.aliases.some((a) => a.toLowerCase().includes(q))
          || (g.protein_name || '').toLowerCase().includes(q)) {
        hits.push(`<a class="sr-item" href="#${encodeURIComponent(g.gene)}">
          <span><em>${esc(g.gene)}</em></span><span class="sr-meta">${esc(g.locus)}</span></a>`);
      }
    }
    box.innerHTML = hits.length ? hits.slice(0, 14).join('') : '<div class="sr-empty">No matching gene or complex</div>';
    box.hidden = false;
  };

  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) box.hidden = true;
  });
  box.addEventListener('click', () => { box.hidden = true; input.value = ''; });
}

function updateNavActive(kind, id) {
  document.querySelectorAll('.navlink[data-nav]').forEach((a) => {
    a.classList.toggle('on', a.dataset.nav === kind);
  });
  document.querySelectorAll('.side a').forEach((a) => {
    a.classList.toggle('on', (kind === 'gene' && a.dataset.locus === id)
      || (kind === 'complex' && a.dataset.cx === id));
  });
}

// ------------------------------------------------------------------ routing
function route() {
  const raw = decodeURIComponent(location.hash.slice(1)).trim();
  if (raw === CURRENT_ROUTE && CURRENT_ROUTE !== null) return;
  CURRENT_ROUTE = raw;
  setDrawerOpen(false);

  if (!raw || raw.toLowerCase() === 'map') return showMap();
  if (raw.toLowerCase() === 'pathways') return showPathways('ta');
  if (raw.toLowerCase().startsWith('pathways/')) {
    const sub = raw.slice('pathways/'.length).toLowerCase();
    return showPathways(sub === 'cps' ? 'cps' : 'ta');
  }
  if (raw.toLowerCase() === 'interactions') return showInteractions(null);
  if (raw.toLowerCase().startsWith('interactions/')) {
    const focus = raw.slice('interactions/'.length).trim();
    return showInteractions(focus || null);
  }
  if (raw.toLowerCase() === 'sources' || raw.toLowerCase() === 'legend') return showSources();
  if (raw.toLowerCase().startsWith('assembly/')) {
    const id = raw.slice('assembly/'.length);
    if (ASSEMBLIES[id]) {
      updateNavActive('assembly', id);
      return renderAssemblyPage($('#main'), DB, id, {
        setViewer: (v) => { VIEW = v; },
        clearViewer,
        esc,
      });
    }
  }
  if (raw.toLowerCase().startsWith('complex/')) {
    const id = raw.slice('complex/'.length);
    if (DB.complexes && DB.complexes[id]) return showComplex(id);
  }
  const g = Object.values(DB.genes).find((x) =>
    x.gene.toLowerCase() === raw.toLowerCase() || x.locus.toLowerCase() === raw.toLowerCase());
  if (g) return showGene(g.locus);
  return showMap();
}

(async function init() {
  try {
    DB = await unlockCore();
  } catch (e) {
    $('#status').textContent = 'locked';
    return;
  }
  document.body.classList.remove('locked');
  $('#drawer-filter').placeholder = `Filter ${Object.keys(DB.genes).length} proteins & ${Object.keys(DB.complexes).length} complexes…`;
  buildDirectory();
  wireSearch();

  $('#btn-directory').addEventListener('click', () => setDrawerOpen($('#drawer').hidden));
  $('#btn-close-drawer').addEventListener('click', () => setDrawerOpen(false));
  $('#drawer-backdrop').addEventListener('click', () => setDrawerOpen(false));
  $('#drawer-filter').addEventListener('input', (e) => buildDirectory(e.target.value));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawerOpen(false);
      $('#search-results').hidden = true;
    }
  });

  route();
  window.addEventListener('hashchange', route);
})();
