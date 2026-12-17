// Pneumococcal cell wall wiki.
// Data: shamlokto/pneumo-gi-db + shamlokto/dual-tnseq-explorer + shamlokto/pooled-af3-webapp,
// annotated against UniProtKB. Structures streamed from the AlphaFold DB.

import { unlockCore } from './gate.js';

const SEG_COL = {
  cytoplasmic: '#5b8ff9', tm: '#ffc46b', extracytoplasmic: '#7fd4a8', signal: '#d98adf',
};
const SEG_LABEL = {
  cytoplasmic: 'cytoplasmic', tm: 'transmembrane',
  extracytoplasmic: 'extracytoplasmic', signal: 'signal peptide',
};
const CAT_ORDER = ['divisome', 'elongasome', 'PBP', 'PG_synthesis', 'PG_modification', 'hydrolase'];
const CAT_LABEL = {
  divisome: 'Divisome', elongasome: 'Elongasome', PBP: 'Penicillin-binding proteins',
  PG_synthesis: 'PG precursor synthesis', PG_modification: 'PG modification', hydrolase: 'PG hydrolases',
};
// Source order: this lab's own data first, then external screens, then computational.
const SRC_ORDER = ['Sup-seq', 'Dual Tn-seq (strict)', 'Dual Tn-seq',
                   'Dual CRISPRi-seq (Veening)', 'RB-TnSeq', 'STRING'];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let DB = null, VIEW = null, CURRENT = null;

// ---------------------------------------------------------------- structures
function plddtColor(b) {
  if (b >= 90) return '#2f6fd0';
  if (b >= 70) return '#56b0e6';
  if (b >= 50) return '#f5d94e';
  return '#f08a3c';
}

async function fetchStructure(gene) {
  // Prefer the copy bundled in this repo, so the wiki works offline and needs no
  // call out per page view. Fall back to the AlphaFold DB if a file is missing.
  if (gene.pdb) {
    try {
      const r = await fetch(gene.pdb);
      if (r.ok) return { text: await r.text(), url: gene.pdb, local: true };
    } catch (e) { /* fall through to the live database */ }
  }
  for (const v of ['v6', 'v5', 'v4']) {
    const url = `https://alphafold.ebi.ac.uk/files/AF-${gene.uniprot}-F1-model_${v}.pdb`;
    try {
      const r = await fetch(url);
      if (r.ok) return { text: await r.text(), url, local: false };
    } catch (e) { /* try the next version */ }
  }
  return null;
}

function styleViewer(gene, opts) {
  if (!VIEW) return;
  VIEW.removeAllSurfaces();
  VIEW.setStyle({}, {});
  const op = opts.opacity;

  if (opts.mode === 'plddt') {
    if (opts.cartoon) VIEW.setStyle({}, { cartoon: { colorfunc: (a) => plddtColor(a.b) } });
    if (op > 0) VIEW.addSurface($3Dmol.SurfaceType.VDW,
      { opacity: op, colorfunc: (a) => plddtColor(a.b) });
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
  if (VIEW) { try { VIEW.clear(); } catch (e) {} VIEW = null; }
  if (typeof $3Dmol === 'undefined') { status.textContent = '3Dmol.js did not load'; return; }

  status.textContent = `loading AF-${gene.uniprot}…`;
  const got = await fetchStructure(gene);
  if (!got) { status.textContent = `no AlphaFold model found for ${gene.uniprot}`; return; }

  VIEW = $3Dmol.createViewer(box, { backgroundColor: '#171a21' });
  VIEW.addModel(got.text, 'pdb');

  const opts = {
    opacity: $('.opac', root).valueAsNumber / 100,
    cartoon: $('.chk-cartoon', root).checked,
    mode: 'segment',
  };
  const redraw = () => styleViewer(gene, opts);

  styleViewer(gene, opts);
  VIEW.zoomTo();
  VIEW.render();
  status.textContent = '';

  $('.opac', root).oninput = (e) => { opts.opacity = e.target.valueAsNumber / 100; redraw(); };
  $('.chk-cartoon', root).onchange = (e) => { opts.cartoon = e.target.checked; redraw(); };
  $('.chk-spin', root).onchange = (e) => { VIEW.spin(e.target.checked ? 'y' : false); };
  root.querySelectorAll('.mode').forEach((b) => {
    b.onclick = () => {
      root.querySelectorAll('.mode').forEach((o) => o.classList.toggle('on', o === b));
      opts.mode = b.dataset.mode;
      redraw();
      renderSegLegend(root, gene, opts.mode);
    };
  });
}

// ------------------------------------------------------------ complex page

const CPLX_COL = ['#5b8ff9', '#ffc46b', '#7fd4a8', '#d98adf', '#f2777a', '#6fd3e0',
                  '#c6c96b', '#b0a0ff'];
const DIM = '#3a4150';

// One viewer holding every component of a complex, each as its own chain.
// Pointing at a component fills it in and greys the rest; clicking opens it.
async function mountComplexViewer(root, c) {
  const box = $('.viewer', root), status = $('.vstatus', root);
  if (VIEW) { try { VIEW.clear(); } catch (e) {} VIEW = null; }
  if (typeof $3Dmol === 'undefined') { status.textContent = '3Dmol.js did not load'; return; }

  // c.pdb is the AlphaFold 3 prediction of the assembly, converted from the
  // ranked model's CIF; its chain order is the order of c.chains. The note
  // under the viewer states which job and seed, and its ipTM.
  let text;
  const fmt = 'pdb';
  try {
    const r = await fetch(c.pdb);
    if (!r.ok) throw new Error(String(r.status));
    text = await r.text();
  } catch (e) {
    status.textContent = `could not load ${c.pdb}`;
    return;
  }
  const banner = root.querySelector('.cxnote');
  if (banner) banner.classList.add('docked');

  VIEW = $3Dmol.createViewer(box, { backgroundColor: '#171a21' });
  VIEW.addModel(text, fmt);

  const colorOf = {};
  c.chains.forEach((d, i) => { colorOf[d.chain] = CPLX_COL[i % CPLX_COL.length]; });
  const state = { focus: null, all: false, opacity: 0.6 };

  function draw() {
    VIEW.removeAllSurfaces();
    for (const d of c.chains) {
      const lit = !state.focus || state.focus === d.chain;
      VIEW.setStyle({ chain: d.chain },
        { cartoon: { color: lit ? colorOf[d.chain] : DIM, opacity: lit ? 1 : 0.5 } });
    }
    // Surfaces are the expensive part, so only the focused chain gets one
    // unless the full view is asked for.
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
  return colorOf;
}

function complexEdgeTables(root, c) {
  const loci = new Set(c.member_loci);
  const rows = DB.edges.filter((e) => loci.has(e.a) && loci.has(e.b));
  const box = $('.cxetables', root);
  if (!rows.length) {
    box.innerHTML = `<p class="locdetail">None of the interaction sources here report a pair
      among these components. That is a statement about the screens, not about the complex.</p>`;
    return;
  }
  const bySrc = new Map();
  for (const e of rows) { if (!bySrc.has(e.source)) bySrc.set(e.source, []); bySrc.get(e.source).push(e); }
  box.innerHTML = [...bySrc.entries()].map(([src, es]) => `
    <h3 class="srch">${esc(src)} <span class="n">${es.length}</span></h3>
    <table><thead><tr><th>pair</th><th>sign</th><th>score</th></tr></thead><tbody>${
      es.map((e) => `<tr>
        <td class="g">${esc(DB.genes[e.a].gene)} &ndash; ${esc(DB.genes[e.b].gene)}</td>
        <td>${esc(e.sign || '')}</td><td>${e.score ?? ''}</td></tr>`).join('')
    }</tbody></table>`).join('');
}

async function showComplex(id) {
  const c = DB.complexes[id];
  if (!c) return false;
  CURRENT = null;
  const frag = $('#tpl-complex').content.cloneNode(true);
  const root = frag.querySelector('.cxpage');

  $('.cxname', root).textContent = c.name;
  $('.cxaka', root).textContent = c.aka || '';
  $('.cxdoes', root).innerHTML = em(c.does);
  $('.cxdetail', root).innerHTML = em(c.detail);
  $('.cxnote', root).innerHTML = em(c.assembly_note);
  const st = c.stoichiometry || {};
  $('.cxstoich', root).innerHTML = `<span class="srcname">stoichiometry</span> &mdash;
    <b class="${st.assumed ? 'assumed' : ''}">${esc(st.value || 'not established')}</b>${st.note ? ` <span class="src">${esc(st.note)}</span>` : ''}${
      st.doi ? ` <a href="https://doi.org/${esc(st.doi)}" target="_blank" rel="noopener">${esc(st.doi)}</a>` : ''}`;
  const mdl = (c.af3_result || {}).model;
  const ifs = (mdl && mdl.interfaces) || [];
  $('.cxiface', root).innerHTML = !ifs.length ? '' : `
    <h3>Where the chains touch, in this model</h3>
    <p class="ifmeta">Residue pairs within 5 &Aring; of each other, counted over heavy atoms of the model
      shown above. This is a property of the prediction, not a measurement: it says where AlphaFold put the
      interface, and a large contact area is not by itself evidence that the contact is real.${
      mdl.chains_predate_reference_switch ? ' ' + esc(mdl.chains_predate_reference_switch) : ''}</p>
    <table class="iftab"><thead><tr><th>pair</th><th>contacts</th><th>span</th></tr></thead><tbody>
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
        d.modelled_aa ? ` <span class="mdl" title="the model was built from the ${d.modelled_aa}-residue UniProt form, before this wiki moved its reference to the longer RefSeq form">(modelled as ${d.modelled_aa})</span>` : ''}</span>
      ${g.ecoli && g.ecoli.name ? `<span class="cxe">E. coli: ${esc(g.ecoli.name)}</span>` : ''}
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
  document.querySelectorAll('.side a').forEach((a) =>
    a.classList.toggle('on', a.dataset.cx === id));
  document.title = `${c.name} — pneumococcal cell envelope`;
  main.scrollTop = 0;
  return true;
}

function renderSegLegend(root, gene, mode) {
  const el = $('.seglegend', root);
  if (mode === 'plddt') {
    el.innerHTML = [[90, 'very high (≥90)'], [70, 'confident (70–90)'],
                    [50, 'low (50–70)'], [0, 'very low (&lt;50)']]
      .map(([b, t]) => `<span><i class="sw" style="background:${plddtColor(b)}"></i>${t}</span>`)
      .join('') + '<span>pLDDT from the model B-factor column.</span>';
    return;
  }
  const kinds = [...new Set(gene.segments.map((s) => s.kind))];
  el.innerHTML = kinds.map((k) => {
    const rs = gene.segments.filter((s) => s.kind === k)
      .map((s) => `${s.start}–${s.end}`).join(', ');
    return `<span><i class="sw" style="background:${SEG_COL[k]}"></i>${SEG_LABEL[k]} ${rs}</span>`;
  }).join('') + '<span>Segments from UniProtKB TRANSMEM / SIGNAL features.</span>';
}

// ---------------------------------------------------------------- gene page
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
  // Only an actual disagreement counts. agree === null means there is just one
  // annotation for this locus, which is not a clash.
  if (t.agree === false) badges.push('<span class="badge clash">sources disagree</span>');

  // Three sources, each named. A call is only as good as what it rests on, so
  // say which one it came from and show the others even when they are silent.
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
    rows.push(`<div class="row"><span class="srcname">UniProt location</span> &mdash; ${esc(g.uniprot_location)}</div>`);
  }
  rows.push(`<div class="row"><span class="srcname">accession</span> &mdash; ${esc(g.uniprot_provenance || '')}</div>`);
  if (g.aa_mismatch) {
    rows.push(`<div class="row"><span class="srcname">length</span> &mdash; ${g.aa} aa in the lab gene table, ` +
      `${g.aa_uniprot} aa in UniProt. The UniProt entry is the one shown and modelled here.</div>`);
  }
  return { badges: badges.join(''), detail: rows.join('') };
}


// Species and gene names are stored with *asterisks* and rendered as italics.
// esc() runs first, so no markup can arrive from the data itself.
function em(t) { return esc(t || '').replace(/\*([^*]+)\*/g, '<em>$1</em>'); }

// Names. The field has a real cross-species naming problem — DivIB is FtsQ and
// not FtsB, PBP2b means the elongasome bPBP here but the septal one in
// B. subtilis — so every mapping says what it rests on rather than being
// asserted flat.
const BASIS_NOTE = {
  'published': 'stated in the cited paper',
  'shared name': 'the same gene name is used in E. coli; this is a note on nomenclature, not a verified orthology call',
  'absent': 'no E. coli counterpart',
  'not established': 'correspondence not established',
};
function namesBlock(g) {
  const e = g.ecoli;
  const rows = [];
  if (g.aliases && g.aliases.length) {
    rows.push(`<div class="row"><span class="srcname">also called</span> &mdash; ${
      g.aliases.map((a) => `<b>${esc(a)}</b>`).join(', ')}</div>`);
  }
  if (e) {
    const val = e.name
      ? `<b>${esc(e.name)}</b>${e.gene ? ` <span class="src">(${esc(e.gene)})</span>` : ''}`
      : '<span class="src">no counterpart</span>';
    rows.push(`<div class="row"><span class="srcname">in E. coli</span> &mdash; ${val}${
      e.accession ? ` <span class="src">${esc(e.accession)}, ${e.ecoli_length} aa</span>` : ''}
      <span class="src">&mdash; ${esc(BASIS_NOTE[e.basis] || e.basis)}${
        e.doi ? `, <a href="https://doi.org/${esc(e.doi)}" target="_blank" rel="noopener">${esc(e.doi)}</a>` : ''}</span></div>`);
    if (e.homology) {
      const good = e.homology === 'shared InterPro family';
      rows.push(`<div class="row ${good ? '' : 'caution'}"><span class="srcname">homology check</span> &mdash; ${
        esc(e.homology)}${good ? ` <span class="src">${(e.shared_interpro || []).join(', ')}</span>` : ''}</div>`);
    }
    if (e.note) rows.push(`<div class="row note">${em(e.note)}</div>`);
  }
  if (g.naming_caution) {
    rows.push(`<div class="row caution"><span class="srcname">careful</span> &mdash; ${em(g.naming_caution)}</div>`);
  }
  return rows.length ? `<div class="names">${rows.join('')}</div>` : '';
}



// Links out to the community resources. PneumoWiki is reached through its own
// search endpoint for D39, because its D39 pages are titled by the RefSeq-style
// tag rather than the SPD_ tag held here.
function externalBlock(g) {
  const e = g.external;
  if (!e) return '';
  const links = [`<a href="${esc(e.pneumowiki_search)}" target="_blank" rel="noopener">PneumoWiki &mdash; search ${esc(g.locus)}</a>`];
  if (e.pneumowiki_tigr4) {
    links.push(`<a href="${esc(e.pneumowiki_tigr4)}" target="_blank" rel="noopener">PneumoWiki &mdash; ${esc(e.tigr4_tag)} (TIGR4)</a>`);
  }
  links.push(`<a href="${esc(e.pneumobrowse)}" target="_blank" rel="noopener">PneumoBrowse 2</a>`);
  return `<section class="extlinks"><h2>Elsewhere</h2>
    <div class="extrow">${links.join('')}</div>
    <p class="locdetail">${esc(e.pneumowiki_note)} ${esc(e.pneumobrowse_note)}</p></section>`;
}

// What a review that was read in full says about this protein, kept as separate
// statements with the source named, rather than blended into a summary.
function reviewBlock(g) {
  const rs = Array.isArray(g.review_notes) ? g.review_notes : (g.review_notes ? [g.review_notes] : []);
  const live = rs.filter((r) => r && r.notes && r.notes.length);
  if (!live.length) return '';
  return `<section class="revnotes"><h2>From the literature</h2>${live.map((r) => `
    <div class="revsrc">
      <ul class="revlist">${r.notes.map((n) => `<li>${em(n)}</li>`).join('')}</ul>
      <div class="csrc">${esc(r.source)}, read ${esc(r.read)} &middot;
        <a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.doi)}</a></div>
    </div>`).join('')}</section>`;
}

// Which complexes this protein sits in, and what each one does. The membership
// and the descriptions come from one review; the source is named on every card
// so it is clear this layer is one group's synthesis, not a per-protein finding.
function interactionsBlock(g) {
  const xs = g.interactions || [];
  if (!xs.length) return '';
  return `<section class="interactions"><h2>Documented interactions</h2>
    <p class="imeta">Reported in the literature. These are not shown as complexes here, because no structural
    model of them reached the confidence threshold this wiki applies; a low score is not evidence against an
    interaction, and the work cited below stands on its own.</p>
    ${xs.map((x) => `<div class="ixn">
      <h3>${esc(x.complex_name)}</h3>
      <div class="ipart">with ${(x.with || []).map((m) => `<a href="#${encodeURIComponent(m)}">${em('*' + m + '*')}</a>`).join(', ')}</div>
      ${x.what ? `<p>${em(x.what)}</p>` : ''}
      ${x.detail ? `<p class="idetail">${em(x.detail)}</p>` : ''}
      <div class="csrc">${esc(x.source || '')}${x.doi ? ` &middot; <a href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${esc(x.doi)}</a>` : ''}</div>
    </div>`).join('')}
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
        ? `<span class="cmem self">${esc(name)}</span>`
        : `<a class="cmem" href="#${encodeURIComponent(name)}">${esc(name)}</a>`;
    }).join('');
    const absent = (c.members_absent || []).map((n) =>
      `<span class="cmem absent" title="discussed in the review, not yet a page here">${esc(n)}</span>`).join('');
    return `<div class="cplx">
      <div class="chead"><a class="cname" href="#complex/${encodeURIComponent(c.id)}">${esc(c.name)}</a>${
        c.aka ? `<span class="caka">${esc(c.aka)}</span>` : ''}<span class="cstage">${esc(c.stage)}</span></div>
      <div class="cmems">${others}${absent}</div>
      <p class="cdoes">${em(c.does)}</p>
      <p class="cdetail">${em(c.detail)}</p>
      <div class="csrc">after ${esc(c.source)} &middot; <a href="https://doi.org/${esc(c.doi)}" target="_blank" rel="noopener">${esc(c.doi)}</a></div>
    </div>`;
  }).join('');
  return `<section class="complexes"><h2>Complexes</h2>${cards}</section>`;
}

function referenceBlock(g) {
  if (!g.refs || !g.refs.length) {
    return `<section class="refs"><h2>References</h2>
      <p class="locdetail">No curated reference yet for this protein. The interaction rows above
      carry their own sources.</p></section>`;
  }
  const items = g.refs.map((r) =>
    `<li><a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.label)}</a>
     &mdash; ${esc(r.note)}</li>`).join('');
  return `<section class="refs"><h2>References</h2><ul class="reflist">${items}</ul>
    <p class="locdetail">Every DOI here resolved through Crossref on ${esc(DB.verification?.date || '')};
    none is retracted.</p></section>`;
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

  $('.srcfilter', root).innerHTML = srcs.map((s) =>
    `<button class="btn src on" data-src="${esc(s)}">${esc(s)} <span class="n">${bySrc.get(s).length}</span></button>`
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
        // Each source table carries its own vintage of gene naming, and two of them
        // carry none at all. Where this wiki has a record for the partner locus, its
        // name wins, so one protein reads the same on every page. The source's own
        // label is kept beside it whenever the two differ, so nothing is lost.
        const known = DB.genes[e.partner];
        const canonical = known ? known.gene : (e.pg && e.pg !== e.partner ? e.pg : e.partner);
        const name = known
          ? `<a href="#${encodeURIComponent(known.gene)}">${esc(canonical)}</a>`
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
        <h3>${esc(s)}</h3>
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

function showGene(locus) {
  const g = DB.genes[locus];
  if (!g) return;
  CURRENT = locus;
  const frag = $('#tpl-gene').content.cloneNode(true);
  const root = frag.querySelector('.gene');

  $('.gname', root).textContent = g.gene;
  $('.glocus', root).innerHTML = esc(g.locus) +
    (g.aliases.length ? ` &middot; ${g.aliases.map(esc).join(' &middot; ')}` : '') +
    ` &middot; ${g.aa} aa &middot; <a href="https://www.uniprot.org/uniprotkb/${esc(g.uniprot)}" target="_blank" rel="noopener">${esc(g.uniprot)}</a>`;
  $('.pname', root).innerHTML = esc(g.protein_name || g.description || '')
    + namesBlock(g)
    + (g.name_unverified ? '<span class="unverified" title="see the note below">name unverified</span>' : '')
    + (g.name_provenance ? `<div class="locdetail">${esc(g.name_provenance)}</div>` : '');

  const loc = localizationBlock(g);
  $('.badges', root).innerHTML = `<span class="badge">${esc(CAT_LABEL[g.category] || g.category)}</span>` + loc.badges;
  $('.locdetail', root).innerHTML = loc.detail;

  $('.afdb', root).href = g.afdb_entry;

  if (g.function) {
    const p = document.createElement('p');
    p.className = 'fn locdetail';
    p.innerHTML = em(g.function);
    $('.loc', root).appendChild(p);
  }

  const main = $('#main');
  main.innerHTML = '';
  main.appendChild(frag);
  const live = $('.gene', main);

  live.insertAdjacentHTML('beforeend', reviewBlock(g));
  live.insertAdjacentHTML('beforeend', externalBlock(g));
  live.insertAdjacentHTML('beforeend', complexBlock(g));
  live.insertAdjacentHTML('beforeend', interactionsBlock(g));
  live.insertAdjacentHTML('beforeend', referenceBlock(g));
  renderSegLegend(live, g, 'segment');
  interactionTables(live, g);
  mountViewer(live, g);

  document.querySelectorAll('.side a').forEach((a) =>
    a.classList.toggle('on', a.dataset.locus === locus));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ---------------------------------------------------------------- sidebar
function buildSide(filter = '') {
  const f = filter.trim().toLowerCase();
  const match = (g) => !f || g.gene.toLowerCase().includes(f) ||
    g.locus.toLowerCase().includes(f) || g.aliases.some((a) => a.toLowerCase().includes(f)) ||
    (g.protein_name || '').toLowerCase().includes(f);

  const counts = new Map();
  for (const e of DB.edges) for (const k of ['a', 'b']) {
    if (DB.genes[e[k]]) counts.set(e[k], (counts.get(e[k]) || 0) + 1);
  }

  const html = CAT_ORDER.map((cat) => {
    const gs = Object.values(DB.genes).filter((g) => g.category === cat && match(g))
      .sort((a, b) => a.gene.localeCompare(b.gene));
    if (!gs.length) return '';
    return `<div class="cat">${esc(CAT_LABEL[cat])}</div>` + gs.map((g) =>
      `<a href="#${encodeURIComponent(g.gene)}" data-locus="${esc(g.locus)}">
         <span>${esc(g.gene)}</span><span class="n">${counts.get(g.locus) || 0}</span></a>`).join('');
  }).join('');
  const cx = Object.values(DB.complexes || {})
    .filter((c) => !f || c.name.toLowerCase().includes(f) || (c.aka || '').toLowerCase().includes(f)
      || c.chains.some((d) => d.gene.toLowerCase().includes(f)));
  const cxHtml = cx.length
    ? `<div class="cat">Complexes</div>` + cx.map((c) =>
        `<a href="#complex/${encodeURIComponent(c.id)}" data-cx="${esc(c.id)}">
           <span>${esc(c.name)}</span><span class="n">${c.chains.length}</span></a>`).join('')
    : '';

  $('#side').innerHTML = (cxHtml + html) || '<p class="status">no match</p>';
  document.querySelectorAll('.side a').forEach((a) =>
    a.classList.toggle('on', a.dataset.locus === CURRENT));
}

function fromHash() {
  const want = decodeURIComponent(location.hash.slice(1));
  if (!want) return null;
  return Object.values(DB.genes).find((g) =>
    g.gene.toLowerCase() === want.toLowerCase() || g.locus.toLowerCase() === want.toLowerCase());
}

// Hash is either a gene name/locus, or complex/<id>.
async function route() {
  const raw = decodeURIComponent(location.hash.slice(1));
  if (raw.toLowerCase().startsWith('complex/')) {
    const id = raw.slice('complex/'.length);
    if (DB.complexes && DB.complexes[id]) return showComplex(id);
  }
  const g = fromHash();
  if (g && g.locus !== CURRENT) { showGene(g.locus); return true; }
  return false;
}

function legend() {
  const rows = SRC_ORDER.filter((s) => DB.sources[s]).map((s) => {
    const m = DB.sources[s];
    const n = DB.edges.filter((e) => e.source === s).length;
    return `<tr><td class="g">${esc(s)}</td><td>${esc(m.kind)}</td><td>${esc(m.assay)}</td>
      <td>${esc(m.origin)}</td><td>${n}</td>
      <td>${m.doi ? `<a href="https://doi.org/${esc(m.doi)}" target="_blank" rel="noopener">${esc(m.ref)}</a>` : esc(m.ref || '')}</td></tr>`;
  }).join('');
  return `<section id="legend"><h2>Interaction sources</h2>
    <table><thead><tr><th>source</th><th>kind</th><th>assay</th><th>origin</th><th>edges</th><th>reference</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <p class="locdetail">Every interaction row carries the source it came from; nothing is merged across
    sources. Structures are AlphaFold predictions, not experimental models.</p>
    <h2>Checks</h2>
    <ul class="reflist">
      <li>Accessions &mdash; ${esc(DB.verification?.accessions || '')}</li>
      <li>References &mdash; ${esc(DB.verification?.dois || '')}</li>
    </ul>
    <h2>Reference list</h2>
    <table><thead><tr><th>citation</th><th>journal</th><th>what it establishes here</th></tr></thead>
    <tbody>${DB.references.map((c) => `<tr>
      <td class="g"><a href="https://doi.org/${esc(c.doi)}" target="_blank" rel="noopener">${esc(c.label)}</a></td>
      <td>${esc(c.journal || '')}</td><td>${esc(c.note)}</td></tr>`).join('')}</tbody></table>
    </section>`;
}

(async function init() {
  try {
    DB = await unlockCore();
  } catch (e) {
    $('#status').textContent = 'locked';
    return; // the gate has already said why
  }
  document.body.classList.remove('locked');
  buildSide();
  const first = fromHash() || DB.genes[Object.keys(DB.genes).find((k) => DB.genes[k].gene === 'ftsZ')]
    || Object.values(DB.genes)[0];
  if (!(await route())) showGene(first.locus);
  $('#main').insertAdjacentHTML('beforeend', legend());

  $('#search').addEventListener('input', (e) => buildSide(e.target.value));
  window.addEventListener('hashchange', async () => {
    if (await route()) $('#main').insertAdjacentHTML('beforeend', legend());
  });
})();
