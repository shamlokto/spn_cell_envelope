// Genetic Interactions view & pure-SVG interactive interaction network.
// Strictly displays genetic interactions only (excludes STRING / physical PPI rows).
// Tier 1 (Primary Literature, Sup-seq, validated Dual Tn-seq) is prioritized ahead of
// Tier 2 (Dual RB-TnSeq, Dual Tn-seq, Dual CRISPRi-seq high-throughput screens).

const SVG_NS = 'http://www.w3.org/2000/svg';

const CAT_LABEL = {
  divisome: 'Divisome',
  elongasome: 'Elongasome',
  PBP: 'Penicillin-binding proteins',
  PG_synthesis: 'PG precursor & Und-P cycle',
  PG_modification: 'PG modification & sorting',
  hydrolase: 'PG hydrolases',
  teichoic_acid: 'Teichoic acid & choline',
  capsule: 'Serotype 2 capsule (cps2)',
  gram_pos_homologs: 'Gram-positive division & elongation homologs',
};

const CAT_COLOR = {
  divisome:          { fill: '#2c6aa0', stroke: '#1d4970', light: '#e4f0fa' },
  elongasome:        { fill: '#2b8a6e', stroke: '#1c5e4a', light: '#e2f4ee' },
  PBP:               { fill: '#c4642d', stroke: '#8c4119', light: '#fcece3' },
  PG_synthesis:      { fill: '#7c5aa6', stroke: '#553a78', light: '#f1eaf9' },
  PG_modification:   { fill: '#b58420', stroke: '#7d5911', light: '#fbf3df' },
  hydrolase:         { fill: '#b84359', stroke: '#822839', light: '#fbe7eb' },
  teichoic_acid:     { fill: '#258596', stroke: '#175a66', light: '#e2f3f6' },
  capsule:           { fill: '#8e4a8c', stroke: '#5d2b5c', light: '#f5e8f5' },
  gram_pos_homologs: { fill: '#5a7247', stroke: '#3b4d2e', light: '#ebf2e6' },
};

const MODULES = [
  { id: 'all',            label: 'All Modules',       cats: null },
  { id: 'divisome',       label: 'Divisome',          cats: ['divisome'] },
  { id: 'elongasome_pbp', label: 'Elongasome & PBPs', cats: ['elongasome', 'PBP'] },
  { id: 'pg_homologs',    label: 'PG & Homologs',     cats: ['PG_synthesis', 'PG_modification', 'hydrolase', 'gram_pos_homologs'] },
  { id: 'teichoic',       label: 'Teichoic Acid',     cats: ['teichoic_acid'] },
  { id: 'capsule',        label: 'Capsule',           cats: ['capsule'] },
];

const TIER2_SRC_ORDER = [
  'Dual Tn-seq (strict)',
  'Dual Tn-seq',
  'Dual CRISPRi-seq (Veening)',
  'RB-TnSeq',
];

const COL_NEG = '#c94c38';
const COL_POS = '#247a56';
const SCREEN_CAP = 40;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const em = (t) => esc(t || '').replace(/\*([^*]+)\*/g, '<em>$1</em>');

function svgEl(tag, attrs = {}, parent = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(n);
  return n;
}

function moduleForCategory(cat) {
  for (const m of MODULES) {
    if (m.cats && m.cats.includes(cat)) return m.id;
  }
  return 'pg_homologs';
}

function isPhysicalEdge(e) {
  return !e || e.source === 'STRING' || e.layer === 'ppi' || e.sign === 'PPI';
}

function isValidatedDualTnseq(e) {
  return e.source === 'Dual Tn-seq' &&
    (e.validation === 'Synthetic Lethal' || e.validation === 'Growth Defect');
}

function normalizeGeneticData(DB) {
  const genes = DB.genes || {};
  const sources = DB.sources || {};
  const refByDoi = new Map();
  for (const r of (DB.references || [])) {
    if (r.doi) refByDoi.set(r.doi, r);
  }

  // ---- Tier 1: curated_genetic_interactions + Sup-seq + validated Dual Tn-seq ----
  // Deduplicate by deterministic key (min(a,b), max(a,b), doi || source)
  const tier1Map = new Map();
  const addTier1 = (rec) => {
    const u = rec.a < rec.b ? rec.a : rec.b;
    const v = rec.a < rec.b ? rec.b : rec.a;
    const key = `${u}|${v}|${rec.doi || rec.source}`;
    if (!tier1Map.has(key)) {
      tier1Map.set(key, {
        ...rec,
        u,
        v,
        supPolarities: rec.originalPolarity ? [rec.originalPolarity] : [],
        supQueries: rec.query ? [rec.query] : [],
        alleleCount: 1,
      });
    } else {
      const existing = tier1Map.get(key);
      existing.alleleCount += 1;
      if (rec.originalPolarity && !existing.supPolarities.includes(rec.originalPolarity)) {
        existing.supPolarities.push(rec.originalPolarity);
      }
      if (rec.query && !existing.supQueries.includes(rec.query)) {
        existing.supQueries.push(rec.query);
      }
    }
  };

  for (const c of (DB.curated_genetic_interactions || [])) {
    if (!c.a || !c.b) continue;
    const ga = genes[c.a]?.gene || c.a;
    const gb = genes[c.b]?.gene || c.b;
    addTier1({
      tier: 1,
      a: c.a,
      b: c.b,
      ga,
      gb,
      polarity: c.polarity === 'positive' ? 'positive' : 'negative',
      kind: c.kind || (c.polarity === 'positive' ? 'Genetic suppression' : 'Synthetic genetic interaction'),
      summary: c.summary || '',
      source: c.source || 'Literature',
      doi: c.doi || null,
      refLabel: (c.doi && refByDoi.get(c.doi)?.label) || c.source || '',
      originalPolarity: null,
      query: null,
    });
  }

  for (const e of (DB.edges || [])) {
    if (isPhysicalEdge(e)) continue;

    if (e.source === 'Sup-seq') {
      const meta = sources['Sup-seq'] || {};
      const doi = meta.doi || null;
      const ga = genes[e.a]?.gene || e.ga || e.a;
      const gb = genes[e.b]?.gene || e.gb || e.b;
      const origPol = e.polarity && e.polarity !== '-'
        ? `${e.polarity} (${e.polarity === 'Negative' ? 'LoF' : e.polarity === 'Positive' ? 'GoF/OE' : ''})`.replace(' ()', '')
        : (e.polarity === '-' ? 'Undetermined (-)' : '');
      const queryPart = e.query ? `Suppressor screen in *${e.query}* background` : 'Suppressor mapping by sequencing';
      const polNote = origPol ? `; allele polarity: ${origPol}` : '';
      addTier1({
        tier: 1,
        a: e.a,
        b: e.b,
        ga,
        gb,
        polarity: 'positive',
        kind: 'Suppression (Sup-seq)',
        summary: `${queryPart}${polNote}.`,
        source: 'Sup-seq',
        doi,
        refLabel: (doi && refByDoi.get(doi)?.label) || meta.ref || 'Ng, Zik et al. 2026',
        originalPolarity: e.polarity || null,
        query: e.query || null,
      });
      continue;
    }

    if (isValidatedDualTnseq(e)) {
      const meta = sources['Dual Tn-seq'] || {};
      const doi = meta.doi || null;
      const ga = genes[e.a]?.gene || e.ga || e.a;
      const gb = genes[e.b]?.gene || e.gb || e.b;
      addTier1({
        tier: 1,
        a: e.a,
        b: e.b,
        ga,
        gb,
        polarity: 'negative',
        kind: `Validated ${e.validation}`,
        summary: `Validated *${ga}*–*${gb}* ${e.validation.toLowerCase()} interaction from Dual Tn-seq.`,
        source: 'Dual Tn-seq',
        doi,
        refLabel: (doi && refByDoi.get(doi)?.label) || meta.ref || 'Zik 2025',
        originalPolarity: null,
        query: null,
      });
    }
  }

  const tier1 = [...tier1Map.values()];

  // ---- Tier 2: Dual RB-TnSeq, Dual Tn-seq (strict / untested), Dual CRISPRi-seq ----
  const tier2 = [];
  for (const e of (DB.edges || [])) {
    if (isPhysicalEdge(e)) continue;
    if (e.source === 'Sup-seq' || isValidatedDualTnseq(e)) continue;
    const pol = e.sign === 'positive' ? 'positive' : e.sign === 'negative' ? 'negative' : null;
    if (!pol) continue;
    const meta = sources[e.source] || {};
    const doi = meta.doi || null;
    tier2.push({
      tier: 2,
      a: e.a,
      b: e.b,
      ga: genes[e.a]?.gene || e.ga || e.a,
      gb: genes[e.b]?.gene || e.gb || e.b,
      polarity: pol,
      source: e.source,
      score: e.score ?? null,
      validation: e.validation || 'Untested',
      doi,
      refLabel: (doi && refByDoi.get(doi)?.label) || meta.ref || e.source,
    });
  }

  // ---- Per-protein index ----
  const byLocus = new Map();
  for (const locus of Object.keys(genes)) {
    byLocus.set(locus, {
      gene: genes[locus],
      tier1: [],
      tier2Catalog: [],
      tier2NonCatalog: [],
      // counts across cataloged + validated Tier 1 + cataloged Tier 2 (and all Tier 2)
      negCatalogCount: 0,
      posCatalogCount: 0,
      negAllCount: 0,
      posAllCount: 0,
    });
  }

  for (const item of tier1) {
    if (byLocus.has(item.a)) {
      const b = byLocus.get(item.a);
      b.tier1.push({ ...item, partner: item.b, partnerGene: item.gb, isCatalog: Boolean(genes[item.b]) });
      if (item.polarity === 'negative') { b.negAllCount++; if (genes[item.b]) b.negCatalogCount++; }
      else { b.posAllCount++; if (genes[item.b]) b.posCatalogCount++; }
    }
    if (item.b !== item.a && byLocus.has(item.b)) {
      const b = byLocus.get(item.b);
      b.tier1.push({ ...item, partner: item.a, partnerGene: item.ga, isCatalog: Boolean(genes[item.a]) });
      if (item.polarity === 'negative') { b.negAllCount++; if (genes[item.a]) b.negCatalogCount++; }
      else { b.posAllCount++; if (genes[item.a]) b.posCatalogCount++; }
    }
  }

  for (const item of tier2) {
    if (byLocus.has(item.a)) {
      const b = byLocus.get(item.a);
      const isCat = Boolean(genes[item.b]);
      const entry = { ...item, partner: item.b, partnerGene: item.gb, isCatalog: isCat };
      if (isCat) {
        b.tier2Catalog.push(entry);
        if (item.polarity === 'negative') b.negCatalogCount++;
        else b.posCatalogCount++;
      } else {
        b.tier2NonCatalog.push(entry);
      }
      if (item.polarity === 'negative') b.negAllCount++;
      else b.posAllCount++;
    }
    if (item.b !== item.a && byLocus.has(item.b)) {
      const b = byLocus.get(item.b);
      const isCat = Boolean(genes[item.a]);
      const entry = { ...item, partner: item.a, partnerGene: item.ga, isCatalog: isCat };
      if (isCat) {
        b.tier2Catalog.push(entry);
        if (item.polarity === 'negative') b.negCatalogCount++;
        else b.posCatalogCount++;
      } else {
        b.tier2NonCatalog.push(entry);
      }
      if (item.polarity === 'negative') b.negAllCount++;
      else b.posAllCount++;
    }
  }

  // Sort Tier 1 so cataloged partners appear first, then by polarity/gene
  for (const b of byLocus.values()) {
    b.tier1.sort((x, y) => {
      if (x.isCatalog !== y.isCatalog) return x.isCatalog ? -1 : 1;
      if (x.polarity !== y.polarity) return x.polarity === 'negative' ? -1 : 1;
      return x.partnerGene.localeCompare(y.partnerGene);
    });
  }

  // ---- Network edges: ONLY between cataloged proteins (a in genes && b in genes) ----
  // Aggregate by (min(a,b), max(a,b), polarity) so each polarity between a pair is one edge
  const netEdgeMap = new Map();
  const pushNetEdge = (item, tier) => {
    if (!genes[item.a] || !genes[item.b] || item.a === item.b) return;
    const u = item.a < item.b ? item.a : item.b;
    const v = item.a < item.b ? item.b : item.a;
    const key = `${u}|${v}|${item.polarity}`;
    if (!netEdgeMap.has(key)) {
      netEdgeMap.set(key, {
        key,
        pairKey: `${u}|${v}`,
        u,
        v,
        polarity: item.polarity,
        tier1: [],
        tier2: [],
      });
    }
    const bucket = netEdgeMap.get(key);
    if (tier === 1) bucket.tier1.push(item);
    else bucket.tier2.push(item);
  };

  for (const item of tier1) pushNetEdge(item, 1);
  for (const item of tier2) pushNetEdge(item, 2);

  const networkEdges = [...netEdgeMap.values()];
  const pairPolarities = new Map();
  for (const ne of networkEdges) {
    if (!pairPolarities.has(ne.pairKey)) pairPolarities.set(ne.pairKey, new Set());
    pairPolarities.get(ne.pairKey).add(ne.polarity);
  }
  for (const ne of networkEdges) {
    ne.hasDualPolarity = pairPolarities.get(ne.pairKey).size > 1;
  }

  return {
    tier1,
    tier2,
    byLocus,
    networkEdges,
    catalogTier1Count: tier1.filter((x) => genes[x.a] && genes[x.b]).length,
    catalogTier2Count: tier2.filter((x) => genes[x.a] && genes[x.b]).length,
  };
}

function computeNetworkLayout(genes) {
  const byCat = new Map();
  for (const [locus, g] of Object.entries(genes)) {
    if (!byCat.has(g.category)) byCat.set(g.category, []);
    byCat.get(g.category).push(g);
  }
  for (const arr of byCat.values()) {
    arr.sort((a, b) => a.gene.localeCompare(b.gene));
  }

  const get = (cat) => byCat.get(cat) || [];

  const placeRing = (items, cx, cy, r, labelDist, moduleId) => {
    const out = [];
    const n = items.length;
    if (!n) return out;
    const startAngle = -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const ang = startAngle + (2 * Math.PI * i) / n;
      const x = cx + r * Math.cos(ang);
      const y = cy + r * Math.sin(ang);
      const lx = x + labelDist * Math.cos(ang);
      const ly = y + labelDist * Math.sin(ang);
      const ca = Math.cos(ang);
      const anchor = ca > 0.35 ? 'start' : (ca < -0.35 ? 'end' : 'middle');
      out.push({
        locus: items[i].locus,
        geneObj: items[i],
        moduleId,
        x,
        y,
        lx,
        ly,
        anchor,
      });
    }
    return out;
  };

  const divList = get('divisome');
  const divSplit = Math.min(18, divList.length);
  const taList = get('teichoic_acid');
  const taSplit = Math.min(15, taList.length);
  const pgSyn = get('PG_synthesis');
  const pgMod = get('PG_modification');
  const pgOuterCount = Math.min(24, pgSyn.length);

  const clusters = [
    {
      id: 'divisome',
      moduleId: 'divisome',
      title: 'DIVISOME',
      subtitle: `${divList.length} proteins`,
      cx: 265,
      cy: 265,
      box: { x: 24, y: 20, w: 482, h: 468 },
      color: '#2c6aa0',
      rings: [
        { items: divList.slice(0, divSplit), r: 175, labelDist: 15 },
        { items: divList.slice(divSplit), r: 85, labelDist: 14 },
      ],
    },
    {
      id: 'elongasome_pbp',
      moduleId: 'elongasome_pbp',
      title: 'ELONGASOME & PBPs',
      subtitle: `${get('elongasome').length + get('PBP').length} proteins`,
      cx: 740,
      cy: 245,
      box: { x: 522, y: 20, w: 436, h: 468 },
      color: '#2b8a6e',
      rings: [
        { items: [...get('elongasome'), ...get('PBP')], r: 150, labelDist: 15 },
      ],
    },
    {
      id: 'teichoic',
      moduleId: 'teichoic',
      title: 'TEICHOIC ACID (LTA / WTA)',
      subtitle: `${taList.length} proteins`,
      cx: 1205,
      cy: 265,
      box: { x: 974, y: 20, w: 482, h: 468 },
      color: '#258596',
      rings: [
        { items: taList.slice(0, taSplit), r: 165, labelDist: 15 },
        { items: taList.slice(taSplit), r: 78, labelDist: 14 },
      ],
    },
    {
      id: 'pg_syn_mod',
      moduleId: 'pg_homologs',
      title: 'PG SYNTHESIS & MODIFICATION',
      subtitle: `${pgSyn.length + pgMod.length} proteins`,
      cx: 295,
      cy: 775,
      box: { x: 24, y: 504, w: 542, h: 530 },
      color: '#7c5aa6',
      rings: [
        { items: pgSyn.slice(0, pgOuterCount), r: 210, labelDist: 15 },
        { items: [...pgSyn.slice(pgOuterCount), ...pgMod], r: 112, labelDist: 14 },
      ],
    },
    {
      id: 'hydrolase_homologs',
      moduleId: 'pg_homologs',
      title: 'HYDROLASES & GRAM+ HOMOLOGS',
      subtitle: `${get('hydrolase').length + get('gram_pos_homologs').length} proteins`,
      cx: 805,
      cy: 765,
      box: { x: 582, y: 504, w: 446, h: 530 },
      color: '#5a7247',
      rings: [
        { items: [...get('hydrolase'), ...get('gram_pos_homologs')], r: 158, labelDist: 15 },
      ],
    },
    {
      id: 'capsule',
      moduleId: 'capsule',
      title: 'SEROTYPE 2 CAPSULE (CPS)',
      subtitle: `${get('capsule').length} proteins`,
      cx: 1235,
      cy: 765,
      box: { x: 1044, y: 504, w: 412, h: 530 },
      color: '#8e4a8c',
      rings: [
        { items: get('capsule'), r: 152, labelDist: 15 },
      ],
    },
  ];

  const nodes = [];
  const nodeByLocus = new Map();
  for (const cl of clusters) {
    for (const ring of cl.rings) {
      const placed = placeRing(ring.items, cl.cx, cl.cy, ring.r, ring.labelDist, cl.moduleId);
      for (const p of placed) {
        nodes.push(p);
        nodeByLocus.set(p.locus, p);
      }
    }
  }

  return { clusters, nodes, nodeByLocus };
}

function edgePathD(uNode, vNode, polarity, hasDualVisible) {
  const x1 = uNode.x, y1 = uNode.y;
  const x2 = vNode.x, y2 = vNode.y;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;

  // Curve symmetrically in opposite directions when both negative & positive are visible for the same pair
  let offset = 0;
  if (hasDualVisible) {
    offset = polarity === 'negative' ? -20 : 20;
  } else {
    offset = Math.min(18, dist * 0.05);
  }
  const mx = (x1 + x2) / 2 + nx * offset;
  const my = (y1 + y2) / 2 + ny * offset;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function renderGeneticInteractionsPage(container, DB, { onSelectGene, focusGene = null, onFocusChange } = {}) {
  const genes = DB.genes || {};
  const data = normalizeGeneticData(DB);
  const layout = computeNetworkLayout(genes);

  // Resolve initial focusGene (symbol or locus)
  const resolveFocus = (q) => {
    if (!q) return null;
    const low = String(q).trim().toLowerCase();
    if (!low) return null;
    if (genes[q]) return q;
    const hit = Object.values(genes).find((g) =>
      g.gene.toLowerCase() === low || g.locus.toLowerCase() === low);
    return hit ? hit.locus : null;
  };

  const state = {
    showNegative: true,
    showPositive: true,
    tierFilter: 'all',        // 'all' | 'tier1' | 'tier2'
    moduleFilter: 'all',      // 'all' | moduleId
    focusLocus: resolveFocus(focusGene),
    // Summary controls
    summaryQuery: '',
    summaryModule: 'all',
    summaryPolarity: 'all',   // 'all' | 'negative' | 'positive'
    showZeroEdges: false,
    includeGenomeWide: false,
  };

  const totalCatalogProteins = Object.keys(genes).length;
  const sortedGenes = Object.values(genes).slice().sort((a, b) => a.gene.localeCompare(b.gene));

  container.innerHTML = `
    <section class="gi-page">
      <div class="breadcrumb">
        <a href="#map" class="back-link">&larr; Envelope Map</a>
        <span class="bc-sep">/</span>
        <span>Genetic Interactions</span>
      </div>

      <div class="map-hero">
        <div>
          <div class="eyebrow"><em>Streptococcus pneumoniae</em> D39 &middot; Epistasis &amp; Synthetic Networks</div>
          <h1>Genetic Interactions</h1>
          <p class="map-lead">
            Catalog-wide genetic interaction network and per-protein summaries across division, elongation, peptidoglycan synthesis, teichoic acids, capsule, and conserved Gram-positive homologs. Primary literature and validated suppression (<em>Sup-seq</em>, validated Dual Tn-seq) are presented ahead of high-throughput Dual RB-TnSeq and Dual CRISPRi-seq screens; computational STRING protein&ndash;protein associations are excluded.
          </p>
        </div>
        <div class="map-stats">
          <div class="stat"><span class="stat-n">${totalCatalogProteins}</span><span class="stat-l">Proteins</span></div>
          <div class="stat"><span class="stat-n">${data.tier1.length}</span><span class="stat-l">Primary / Validated</span></div>
          <div class="stat"><span class="stat-n">${data.tier2.length}</span><span class="stat-l">HT Screen Edges</span></div>
        </div>
      </div>

      <section class="card gi-network-card">
        <div class="card-head-row">
          <h2>Interactive Genetic Interaction Network</h2>
          <div class="gi-net-readout locdetail" id="gi-net-readout"></div>
        </div>

        <div class="map-toolbar gi-controls">
          <div class="filter-bar gi-polarity-bar">
            <span class="bar-label">Polarity</span>
            <label class="filter-pill gi-toggle gi-toggle-neg on">
              <input type="checkbox" id="gi-chk-neg" checked>
              <span class="dot" style="background:${COL_NEG}"></span>
              <span>Negative (synthetic lethal / sick)</span>
            </label>
            <label class="filter-pill gi-toggle gi-toggle-pos on">
              <input type="checkbox" id="gi-chk-pos" checked>
              <span class="dot" style="background:${COL_POS}"></span>
              <span>Positive (suppression / buffering)</span>
            </label>

            <span class="bar-label" style="margin-left:10px">Evidence</span>
            <div class="gi-tier-pills" role="group" aria-label="Evidence tier filter">
              <button type="button" class="stage-pill on" data-tier="all">All</button>
              <button type="button" class="stage-pill" data-tier="tier1">Primary Literature &amp; Sup-seq</button>
              <button type="button" class="stage-pill" data-tier="tier2">High-Throughput Screens</button>
            </div>
          </div>

          <div class="filter-bar gi-module-bar">
            <span class="bar-label">Module</span>
            ${MODULES.map((m) => `
              <button type="button" class="filter-pill${m.id === 'all' ? ' on' : ''}" data-mod="${esc(m.id)}">${esc(m.label)}</button>
            `).join('')}

            <div class="gi-focus-wrap">
              <label class="bar-label" for="gi-focus-select">Focus</label>
              <input id="gi-focus-input" class="gi-input" type="search" list="gi-gene-datalist" placeholder="Focus gene or locus…" autocomplete="off" spellcheck="false">
              <datalist id="gi-gene-datalist">
                ${sortedGenes.map((g) => `<option value="${esc(g.gene)}">${esc(g.locus)} — ${esc(g.protein_name || '')}</option>`).join('')}
              </datalist>
              <select id="gi-focus-select" class="gi-select" aria-label="Select protein to focus">
                <option value="">All ${totalCatalogProteins} proteins</option>
                ${sortedGenes.map((g) => `<option value="${esc(g.locus)}">${esc(g.gene)} (${esc(g.locus)})</option>`).join('')}
              </select>
              <button type="button" class="btn gi-reset-btn" id="gi-reset-focus" hidden>Reset Focus</button>
            </div>
          </div>
        </div>

        <div class="gi-focus-banner" id="gi-focus-banner" hidden></div>

        <div class="map-canvas-wrap gi-canvas-wrap">
          <svg id="gi-network-svg" class="gi-svg" viewBox="0 0 1480 1055" role="img" aria-label="Interactive genetic interaction network across 135 S. pneumoniae D39 cell envelope proteins"></svg>
          <div class="map-tooltip gi-tooltip" id="gi-tooltip" hidden></div>
        </div>

        <div class="gi-legend">
          <span><i class="gi-line-sw" style="background:${COL_NEG}"></i> Negative interaction (synthetic lethal / defect / negative screen score)</span>
          <span><i class="gi-line-sw" style="background:${COL_POS}"></i> Positive interaction (genetic suppression / epistasis / positive screen score)</span>
          <span><i class="gi-line-sw gi-line-solid"></i> Thick solid = Primary literature / Sup-seq / Validated</span>
          <span><i class="gi-line-sw gi-line-dashed"></i> Thin dashed = High-throughput screen (RB-TnSeq / Dual Tn-seq / Dual CRISPRi-seq)</span>
          <span>Click any node to isolate its 1-hop neighborhood; double-click or use <em>Protein page &rarr;</em> to open details.</span>
        </div>
      </section>

      <section class="card gi-summaries-section" id="gi-summaries-section">
        <div class="card-head-row">
          <h2>Per-Protein Genetic Interaction Summaries</h2>
          <div class="locdetail" id="gi-sum-count"></div>
        </div>

        <div class="gi-summary-controls">
          <input id="gi-sum-search" class="gi-input" type="search" placeholder="Filter by gene, locus, or alias…" autocomplete="off" spellcheck="false">
          <select id="gi-sum-mod" class="gi-select" aria-label="Filter summaries by module">
            ${MODULES.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')}
          </select>
          <select id="gi-sum-pol" class="gi-select" aria-label="Filter summaries by polarity">
            <option value="all">All polarities</option>
            <option value="negative">Negative interactions only</option>
            <option value="positive">Positive interactions only</option>
          </select>
          <label class="gi-check-label">
            <input type="checkbox" id="gi-sum-zero">
            <span>Show proteins with 0 genetic edges</span>
          </label>
          <label class="gi-check-label">
            <input type="checkbox" id="gi-sum-gw">
            <span>Include genome-wide non-catalog screen partners (cap 40/source)</span>
          </label>
        </div>

        <div class="gi-cards" id="gi-cards"></div>
      </section>
    </section>
  `;

  const svg = container.querySelector('#gi-network-svg');
  const canvasWrap = container.querySelector('.gi-canvas-wrap');
  const tooltip = container.querySelector('#gi-tooltip');
  const netReadout = container.querySelector('#gi-net-readout');
  const focusBanner = container.querySelector('#gi-focus-banner');
  const resetFocusBtn = container.querySelector('#gi-reset-focus');
  const focusInput = container.querySelector('#gi-focus-input');
  const focusSelect = container.querySelector('#gi-focus-select');

  const chkNeg = container.querySelector('#gi-chk-neg');
  const chkPos = container.querySelector('#gi-chk-pos');

  const sumSearch = container.querySelector('#gi-sum-search');
  const sumMod = container.querySelector('#gi-sum-mod');
  const sumPol = container.querySelector('#gi-sum-pol');
  const sumZero = container.querySelector('#gi-sum-zero');
  const sumGw = container.querySelector('#gi-sum-gw');
  const sumCount = container.querySelector('#gi-sum-count');
  const cardsHost = container.querySelector('#gi-cards');

  // ---- Tooltip helpers ----
  function showTooltip(ev, { title, locus, sub, body, hint }) {
    tooltip.innerHTML = `
      <div class="tt-head"><strong>${esc(title)}</strong>${locus ? `<span class="tt-locus">${esc(locus)}</span>` : ''}</div>
      ${sub ? `<div class="tt-sub">${esc(sub)}</div>` : ''}
      ${body ? `<div class="tt-body">${em(body)}</div>` : ''}
      ${hint ? `<div class="tt-hint">${esc(hint)}</div>` : ''}
    `;
    tooltip.hidden = false;
    moveTooltip(ev);
  }

  function moveTooltip(ev) {
    const r = canvasWrap.getBoundingClientRect();
    let x = ev.clientX - r.left + 14;
    let y = ev.clientY - r.top + 14;
    const tw = tooltip.offsetWidth || 270;
    const th = tooltip.offsetHeight || 120;
    if (x + tw > r.width - 10) x = Math.max(10, ev.clientX - r.left - tw - 14);
    if (y + th > r.height - 10) y = Math.max(10, ev.clientY - r.top - th - 14);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }

  function hideTooltip() {
    tooltip.hidden = true;
  }

  // ---- Build static SVG scaffold + interactive layers ----
  svg.innerHTML = '';
  const clusterLayer = svgEl('g', { class: 'gi-clusters' }, svg);
  const edgeLayer = svgEl('g', { class: 'gi-edges' }, svg);
  const nodeLayer = svgEl('g', { class: 'gi-nodes' }, svg);

  const clusterEls = new Map();
  for (const cl of layout.clusters) {
    const g = svgEl('g', { class: 'gi-cluster', 'data-mod': cl.moduleId }, clusterLayer);
    svgEl('rect', {
      x: cl.box.x,
      y: cl.box.y,
      width: cl.box.w,
      height: cl.box.h,
      rx: 16,
      fill: '#fcfbf8',
      stroke: '#e2ddd2',
      'stroke-width': 1.2,
    }, g);
    const titleEl = svgEl('text', {
      x: cl.box.x + 14,
      y: cl.box.y + 20,
      class: 'gi-cluster-title',
      fill: cl.color,
      'font-size': '11',
      'font-weight': '700',
      'letter-spacing': '0.08em',
    }, g);
    titleEl.textContent = `${cl.title} · ${cl.subtitle}`;
    clusterEls.set(cl.id, { el: g, moduleId: cl.moduleId });
  }

  // Create node SVG elements
  const nodeEls = new Map();
  for (const n of layout.nodes) {
    const col = CAT_COLOR[n.geneObj.category] || CAT_COLOR.divisome;
    const rec = data.byLocus.get(n.locus);
    const g = svgEl('g', {
      class: 'gi-node',
      transform: `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`,
      'data-locus': n.locus,
      'data-mod': n.moduleId,
      tabindex: '0',
      role: 'button',
      'aria-label': `${n.geneObj.gene} (${n.locus})`,
      style: 'cursor:pointer',
    }, nodeLayer);

    svgEl('circle', {
      cx: 0,
      cy: 0,
      r: 12,
      class: 'gi-node-ring',
      fill: col.fill,
      opacity: 0,
    }, g);

    svgEl('circle', {
      cx: 0,
      cy: 0,
      r: 6.5,
      class: 'gi-node-dot',
      fill: col.fill,
      stroke: '#ffffff',
      'stroke-width': 1.6,
    }, g);

    const lbl = svgEl('text', {
      x: (n.lx - n.x).toFixed(1),
      y: (n.ly - n.y + 3.2).toFixed(1),
      'text-anchor': n.anchor,
      class: 'gi-node-label',
      'font-size': '10',
      'font-weight': '600',
      'font-style': 'italic',
      fill: '#1c2229',
      'paint-order': 'stroke',
      stroke: 'rgba(255,255,255,0.92)',
      'stroke-width': '3px',
      'stroke-linejoin': 'round',
    }, g);
    lbl.textContent = n.geneObj.gene;

    g.addEventListener('mouseenter', (ev) => {
      showTooltip(ev, {
        title: n.geneObj.gene,
        locus: n.locus,
        sub: CAT_LABEL[n.geneObj.category] || n.geneObj.category,
        body: `Primary/validated: ${rec.tier1.length} · Negative (catalog): ${rec.negCatalogCount} · Positive (catalog): ${rec.posCatalogCount}`,
        hint: 'Click to isolate 1-hop neighborhood · Double-click for protein page',
      });
    });
    g.addEventListener('mousemove', moveTooltip);
    g.addEventListener('mouseleave', hideTooltip);
    g.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const next = state.focusLocus === n.locus ? null : n.locus;
      setFocus(next, { scrollSummary: false });
    });
    g.addEventListener('dblclick', (ev) => {
      ev.stopPropagation();
      onSelectGene?.(n.geneObj.gene);
    });
    g.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        const next = state.focusLocus === n.locus ? null : n.locus;
        setFocus(next, { scrollSummary: false });
      }
    });

    nodeEls.set(n.locus, { el: g, node: n });
  }

  // Click empty canvas to clear focus
  svg.addEventListener('click', () => {
    if (state.focusLocus) setFocus(null);
  });

  function setFocus(locusOrNull, { scrollSummary = false, notifyHash = true } = {}) {
    state.focusLocus = locusOrNull && genes[locusOrNull] ? locusOrNull : null;
    if (notifyHash && onFocusChange) {
      onFocusChange(state.focusLocus ? genes[state.focusLocus].gene : null);
    }
    syncFocusControls();
    updateNetwork();
    renderSummaries();
    if (scrollSummary && state.focusLocus) {
      const card = cardsHost.querySelector(`[data-card-locus="${CSS.escape(state.focusLocus)}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function syncFocusControls() {
    if (state.focusLocus && genes[state.focusLocus]) {
      const g = genes[state.focusLocus];
      focusSelect.value = g.locus;
      focusInput.value = g.gene;
      resetFocusBtn.hidden = false;
    } else {
      focusSelect.value = '';
      focusInput.value = '';
      resetFocusBtn.hidden = true;
    }
  }

  function edgeMatchesTier(ne) {
    if (state.tierFilter === 'tier1') return ne.tier1.length > 0;
    if (state.tierFilter === 'tier2') return ne.tier2.length > 0;
    return true;
  }

  function edgeMatchesPolarity(ne) {
    if (ne.polarity === 'negative') return state.showNegative;
    if (ne.polarity === 'positive') return state.showPositive;
    return false;
  }

  function updateNetwork() {
    // 1. Determine active edges based on polarity & tier filters
    const activeEdges = data.networkEdges.filter((ne) => edgeMatchesPolarity(ne) && edgeMatchesTier(ne));

    // Track which pairs currently have BOTH polarities visible so we curve them apart
    const visiblePairPols = new Map();
    for (const ne of activeEdges) {
      if (!visiblePairPols.has(ne.pairKey)) visiblePairPols.set(ne.pairKey, new Set());
      visiblePairPols.get(ne.pairKey).add(ne.polarity);
    }

    // 2. Module visibility & ego neighborhood
    const focusNeighbors = new Set();
    if (state.focusLocus) {
      focusNeighbors.add(state.focusLocus);
      for (const ne of activeEdges) {
        if (ne.u === state.focusLocus) focusNeighbors.add(ne.v);
        else if (ne.v === state.focusLocus) focusNeighbors.add(ne.u);
      }
    }

    const activeMod = state.moduleFilter;
    const isNodeInModule = (n) => activeMod === 'all' || n.moduleId === activeMod;

    // 3. Filter visible edges by module and focus
    const visibleEdges = [];
    for (const ne of activeEdges) {
      const uNode = layout.nodeByLocus.get(ne.u);
      const vNode = layout.nodeByLocus.get(ne.v);
      if (!uNode || !vNode) continue;

      if (state.focusLocus) {
        if (ne.u !== state.focusLocus && ne.v !== state.focusLocus) continue;
      } else if (activeMod !== 'all') {
        // Show edges touching the selected module
        if (!isNodeInModule(uNode) && !isNodeInModule(vNode)) continue;
      }
      visibleEdges.push({ ne, uNode, vNode });
    }

    // Sort so Tier 2 renders underneath Tier 1
    visibleEdges.sort((a, b) => {
      const aT1 = a.ne.tier1.length > 0 ? 1 : 0;
      const bT1 = b.ne.tier1.length > 0 ? 1 : 0;
      return aT1 - bT1;
    });

    // 4. Redraw edge paths
    edgeLayer.innerHTML = '';
    let shownTier1 = 0;
    let shownTier2 = 0;

    for (const { ne, uNode, vNode } of visibleEdges) {
      const hasTier1 = ne.tier1.length > 0 && state.tierFilter !== 'tier2';
      const hasTier2 = ne.tier2.length > 0 && state.tierFilter !== 'tier1';
      if (hasTier1) shownTier1++;
      if (hasTier2) shownTier2++;

      const isDual = (visiblePairPols.get(ne.pairKey)?.size || 0) > 1;
      const d = edgePathD(uNode, vNode, ne.polarity, isDual);
      const stroke = ne.polarity === 'negative' ? COL_NEG : COL_POS;
      const isStrong = hasTier1;

      const path = svgEl('path', {
        d,
        fill: 'none',
        stroke,
        'stroke-width': isStrong ? (state.focusLocus ? 2.6 : 2.2) : (state.focusLocus ? 1.8 : 1.25),
        'stroke-opacity': isStrong ? 0.86 : (state.focusLocus ? 0.72 : 0.42),
        'stroke-dasharray': isStrong ? null : '4,3',
        'stroke-linecap': 'round',
        class: 'gi-edge-path',
        style: 'cursor:pointer',
      }, edgeLayer);

      // Invisible wider hit target for easy hover
      const hit = svgEl('path', {
        d,
        fill: 'none',
        stroke: 'transparent',
        'stroke-width': 10,
        style: 'cursor:pointer',
      }, edgeLayer);

      const attachEdgeHover = (elTarget) => {
        elTarget.addEventListener('mouseenter', (ev) => {
          path.setAttribute('stroke-width', isStrong ? '3.6' : '2.8');
          path.setAttribute('stroke-opacity', '1');

          const parts = [];
          if (hasTier1) {
            for (const t of ne.tier1) {
              const polMeta = t.supPolarities?.length ? ` [${t.supPolarities.join('/')}]` : '';
              parts.push(`${t.kind}${polMeta} (${t.refLabel}${t.doi ? `, ${t.doi}` : ''})`);
            }
          }
          if (hasTier2) {
            for (const t of ne.tier2) {
              const sc = t.score != null ? ` score ${t.score}` : '';
              parts.push(`${t.source}${sc} (${t.refLabel})`);
            }
          }
          const tierLabel = hasTier1 && hasTier2
            ? 'Primary Literature & HT Screen'
            : (hasTier1 ? 'Primary Literature / Validated' : 'High-Throughput Screen');

          showTooltip(ev, {
            title: `${uNode.geneObj.gene} – ${vNode.geneObj.gene}`,
            locus: `${uNode.locus} / ${vNode.locus}`,
            sub: `${ne.polarity === 'negative' ? 'Negative' : 'Positive'} · ${tierLabel}`,
            body: parts.slice(0, 4).join(' • ') + (parts.length > 4 ? ` (+${parts.length - 4} more)` : ''),
            hint: `Click ${uNode.geneObj.gene} or ${vNode.geneObj.gene} node to focus neighborhood`,
          });
        });
        elTarget.addEventListener('mousemove', moveTooltip);
        elTarget.addEventListener('mouseleave', () => {
          path.setAttribute('stroke-width', isStrong ? (state.focusLocus ? '2.6' : '2.2') : (state.focusLocus ? '1.8' : '1.25'));
          path.setAttribute('stroke-opacity', isStrong ? '0.86' : (state.focusLocus ? '0.72' : '0.42'));
          hideTooltip();
        });
      };
      attachEdgeHover(path);
      attachEdgeHover(hit);
    }

    // 5. Update node and cluster dim/focus states
    let activeNodeCount = 0;
    for (const [locus, { el, node }] of nodeEls.entries()) {
      const inMod = isNodeInModule(node);
      const inEgo = !state.focusLocus || focusNeighbors.has(locus);
      const isFocused = state.focusLocus === locus;
      const lit = state.focusLocus ? inEgo : inMod;
      if (lit) activeNodeCount++;

      el.setAttribute('opacity', lit ? '1' : '0.13');
      const dot = el.querySelector('.gi-node-dot');
      const ring = el.querySelector('.gi-node-ring');
      if (isFocused) {
        dot.setAttribute('r', '8.5');
        dot.setAttribute('stroke', '#1c2229');
        dot.setAttribute('stroke-width', '2.4');
        ring.setAttribute('opacity', '0.22');
      } else {
        dot.setAttribute('r', '6.5');
        dot.setAttribute('stroke', '#ffffff');
        dot.setAttribute('stroke-width', '1.6');
        ring.setAttribute('opacity', '0');
      }
    }

    for (const { el, moduleId } of clusterEls.values()) {
      const dimCluster = !state.focusLocus && activeMod !== 'all' && moduleId !== activeMod;
      el.setAttribute('opacity', dimCluster ? '0.25' : '1');
    }

    // 6. Update readout & focus banner
    netReadout.textContent = `Showing ${visibleEdges.length} catalog genetic edges (${shownTier1} Tier 1 primary/validated, ${shownTier2} Tier 2 screen) across ${activeNodeCount} proteins`;

    if (state.focusLocus && genes[state.focusLocus]) {
      const fg = genes[state.focusLocus];
      const neighborCount = Math.max(0, focusNeighbors.size - 1);
      focusBanner.hidden = false;
      focusBanner.innerHTML = `
        <span><strong>Focused on <em>${esc(fg.gene)}</em> (${esc(fg.locus)})</strong> &mdash; ${neighborCount} connected catalog neighbor${neighborCount === 1 ? '' : 's'} under current filters.</span>
        <span class="gi-banner-actions">
          <button type="button" class="btn" id="gi-banner-open">Protein page &rarr;</button>
          <button type="button" class="btn" id="gi-banner-clear">Show all proteins</button>
        </span>
      `;
      focusBanner.querySelector('#gi-banner-open').onclick = () => onSelectGene?.(fg.gene);
      focusBanner.querySelector('#gi-banner-clear').onclick = () => setFocus(null);
    } else {
      focusBanner.hidden = true;
    }
  }

  // ---- Per-Protein Summaries Renderer ----
  function renderTier1Block(rec, polFilter) {
    const rows = rec.tier1.filter((r) => polFilter === 'all' || r.polarity === polFilter);
    if (!rows.length) return '';

    return `
      <div class="gi-tier-section gi-tier-primary">
        <div class="gi-tier-title">Primary Literature &amp; Validated Suppression (${rows.length})</div>
        <div class="gi-table-wrap">
          <table class="gi-table">
            <thead>
              <tr><th>Partner</th><th>Polarity</th><th>Kind</th><th>Summary</th><th>Source</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => {
                const partnerHtml = r.isCatalog
                  ? `<a href="#${encodeURIComponent(r.partnerGene)}" class="gi-partner-link" data-gene="${esc(r.partnerGene)}"><em>${esc(r.partnerGene)}</em></a> <span class="gi-locus-sm">${esc(r.partner)}</span>`
                  : `<span>${esc(r.partnerGene)}</span> <span class="gi-locus-sm">${esc(r.partner)} (non-catalog)</span>`;
                const polLabel = r.polarity === 'negative' ? 'Negative' : 'Positive';
                const polCls = r.polarity === 'negative' ? 'gi-pill gi-pill-neg' : 'gi-pill gi-pill-pos';
                const supTag = r.supPolarities?.length
                  ? ` <span class="gi-sup-meta" title="Original Sup-seq allele polarity">${esc(r.supPolarities.join('/'))}</span>`
                  : '';
                const srcHtml = r.doi
                  ? `<a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.refLabel || r.source)}</a>`
                  : esc(r.refLabel || r.source);
                return `<tr>
                  <td class="g">${partnerHtml}</td>
                  <td><span class="${polCls}">${polLabel}</span>${supTag}</td>
                  <td>${esc(r.kind)}</td>
                  <td class="gi-summary-cell">${em(r.summary)}</td>
                  <td class="gi-src-cell">${srcHtml}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTier2Block(rec, polFilter, includeGenomeWide) {
    const pool = includeGenomeWide
      ? [...rec.tier2Catalog, ...rec.tier2NonCatalog]
      : rec.tier2Catalog;

    const filtered = pool.filter((r) => polFilter === 'all' || r.polarity === polFilter);
    if (!filtered.length) return '';

    const bySrc = new Map();
    for (const r of filtered) {
      if (!bySrc.has(r.source)) bySrc.set(r.source, []);
      bySrc.get(r.source).push(r);
    }

    const activeSrcs = TIER2_SRC_ORDER.filter((s) => bySrc.has(s));
    for (const s of bySrc.keys()) {
      if (!activeSrcs.includes(s)) activeSrcs.push(s);
    }

    const tablesHtml = activeSrcs.map((src) => {
      const rows = bySrc.get(src).slice().sort((a, b) => {
        // Cataloged partners first, then descending |score|
        if (a.isCatalog !== b.isCatalog) return a.isCatalog ? -1 : 1;
        return Math.abs(parseFloat(b.score) || 0) - Math.abs(parseFloat(a.score) || 0);
      });
      const shown = rows.slice(0, SCREEN_CAP);
      const srcMeta = DB.sources?.[src] || {};
      const srcRef = srcMeta.doi
        ? `<a href="https://doi.org/${esc(srcMeta.doi)}" target="_blank" rel="noopener">${esc(srcMeta.ref || src)}</a>`
        : esc(srcMeta.ref || '');

      return `
        <div class="gi-ht-subblock">
          <div class="gi-ht-head">
            <strong>${esc(src)}</strong>
            <span class="gi-ht-meta">${rows.length} partner${rows.length === 1 ? '' : 's'}${srcRef ? ` &middot; ${srcRef}` : ''}</span>
          </div>
          <div class="gi-table-wrap">
            <table class="gi-table gi-table-ht">
              <thead>
                <tr><th>Partner</th><th>Locus</th><th>Polarity</th><th>Score</th><th>Validation</th></tr>
              </thead>
              <tbody>
                ${shown.map((r) => {
                  const partnerHtml = r.isCatalog
                    ? `<a href="#${encodeURIComponent(r.partnerGene)}" class="gi-partner-link" data-gene="${esc(r.partnerGene)}"><em>${esc(r.partnerGene)}</em></a>`
                    : `${esc(r.partnerGene)} <span class="gi-noncat-tag">non-catalog</span>`;
                  const polLabel = r.polarity === 'negative' ? 'Negative' : 'Positive';
                  const polCls = r.polarity === 'negative' ? 'gi-pill gi-pill-neg' : 'gi-pill gi-pill-pos';
                  return `<tr>
                    <td class="g">${partnerHtml}</td>
                    <td class="src">${esc(r.partner)}</td>
                    <td><span class="${polCls}">${polLabel}</span></td>
                    <td class="num">${r.score != null ? esc(r.score) : '&mdash;'}</td>
                    <td>${esc(r.validation || '')}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${rows.length > SCREEN_CAP ? `<p class="more locdetail">Showing top ${SCREEN_CAP} of ${rows.length} partners for ${esc(src)}.</p>` : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="gi-tier-section gi-tier-screens">
        <div class="gi-tier-title">Dual RB-TnSeq &amp; High-Throughput Screens (${filtered.length})</div>
        ${tablesHtml}
      </div>
    `;
  }

  function renderSummaries() {
    const q = state.summaryQuery.trim().toLowerCase();
    const modObj = MODULES.find((m) => m.id === state.summaryModule);
    const modCats = modObj?.cats ? new Set(modObj.cats) : null;
    const pol = state.summaryPolarity;

    // If a network node is focused and no text query is entered, place the focused gene + 1-hop neighbors
    // or show all matching filters with the focused gene pinned first
    const matched = [];
    for (const g of sortedGenes) {
      const rec = data.byLocus.get(g.locus);
      if (modCats && !modCats.has(g.category)) continue;

      if (q) {
        const hit = g.gene.toLowerCase().includes(q)
          || g.locus.toLowerCase().includes(q)
          || (g.aliases || []).some((a) => a.toLowerCase().includes(q))
          || (g.protein_name || '').toLowerCase().includes(q);
        if (!hit) continue;
      }

      const t1Rows = rec.tier1.filter((r) => pol === 'all' || r.polarity === pol);
      const t2Pool = state.includeGenomeWide ? [...rec.tier2Catalog, ...rec.tier2NonCatalog] : rec.tier2Catalog;
      const t2Rows = t2Pool.filter((r) => pol === 'all' || r.polarity === pol);
      const hasEdges = (t1Rows.length + t2Rows.length) > 0;

      // Always show focused or explicitly searched protein even if it has 0 edges
      const forceShow = state.focusLocus === g.locus || Boolean(q);
      if (!hasEdges && !state.showZeroEdges && !forceShow) continue;

      matched.push({ g, rec, t1Count: t1Rows.length, t2Count: t2Rows.length });
    }

    // If focused, sort focused protein first, then cataloged 1-hop neighbors, then alphabetical
    if (state.focusLocus) {
      const neighborSet = new Set();
      for (const ne of data.networkEdges) {
        if (ne.u === state.focusLocus) neighborSet.add(ne.v);
        if (ne.v === state.focusLocus) neighborSet.add(ne.u);
      }
      matched.sort((a, b) => {
        const aFocus = a.g.locus === state.focusLocus ? 0 : (neighborSet.has(a.g.locus) ? 1 : 2);
        const bFocus = b.g.locus === state.focusLocus ? 0 : (neighborSet.has(b.g.locus) ? 1 : 2);
        if (aFocus !== bFocus) return aFocus - bFocus;
        return a.g.gene.localeCompare(b.g.gene);
      });
    }

    sumCount.textContent = `${matched.length} of ${totalCatalogProteins} proteins shown`;

    if (!matched.length) {
      cardsHost.innerHTML = `<p class="locdetail">No proteins match the current filters.</p>`;
      return;
    }

    cardsHost.innerHTML = matched.map(({ g, rec }) => {
      const isFocused = state.focusLocus === g.locus;
      const negCount = state.includeGenomeWide ? rec.negAllCount : rec.negCatalogCount;
      const posCount = state.includeGenomeWide ? rec.posAllCount : rec.posCatalogCount;
      const t1Html = renderTier1Block(rec, pol);
      const t2Html = renderTier2Block(rec, pol, state.includeGenomeWide);
      const emptyNote = (!t1Html && !t2Html)
        ? `<p class="locdetail gi-empty-note">No ${pol === 'all' ? '' : `${pol} `}genetic interactions recorded${state.includeGenomeWide ? '' : ' among cataloged proteins (enable genome-wide toggle to inspect non-catalog screen hits)'}.</p>`
        : '';

      return `
        <article class="card gi-card${isFocused ? ' gi-card-focused' : ''}" data-card-locus="${esc(g.locus)}">
          <div class="gi-card-head">
            <div class="gi-card-title">
              <h3><em>${esc(g.gene)}</em> <span class="glocus">${esc(g.locus)}</span></h3>
              <span class="badge">${esc(CAT_LABEL[g.category] || g.category)}</span>
              <span class="badge gi-cnt-primary">${rec.tier1.length} Primary</span>
              <span class="badge gi-cnt-neg">${negCount} Neg</span>
              <span class="badge gi-cnt-pos">${posCount} Pos</span>
            </div>
            <div class="gi-card-actions">
              <button type="button" class="btn gi-btn-focus" data-focus-locus="${esc(g.locus)}">${isFocused ? 'Unfocus' : 'Focus in network'}</button>
              <button type="button" class="btn gi-btn-open" data-open-gene="${esc(g.gene)}">Protein page &rarr;</button>
            </div>
          </div>
          ${t1Html}
          ${t2Html}
          ${emptyNote}
        </article>
      `;
    }).join('');

    cardsHost.querySelectorAll('.gi-btn-focus').forEach((btn) => {
      btn.addEventListener('click', () => {
        const l = btn.dataset.focusLocus;
        setFocus(state.focusLocus === l ? null : l, { scrollSummary: false });
      });
    });

    cardsHost.querySelectorAll('.gi-btn-open').forEach((btn) => {
      btn.addEventListener('click', () => onSelectGene?.(btn.dataset.openGene));
    });

    cardsHost.querySelectorAll('.gi-partner-link').forEach((a) => {
      a.addEventListener('click', (ev) => {
        if (onSelectGene) {
          ev.preventDefault();
          onSelectGene(a.dataset.gene);
        }
      });
    });
  }

  // ---- Wire Controls ----
  chkNeg.addEventListener('change', () => {
    state.showNegative = chkNeg.checked;
    chkNeg.closest('.gi-toggle')?.classList.toggle('on', state.showNegative);
    updateNetwork();
  });

  chkPos.addEventListener('change', () => {
    state.showPositive = chkPos.checked;
    chkPos.closest('.gi-toggle')?.classList.toggle('on', state.showPositive);
    updateNetwork();
  });

  container.querySelectorAll('.gi-tier-pills .stage-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tierFilter = btn.dataset.tier;
      container.querySelectorAll('.gi-tier-pills .stage-pill').forEach((b) =>
        b.classList.toggle('on', b === btn));
      updateNetwork();
    });
  });

  container.querySelectorAll('.gi-module-bar .filter-pill[data-mod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.moduleFilter = btn.dataset.mod;
      container.querySelectorAll('.gi-module-bar .filter-pill[data-mod]').forEach((b) =>
        b.classList.toggle('on', b === btn));
      updateNetwork();
    });
  });

  focusSelect.addEventListener('change', () => {
    setFocus(focusSelect.value || null, { scrollSummary: false });
  });

  focusInput.addEventListener('change', () => {
    const locus = resolveFocus(focusInput.value);
    if (locus) setFocus(locus, { scrollSummary: false });
    else if (!focusInput.value.trim()) setFocus(null, { scrollSummary: false });
  });

  focusInput.addEventListener('input', () => {
    const v = focusInput.value.trim();
    if (!v) {
      if (state.focusLocus) setFocus(null, { scrollSummary: false });
      return;
    }
    const locus = resolveFocus(v);
    if (locus && locus !== state.focusLocus) setFocus(locus, { scrollSummary: false });
  });

  resetFocusBtn.addEventListener('click', () => setFocus(null, { scrollSummary: false }));

  sumSearch.addEventListener('input', () => {
    state.summaryQuery = sumSearch.value;
    renderSummaries();
  });

  sumMod.addEventListener('change', () => {
    state.summaryModule = sumMod.value;
    renderSummaries();
  });

  sumPol.addEventListener('change', () => {
    state.summaryPolarity = sumPol.value;
    renderSummaries();
  });

  sumZero.addEventListener('change', () => {
    state.showZeroEdges = sumZero.checked;
    renderSummaries();
  });

  sumGw.addEventListener('change', () => {
    state.includeGenomeWide = sumGw.checked;
    renderSummaries();
  });

  // Initial render
  syncFocusControls();
  updateNetwork();
  renderSummaries();
}
