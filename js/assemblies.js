// Whole-Machinery 3D Spatial Assemblies (Placed Together — Not Computationally Docked).
// Loads bundled AlphaFold monomer PDBs, orients every membrane protein upright along its
// 3D transmembrane axis inside a shared 30 A translucent bilayer slab (y in [-15, +15]),
// and spaces subunits side-by-side at true relative atomic scale.

const SUBUNIT_PALETTE = [
  '#4e9af1', '#f0a83c', '#4eb884', '#c574d1', '#f2777a', '#5ac8d8',
  '#c6c96b', '#a892f7', '#e88b5a', '#6ec49e', '#d97ca8', '#7baaf7',
  '#e0b960', '#70c2b3', '#b88fe8', '#ef8a7a',
];
const SEG_COL = {
  cytoplasmic: '#5b8ff9', tm: '#f0a83c', extracytoplasmic: '#4eb884', signal: '#c574d1',
};
const DIM = '#3a4150';
const PROT_MAP = { pbp1a: 'PBP1a', pbp1b: 'PBP1b', pbp2a: 'PBP2a', pbp2b: 'PBP2b', pbp2x: 'PBP2x', aatb_ta: 'AatB' };
const fmtProt = (g) => {
  if (!g) return '';
  const low = String(g).toLowerCase();
  return PROT_MAP[low] || (g.charAt(0).toUpperCase() + g.slice(1));
};

export const ASSEMBLIES = {
  divisome: {
    id: 'divisome',
    name: 'Septal Divisome Machinery',
    subtitle: 'Z-ring tethers, septal PG synthases, FtsEX–PcsB remodeling, and StkP/WalRK signaling',
    description: 'Places the core septal division machinery upright across a shared 30 Å lipid bilayer: MapZ, EzrA, DivIB–DivIC–FtsL, FtsW–PBP2x, FtsX, StkP, and WalK span the membrane, PcsB sits above FtsX in the PG layer, and FtsZ, FtsA, GpsB, FtsE, PhpP, and WalR sit in the cytoplasm below.',
    members: [
      { gene: 'mapZ',  x: -165, y: 0,   z: 0,   role: 'Equatorial beacon (1-TM)' },
      { gene: 'ezrA',  x: -125, y: 0,   z: 0,   role: 'Z-ring coiled-coil scaffold (1-TM)' },
      { gene: 'divIB', x: -85,  y: 0,   z: -10, role: 'FtsQ ortholog (1-TM)' },
      { gene: 'divIC', x: -62,  y: 0,   z: 10,  role: 'FtsB ortholog (1-TM)' },
      { gene: 'ftsL',  x: -40,  y: 0,   z: -8,  role: 'Late divisome regulator (1-TM)' },
      { gene: 'ftsW',  x: -5,   y: 0,   z: 0,   role: 'Septal SEDS polymerase (10-TM)' },
      { gene: 'pbp2x', x: 35,   y: 0,   z: 0,   role: 'Septal bPBP + 2 PASTA (1-TM)' },
      { gene: 'ftsX',  x: 82,   y: 0,   z: 0,   role: 'ABC mechanotransducer (4-TM)' },
      { gene: 'pcsB',  x: 82,   y: 52,  z: 0,   role: 'Septal CHAP hydrolase (PG)' },
      { gene: 'ftsE',  x: 82,   y: -44, z: 0,   role: 'ABC ATPase (cytoplasmic)' },
      { gene: 'stkP',  x: 132,  y: 0,   z: 0,   role: '4-PASTA Ser/Thr kinase (1-TM)' },
      { gene: 'phpP',  x: 132,  y: -52, z: 18,  role: 'Cognate phosphatase (cyto)' },
      { gene: 'walK',  x: 175,  y: 0,   z: 0,   role: 'Cell-wall sensor kinase (1-TM)' },
      { gene: 'walR',  x: 175,  y: -56, z: 15,  role: 'Response regulator (cyto)' },
      { gene: 'ftsA',  x: -18,  y: -42, z: 22,  role: 'Z-ring membrane tether (cyto)' },
      { gene: 'ftsZ',  x: -18,  y: -82, z: 22,  role: 'Z-ring GTPase (cytoplasmic)' },
      { gene: 'gpsB',  x: 35,   y: -48, z: 22,  role: 'Hexameric adapter (cyto)' },
    ],
  },
  elongasome: {
    id: 'elongasome',
    name: 'Peripheral Elongasome & aPBP Machinery',
    subtitle: 'Outer-ring Rod complex, CozEa, CopD, MpgA/B muramidases, and class A PBPs with GarP/MacP',
    description: 'Displays the peripheral elongation and class A PBP machinery side-by-side in a shared 30 Å membrane bilayer to compare extracellular domain reach (PBP2b, MreC, MpgA, PBP1a, PBP2a) and transmembrane footprints (CozEa, RodA, MreD).',
    members: [
      { gene: 'cozEa', x: -165, y: 0, z: 0, role: 'PBP1a organizer (multi-TM)' },
      { gene: 'rodA',  x: -120, y: 0, z: 0, role: 'Peripheral SEDS polymerase (10-TM)' },
      { gene: 'pbp2b', x: -80,  y: 0, z: 0, role: 'Peripheral bPBP (1-TM)' },
      { gene: 'mreC',  x: -38,  y: 0, z: 0, role: 'Elongasome β-barrel stalk (1-TM)' },
      { gene: 'mreD',  x: -2,   y: 0, z: 0, role: 'Elongasome regulator (6-TM)' },
      { gene: 'rodZ',  x: 34,   y: 0, z: 0, role: 'Elongasome organizer (1-TM)' },
      { gene: 'copD',  x: 70,   y: 0, z: 0, role: 'PBP1a/PBP2b coordinator (1-TM)' },
      { gene: 'mpgA',  x: 108,  y: 0, z: 0, role: 'PG muramidase (1-TM)' },
      { gene: 'garP',  x: 146,  y: 0, z: 0, role: 'PBP1a regulator (1-TM)' },
      { gene: 'pbp1a', x: 185,  y: 0, z: 0, role: 'Class A PBP1a (1-TM)' },
      { gene: 'macP',  x: 225,  y: 0, z: 0, role: 'PBP2a activator (1-TM)' },
      { gene: 'pbp2a', x: 262,  y: 0, z: 0, role: 'Class A PBP2a (1-TM)' },
    ],
  },
  capsule: {
    id: 'capsule',
    name: 'Serotype 2 Capsule (cps2) Machinery',
    subtitle: 'D39 Wzx/Wzy capsule synthesis, CpsBCD tyrosine-kinase regulatory hub, and Cps2A LCP ligase',
    description: 'Places the seven conserved D39 serotype 2 capsule assembly proteins upright in a shared 30 Å membrane slab: initiating transferase Cps2E, Wzx flippase Cps2J, Wzy polymerase Cps2H, co-polymerase Cps2C (with cytoplasmic Cps2D BY-kinase and Cps2B phosphatase below), and LCP ligase Cps2A.',
    members: [
      { gene: 'cps2E', x: -115, y: 0,   z: 0,  role: 'Initiating PHPT transferase' },
      { gene: 'cps2J', x: -58,  y: 0,   z: 0,  role: 'Wzx repeat-unit flippase (14-TM)' },
      { gene: 'cps2H', x: 2,    y: 0,   z: 0,  role: 'Wzy capsule polymerase' },
      { gene: 'cps2C', x: 60,   y: 0,   z: 0,  role: 'PCP-2B co-polymerase (2-TM)' },
      { gene: 'cps2D', x: 60,   y: -48, z: 12, role: 'BY-kinase (cytoplasmic)' },
      { gene: 'cps2B', x: 108,  y: -48, z: 12, role: 'PHP tyrosine phosphatase (cyto)' },
      { gene: 'cps2A', x: 118,  y: 0,   z: 0,  role: 'LCP capsule ligase (3-TM)' },
    ],
  },
  teichoic: {
    id: 'teichoic',
    name: 'Teichoic Acid & D-Alanylation Machinery',
    subtitle: 'Choline uptake (Lic), repeating-unit initiation/polymerization (Spr1655, TarPQ), flipping (TacF), LTA/WTA ligation (TacL, LytR, Psr), and DltABCD',
    description: 'Places the integral membrane components of the pneumococcal teichoic acid and D-alanylation systems upright in a shared 30 Å membrane slab—LicB, Spr1655, TarP, TarQ, TacF, TacL, LytR, Psr, DltB, and DltD—with cytoplasmic LicA, LicC, DltA, and DltC positioned beneath the inner leaflet. See the Pathways tab for the complete SNFG LTA/WTA enzymatic cascade.',
    members: [
      { gene: 'licB',    x: -206, y: 0,   z: 0,  role: 'Choline permease (10-TM)' },
      { gene: 'licA',    x: -206, y: -48, z: 12, role: 'Choline kinase (cytoplasmic)' },
      { gene: 'licC',    x: -162, y: -48, z: 12, role: 'Cytidylyltransferase (cyto)' },
      { gene: 'spr1655', x: -152, y: 0,   z: 0,  role: 'Initiating AATGal-1-P transferase (1-TM)' },
      { gene: 'tarP',    x: -98,  y: 0,   z: 0,  role: 'TA repeating-unit polymerase (12-TM)' },
      { gene: 'tarQ',    x: -44,  y: 0,   z: 0,  role: 'TA polymerase partner (2-TM)' },
      { gene: 'tacF',    x: 10,   y: 0,   z: 0,  role: 'Teichoic acid flippase (14-TM)' },
      { gene: 'tacL',    x: 64,   y: 0,   z: 0,  role: 'LTA glycolipid ligase' },
      { gene: 'lytR',    x: 118,  y: 0,   z: 0,  role: 'Primary LCP WTA ligase (1-TM)' },
      { gene: 'psr',     x: 168,  y: 0,   z: 0,  role: 'Redundant LCP ligase (1-TM)' },
      { gene: 'dltB',    x: 222,  y: 0,   z: 0,  role: 'MBOAT D-alanyltransferase (10-TM)' },
      { gene: 'dltD',    x: 272,  y: 0,   z: 0,  role: 'SGNH D-alanyltransferase (1-TM)' },
      { gene: 'dltA',    x: 214,  y: -50, z: 14, role: 'D-Ala adenylation ligase (cyto)' },
      { gene: 'dltC',    x: 256,  y: -48, z: 14, role: 'D-alanyl carrier protein (cyto)' },
    ],
  },
};

// ---------------- 3D vector & PDB rigid-body orientation helpers ----------------
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = (a) => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/m, a[1]/m, a[2]/m]; };

// Compute 3x3 Rodrigues rotation matrix that maps unit vector `u` onto +Y [0, 1, 0]
function rotToPlusY(u) {
  const target = [0, 1, 0];
  const c = dot(u, target);
  if (c > 0.9999) return [[1,0,0],[0,1,0],[0,0,1]];
  if (c < -0.9999) return [[1,0,0],[0,-1,0],[0,0,-1]];
  const v = cross(u, target);
  const s = Math.hypot(v[0], v[1], v[2]);
  const k = [v[0]/s, v[1]/s, v[2]/s];
  const K = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]];
  // R = I + sin*K + (1-cos)*K^2
  const R = [[1,0,0],[0,1,0],[0,0,1]];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let k2 = 0;
      for (let m = 0; m < 3; m++) k2 += K[i][m] * K[m][j];
      R[i][j] += s * K[i][j] + (1 - c) * k2;
    }
  }
  return R;
}

// Parse CA coords from PDB text, orient TM axis to +Y (exo up, cyto down) and center at (tx, ty, tz)
function transformPdb(pdbText, gene, tx, ty, tz) {
  const lines = pdbText.split('\n');
  const ca = new Map();
  for (const l of lines) {
    if (l.startsWith('ATOM  ') && l.slice(12, 16).trim() === 'CA') {
      const r = parseInt(l.slice(22, 26), 10);
      ca.set(r, [parseFloat(l.slice(30, 38)), parseFloat(l.slice(38, 46)), parseFloat(l.slice(46, 54))]);
    }
  }

  const segs = gene.segments || [];
  const tms = segs.filter((s) => s.kind === 'tm');
  let R = [[1,0,0],[0,1,0],[0,0,1]];
  let ctr = [0, 0, 0];

  if (tms.length > 0) {
    // Average TM helix direction vector
    const vecs = [];
    const tmPts = [];
    for (const s of tms) {
      const p1 = ca.get(s.start), p2 = ca.get(s.end);
      if (p1 && p2) {
        let v = norm(sub(p2, p1));
        if (vecs.length && dot(v, vecs[0]) < 0) v = [-v[0], -v[1], -v[2]];
        vecs.push(v);
      }
      for (let r = s.start; r <= s.end; r++) if (ca.has(r)) tmPts.push(ca.get(r));
    }
    if (tmPts.length) {
      ctr = [
        tmPts.reduce((a, p) => a + p[0], 0) / tmPts.length,
        tmPts.reduce((a, p) => a + p[1], 0) / tmPts.length,
        tmPts.reduce((a, p) => a + p[2], 0) / tmPts.length,
      ];
    }
    if (vecs.length) {
      let axis = norm([
        vecs.reduce((a, v) => a + v[0], 0),
        vecs.reduce((a, v) => a + v[1], 0),
        vecs.reduce((a, v) => a + v[2], 0),
      ]);
      // Ensure extracytoplasmic points along +axis (and cytoplasmic along -axis)
      const exoPts = [], cytoPts = [];
      for (const s of segs) {
        if (s.kind === 'extracytoplasmic') {
          for (let r = s.start; r <= s.end; r++) if (ca.has(r)) exoPts.push(ca.get(r));
        } else if (s.kind === 'cytoplasmic') {
          for (let r = s.start; r <= s.end; r++) if (ca.has(r)) cytoPts.push(ca.get(r));
        }
      }
      const meanProj = (pts) => pts.length
        ? pts.reduce((a, p) => a + dot(sub(p, ctr), axis), 0) / pts.length : 0;
      const diff = (exoPts.length ? meanProj(exoPts) : 0) - (cytoPts.length ? meanProj(cytoPts) : 0);
      if (diff < 0) axis = [-axis[0], -axis[1], -axis[2]];
      R = rotToPlusY(axis);
    }
  } else {
    // Soluble / peripheral protein: center at CA centroid
    const all = [...ca.values()];
    if (all.length) {
      ctr = [
        all.reduce((a, p) => a + p[0], 0) / all.length,
        all.reduce((a, p) => a + p[1], 0) / all.length,
        all.reduce((a, p) => a + p[2], 0) / all.length,
      ];
    }
  }

  const fmt = (v) => v.toFixed(3).padStart(8, ' ');
  const out = [];
  for (const l of lines) {
    if (l.startsWith('ATOM  ') || l.startsWith('HETATM')) {
      const p = [
        parseFloat(l.slice(30, 38)) - ctr[0],
        parseFloat(l.slice(38, 46)) - ctr[1],
        parseFloat(l.slice(46, 54)) - ctr[2],
      ];
      const nx = R[0][0]*p[0] + R[0][1]*p[1] + R[0][2]*p[2] + tx;
      const ny = R[1][0]*p[0] + R[1][1]*p[1] + R[1][2]*p[2] + ty;
      const nz = R[2][0]*p[0] + R[2][1]*p[1] + R[2][2]*p[2] + tz;
      out.push(l.slice(0, 30) + fmt(nx) + fmt(ny) + fmt(nz) + l.slice(54));
    } else if (l.startsWith('TER') || l.startsWith('END')) {
      out.push(l);
    }
  }
  return out.join('\n');
}

export async function renderAssemblyPage(main, DB, id, { setViewer, clearViewer, esc }) {
  const asm = ASSEMBLIES[id];
  if (!asm) return false;
  clearViewer();

  const byGene = new Map();
  for (const g of Object.values(DB.genes)) byGene.set(g.gene.toLowerCase(), g);

  const validMembers = asm.members
    .map((m, i) => ({ ...m, geneObj: byGene.get(m.gene.toLowerCase()), color: SUBUNIT_PALETTE[i % SUBUNIT_PALETTE.length] }))
    .filter((m) => m.geneObj && m.geneObj.pdb);

  main.innerHTML = `
    <article class="cxpage asm-page">
      <div class="breadcrumb">
        <a href="#map" class="back-link">&larr; Envelope Map</a>
        <span class="bc-sep">/</span>
        <span>Whole-Machinery 3D Spatial Assembly</span>
      </div>

      <header class="entity-header">
        <div class="entity-title-row">
          <h1>${esc(asm.name)}</h1>
          <span class="badge clash">Placed Together &middot; Not Computationally Docked</span>
        </div>
        <p class="pname">${esc(asm.subtitle)}</p>
        <div class="asm-switcher">
          ${Object.values(ASSEMBLIES).map((a) => `
            <a class="btn${a.id === id ? ' on' : ''}" href="#assembly/${encodeURIComponent(a.id)}">${esc(a.name.replace(' Machinery', ''))}</a>`).join('')}
          ${id === 'teichoic' ? '<a class="btn" href="#pathways/ta">SNFG LTA/WTA Pathway &rarr;</a>' : ''}
          ${id === 'capsule' ? '<a class="btn" href="#pathways/cps">SNFG Capsule Pathway &rarr;</a>' : ''}
        </div>
      </header>

      <div class="asm-disclaimer">
        <strong>Spatial Placement Legend:</strong> Individual AlphaFold monomers are oriented upright along their transmembrane axes inside a shared 30 &Aring; lipid bilayer slab to illustrate relative molecular scale, membrane topology, and pathway neighborhood. Subunit positions are schematic and <strong>inter-subunit contacts are not computationally docked</strong>. For predicted atomic interfaces, see the validated <strong>AF3 Complexes (ipTM &gt; 0.4)</strong>.
      </div>

      <section class="card">
        <div class="cxsplit">
          <div class="viewerbox asm-viewerbox">
            <div class="viewer"></div>
            <div class="vstatus">loading ${validMembers.length} AlphaFold structures&hellip;</div>
          </div>
          <div class="cxmembers asm-members">
            ${validMembers.map((m, idx) => `
              <a class="cxmem" href="#${encodeURIComponent(m.geneObj.gene)}" data-idx="${idx}">
                <i class="sw" style="background:${m.color}"></i>
                <span class="cxg">${esc(fmtProt(m.geneObj.gene))}</span>
                <span class="cxl">${esc(m.geneObj.locus)} &middot; ${m.geneObj.aa} aa${m.geneObj.topology?.n_tm ? ` &middot; ${m.geneObj.topology.n_tm} TM` : ''}</span>
                <span class="cxp">${esc(m.role)}</span>
              </a>`).join('')}
          </div>
        </div>
        <div class="vcontrols">
          <label>Surface <input class="opac" type="range" min="0" max="100" value="35"></label>
          <label><input class="chk-mem" type="checkbox" checked> 30 &Aring; membrane slab</label>
          <label><input class="chk-labels" type="checkbox" checked> 3D labels</label>
          <label><input class="chk-spin" type="checkbox"> Spin</label>
          <span class="vmode">
            <button class="btn mode on" type="button" data-mode="subunit">By subunit</button><button class="btn mode" type="button" data-mode="topology">By topology</button>
          </span>
          <span class="vhint">Hover a card to isolate &middot; click to open its page</span>
        </div>
        <div class="seglegend asm-legend"></div>
      </section>

      <section class="card">
        <h2>About This Spatial Assembly</h2>
        <p class="fn-body">${esc(asm.description)}</p>
      </section>
    </article>
  `;

  const root = main.querySelector('.asm-page');
  const box = root.querySelector('.viewer');
  const status = root.querySelector('.vstatus');
  const legend = root.querySelector('.asm-legend');

  if (typeof $3Dmol === 'undefined') {
    status.textContent = '3Dmol.js did not load';
    return true;
  }

  // Fetch all bundled PDBs in parallel
  const fetched = await Promise.all(validMembers.map(async (m) => {
    try {
      const r = await fetch(m.geneObj.pdb);
      return r.ok ? await r.text() : null;
    } catch (e) { return null; }
  }));

  const viewer = $3Dmol.createViewer(box, { backgroundColor: '#151921' });
  setViewer(viewer);

  const models = [];
  for (let i = 0; i < validMembers.length; i++) {
    const pdb = fetched[i];
    if (!pdb) continue;
    const m = validMembers[i];
    const placed = transformPdb(pdb, m.geneObj, m.x, m.y, m.z);
    const mdl = viewer.addModel(placed, 'pdb');
    models.push({ idx: i, m, mdl });
  }

  const xs = validMembers.map((m) => m.x);
  const minX = Math.min(...xs) - 42, maxX = Math.max(...xs) + 42;
  const memW = maxX - minX, memCX = (minX + maxX) / 2;

  const state = { mode: 'subunit', opacity: 0.35, showMem: true, labels: true, focus: null };

  function draw() {
    viewer.removeAllSurfaces();
    viewer.removeAllLabels();
    viewer.removeAllShapes();

    if (state.showMem) {
      // Translucent 30 A lipid bilayer slab (y from -15 to +15)
      viewer.addBox({
        center: { x: memCX, y: 0, z: 0 },
        dimensions: { w: memW, h: 30, d: 78 },
        color: '#e6b86a',
        opacity: 0.16,
      });
      // Outer & inner leaflet guide planes
      viewer.addBox({ center: { x: memCX, y: 15, z: 0 }, dimensions: { w: memW, h: 0.6, d: 78 }, color: '#f0a83c', opacity: 0.45 });
      viewer.addBox({ center: { x: memCX, y: -15, z: 0 }, dimensions: { w: memW, h: 0.6, d: 78 }, color: '#f0a83c', opacity: 0.45 });
    }

    for (const { idx, m, mdl } of models) {
      const lit = state.focus === null || state.focus === idx;
      const sel = { model: mdl };
      if (state.mode === 'topology') {
        for (const s of (m.geneObj.segments || [])) {
          const col = lit ? (SEG_COL[s.kind] || '#8b93a3') : DIM;
          const rsel = { model: mdl, resi: `${s.start}-${s.end}` };
          viewer.setStyle(rsel, { cartoon: { color: col, opacity: lit ? 1 : 0.3 } });
          if (state.opacity > 0 && lit && (state.focus === idx || state.opacity <= 0.45)) {
            viewer.addSurface($3Dmol.SurfaceType.VDW, { opacity: state.opacity, color: col }, rsel);
          }
        }
      } else {
        const col = lit ? m.color : DIM;
        viewer.setStyle(sel, { cartoon: { color: col, opacity: lit ? 1 : 0.3 } });
        if (state.opacity > 0 && lit && (state.focus === idx || state.opacity <= 0.45)) {
          viewer.addSurface($3Dmol.SurfaceType.VDW, { opacity: state.opacity, color: col }, sel);
        }
      }

      if (state.labels && lit) {
        const labelY = m.y >= 0 ? (m.y + 38) : (m.y - 24);
        viewer.addLabel(fmtProt(m.geneObj.gene), {
          position: { x: m.x, y: labelY, z: m.z },
          backgroundColor: state.mode === 'topology' ? '#242b38' : m.color,
          fontColor: '#ffffff',
          fontSize: 11,
          backgroundOpacity: 0.88,
          borderRadius: 4,
          inFront: true,
        });
      }
    }

    legend.innerHTML = state.mode === 'topology'
      ? `<span><i class="sw" style="background:${SEG_COL.extracytoplasmic}"></i>extracytoplasmic (top, +Y)</span>
         <span><i class="sw" style="background:${SEG_COL.tm}"></i>transmembrane (30 &Aring; amber slab)</span>
         <span><i class="sw" style="background:${SEG_COL.cytoplasmic}"></i>cytoplasmic (bottom, &minus;Y)</span>`
      : `<span>Colored by individual subunit &middot; ${models.length} AlphaFold monomers placed upright at true relative scale (not docked).</span>`;

    viewer.render();
  }

  draw();
  viewer.zoomTo();
  viewer.render();
  status.textContent = '';

  const setFocus = (idx) => {
    if (state.focus !== idx) {
      state.focus = idx;
      draw();
      root.querySelectorAll('.cxmem').forEach((el) =>
        el.classList.toggle('lit', idx !== null && Number(el.dataset.idx) === idx));
    }
  };

  root.querySelector('.opac').oninput = (e) => { state.opacity = e.target.valueAsNumber / 100; draw(); };
  root.querySelector('.chk-mem').onchange = (e) => { state.showMem = e.target.checked; draw(); };
  root.querySelector('.chk-labels').onchange = (e) => { state.labels = e.target.checked; draw(); };
  root.querySelector('.chk-spin').onchange = (e) => { viewer.spin(e.target.checked ? 'y' : false); };
  root.querySelectorAll('.mode').forEach((b) => {
    b.onclick = () => {
      root.querySelectorAll('.mode').forEach((o) => o.classList.toggle('on', o === b));
      state.mode = b.dataset.mode;
      draw();
    };
  });
  root.querySelectorAll('.cxmem').forEach((el) => {
    const idx = Number(el.dataset.idx);
    el.onmouseenter = () => setFocus(idx);
    el.onmouseleave = () => setFocus(null);
  });

  document.title = `${asm.name} — Pneumococcal Cell Envelope Atlas`;
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}
