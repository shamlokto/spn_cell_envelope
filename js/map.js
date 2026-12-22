// Interactive process-split cross-section maps of the Streptococcus pneumoniae D39 (serotype 2) cell envelope.
// Reuses one consistent anatomical template (Extracellular / PG Wall -> Cytoplasmic Membrane Bilayer -> Cytoplasm)
// across 4 uncluttered process views so every membrane protein physically spans the bilayer.

import { ASSEMBLIES } from './assemblies.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const GROUP_COLORS = {
  divisome:        { fill: '#2c6aa0', stroke: '#1d4970', light: '#e4f0fa', label: 'Divisome & Z-ring' },
  elongasome:      { fill: '#2b8a6e', stroke: '#1c5e4a', light: '#e2f4ee', label: 'Elongasome (peripheral)' },
  PBP:             { fill: '#c4642d', stroke: '#8c4119', light: '#fcece3', label: 'PBPs & regulators' },
  PG_synthesis:    { fill: '#7c5aa6', stroke: '#553a78', light: '#f1eaf9', label: 'PG precursors & Und-P' },
  PG_modification: { fill: '#b58420', stroke: '#7d5911', light: '#fbf3df', label: 'PG modification & sorting' },
  hydrolase:       { fill: '#b84359', stroke: '#822839', light: '#fbe7eb', label: 'PG hydrolases' },
  teichoic_acid:   { fill: '#258596', stroke: '#175a66', light: '#e2f3f6', label: 'Teichoic acid & choline' },
  capsule:         { fill: '#8e4a8c', stroke: '#5d2b5c', light: '#f5e8f5', label: 'Serotype 2 capsule (cps2)' },
};

// Membrane bilayer sits at y = 228..268 across all 4 views (dipping slightly to 244..284 at midcell on the Divisome view).
// PG cell wall sits at y = 78..198.
// Cytoplasm sits at y = 272..546.

const PROCESS_VIEWS = [
  {
    id: 'divisome',
    title: '1. Divisome & Cell Division',
    count: 29,
    septumDip: true,
    caption: 'Midcell Z-ring positioning, septal PG synthesis (FtsW–PBP2x & DivIB–DivIC–FtsL), FtsEX–PcsB remodeling, StkP/PhpP & WalRK signaling, and chromosome segregation (Briggs et al. 2021).',
    zones: [
      { x: 215, text: 'POSITIONING & SIGNALING', cls: 'zone-h div' },
      { x: 615, text: 'SEPTAL DIVISOME (INNER RING)', cls: 'zone-h div' },
      { x: 995, text: 'REMODELING & HOMEOSTASIS', cls: 'zone-h pbp' },
    ],
    halos: [
      { id: 'divibc-ftsl', label: 'DivIB–DivIC–FtsL', x: 356, y: 152, w: 170, h: 150, group: 'divisome' },
      { id: 'ftsw-pbp2x',  label: 'FtsW–PBP2x',       x: 544, y: 132, w: 150, h: 174, group: 'divisome' },
      { id: 'ftsex-pcsb',  label: 'FtsEX–PcsB',       x: 716, y: 112, w: 148, h: 224, group: 'divisome' },
    ],
    stages: [
      { id: 'all',    label: 'All Divisome',   genes: null, complexes: null },
      { id: 'early',  label: 'Early Z-Ring',   genes: ['mapZ','ftsZ','ftsA','sepF','ezrA','zapA','divIVA','ccrZ','rocS','parB','smc','khpA','khpB','engB'], complexes: [] },
      { id: 'septal', label: 'Septal Closure', genes: ['ftsW','pbp2x','divIB','divIC','ftsL','stkP','phpP','gpsB','ftsZ','ftsA','ezrA','ftsK'], complexes: ['ftsw-pbp2x','divibc-ftsl'] },
      { id: 'split',  label: 'Splitting',      genes: ['walK','walR','ftsE','ftsX','pcsB','lytB','divIVA','mapZ'], complexes: ['ftsex-pcsb'] },
    ],
    nodes: [
      // Extracellular / PG
      { gene: 'pcsB',   x: 806, y: 172, shape: 'pcsB',       zone: 'Septal remodeling (FtsEX–PcsB)', group: 'hydrolase' },
      { gene: 'lytB',   x: 1050, y: 120, shape: 'cbp',       zone: 'Polar chain dispersal', group: 'hydrolase' },
      // Membrane-spanning (ALL sit directly in the bilayer y ~ 244..264!)
      { gene: 'mapZ',   x: 132, y: 298, shape: 'mapZ',       zone: 'Equatorial positioning', group: 'divisome' },
      { gene: 'ezrA',   x: 212, y: 316, shape: 'ezrA',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'ftsK',   x: 294, y: 310, shape: 'ftsK',       zone: 'Septal DNA translocation', group: 'divisome' },
      { gene: 'divIB',  x: 386, y: 222, shape: 'bitopicTop', zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'divIC',  x: 440, y: 228, shape: 'bitopicSm',  zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'ftsL',   x: 494, y: 228, shape: 'bitopicSm',  zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'ftsW',   x: 586, y: 256, shape: 'seds',       zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'pbp2x',  x: 650, y: 210, shape: 'bpbpPasta',  zone: 'Septal divisome (inner ring)', group: 'PBP' },
      { gene: 'ftsX',   x: 758, y: 252, shape: 'ftsX',       zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome' },
      { gene: 'stkP',   x: 916, y: 204, shape: 'stkP',       zone: 'Septal signaling (Ser/Thr kinase)', group: 'divisome' },
      { gene: 'walK',   x: 1030, y: 254, shape: 'bitopicBot', zone: 'WalRK cell-wall TCS (Type I kinase)', group: 'divisome' },
      // Cytoplasmic (y = 304..505)
      { gene: 'ftsE',   x: 758, y: 304, shape: 'atpase',     zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome' },
      { gene: 'phpP',   x: 916, y: 342, shape: 'glob',       zone: 'StkP cognate phosphatase', group: 'divisome' },
      { gene: 'walR',   x: 1030, y: 342, shape: 'glob',      zone: 'WalRK cell-wall response regulator', group: 'divisome' },
      { gene: 'ftsA',   x: 520, y: 360, shape: 'ftsA',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'sepF',   x: 604, y: 362, shape: 'sepF',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'ftsZ',   x: 562, y: 418, shape: 'ftsZ',       zone: 'Z-ring protofilament', group: 'divisome' },
      { gene: 'zapA',   x: 660, y: 416, shape: 'zapA',       zone: 'Z-ring cross-linker', group: 'divisome' },
      { gene: 'gpsB',   x: 758, y: 396, shape: 'hexamer',    zone: 'Divisome scaffold', group: 'divisome' },
      { gene: 'divIVA', x: 432, y: 422, shape: 'coiled',     zone: 'Polar & septal curvature scaffold', group: 'divisome' },
      { gene: 'ccrZ',   x: 206, y: 486, shape: 'glob',       zone: 'Replication–division coupling', group: 'divisome' },
      { gene: 'rocS',   x: 296, y: 486, shape: 'glob',       zone: 'Chromosome segregation', group: 'divisome' },
      { gene: 'parB',   x: 386, y: 486, shape: 'glob',       zone: 'Chromosome partitioning', group: 'divisome' },
      { gene: 'smc',    x: 484, y: 486, shape: 'coiled',     zone: 'Chromosome condensin', group: 'divisome' },
      { gene: 'khpA',   x: 686, y: 486, shape: 'khp',        zone: 'RNA-binding elongation regulator', group: 'divisome' },
      { gene: 'khpB',   x: 766, y: 486, shape: 'khp',        zone: 'RNA-binding elongation regulator', group: 'divisome' },
      { gene: 'engB',   x: 856, y: 486, shape: 'glob',       zone: 'Ribosome-biogenesis GTPase', group: 'divisome' },
    ],
    arrows: [
      [916, 294, 916, 324],  // StkP <-> PhpP
      [1030, 296, 1030, 324], // WalK -> WalR
    ],
    notes: [
      { x: 562, y: 462, text: 'Z-RING & EARLY DIVISOME' },
      { x: 345, y: 526, text: 'CHROMOSOME REPLICATION & SEGREGATION' },
    ],
  },

  {
    id: 'elongasome',
    title: '2. Elongasome, PBPs & PG Remodeling',
    count: 23,
    septumDip: false,
    caption: 'Peripheral PG elongation (Rod complex, CozEa/b, CopD, MpgA/B), class A PBPs and regulators (GarP–PBP1a, MacP–PBP2a, PBP1b), carboxypeptidases (DacB/C), PG modification (PgdA/OatA), Sortase A, and surface hydrolases.',
    zones: [
      { x: 255, text: 'PERIPHERAL ELONGASOME (OUTER RING)', cls: 'zone-h elong' },
      { x: 670, text: 'CLASS A PBPs & REGULATORS', cls: 'zone-h pbp' },
      { x: 1015, text: 'MODIFICATION, SORTING & HYDROLASES', cls: 'zone-h pbp' },
    ],
    halos: [
      { id: 'rod-complex', label: 'Rod complex (AF3)', x: 84,  y: 126, w: 320, h: 184, group: 'elongasome' },
      { id: 'roda-pbp2b',  label: 'RodA–PBP2b',        x: 152, y: 140, w: 112, h: 162, group: 'elongasome', nested: true },
      { id: 'garp-pbp1a',  label: 'GarP–PBP1a',        x: 618, y: 136, w: 118, h: 154, group: 'PBP' },
    ],
    nodes: [
      // Extracellular / PG wall
      { gene: 'lytA',   x: 210, y: 106, shape: 'cbp',        zone: 'Major autolysin (amidase)', group: 'hydrolase' },
      { gene: 'lytC',   x: 330, y: 106, shape: 'cbp',        zone: 'Choline-binding muramidase', group: 'hydrolase' },
      { gene: 'cbpD',   x: 450, y: 106, shape: 'cbp',        zone: 'Fratricide CHAP hydrolase', group: 'hydrolase' },
      { gene: 'dacB',   x: 754, y: 118, shape: 'scissor',    zone: 'Lipoprotein L,D-carboxypeptidase', group: 'PBP' },
      { gene: 'dacC',   x: 846, y: 118, shape: 'scissor',    zone: 'D,D-carboxypeptidase (DacA / PBP3)', group: 'PBP' },
      // Membrane-spanning (ALL 18 physically span the bilayer y = 228..268!)
      { gene: 'cozEa',  x: 118, y: 246, shape: 'multiTM',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'rodA',   x: 182, y: 246, shape: 'seds',       zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'pbp2b',  x: 234, y: 204, shape: 'bpbp',       zone: 'Peripheral elongasome', group: 'PBP' },
      { gene: 'mreC',   x: 286, y: 204, shape: 'stalk',      zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'mreD',   x: 334, y: 246, shape: 'multiTM',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'rodZ',   x: 382, y: 244, shape: 'bitopic',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'cozEb',  x: 444, y: 246, shape: 'multiTM',    zone: 'Elongasome paralog', group: 'elongasome' },
      { gene: 'copD',   x: 498, y: 236, shape: 'bitopicTop', zone: 'PBP1a/PBP2b coordinator', group: 'elongasome' },
      { gene: 'mpgA',   x: 544, y: 212, shape: 'lyaseTM',    zone: 'Peripheral PG muramidase', group: 'elongasome' },
      { gene: 'mpgB',   x: 588, y: 212, shape: 'lyaseTM',    zone: 'Membrane PG muramidase (Pmp23)', group: 'hydrolase' },
      { gene: 'garP',   x: 646, y: 242, shape: 'bitopic',    zone: 'PBP1a regulator', group: 'PG_synthesis' },
      { gene: 'pbp1a',  x: 702, y: 204, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'macP',   x: 766, y: 254, shape: 'bitopicBot', zone: 'PBP2a activator', group: 'PG_synthesis' },
      { gene: 'pbp2a',  x: 816, y: 204, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'pbp1b',  x: 882, y: 204, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'pgdA',   x: 954, y: 224, shape: 'bitopicTop', zone: 'PG GlcNAc N-deacetylase', group: 'PG_modification' },
      { gene: 'oatA',   x: 1022, y: 246, shape: 'multiTM',   zone: 'PG MurNAc O-acetyltransferase', group: 'PG_modification' },
      { gene: 'srtA',   x: 1094, y: 224, shape: 'bitopicTop', zone: 'LPxTG surface-protein Sortase A', group: 'PG_modification' },
    ],
    arrows: [],
    notes: [
      { x: 590, y: 368, text: 'All 18 integral membrane enzymes above span the cytoplasmic bilayer; DacB (lipoprotein) and DacC (C-term amphipathic helix) anchor to the outer leaflet.' },
    ],
  },

  {
    id: 'precursors',
    title: '3. PG Precursors & Und-P Cycle',
    septumDip: false,
    caption: 'Complete peptidoglycan precursor flux: hexosamine synthesis (GlmS/M/U), D-amino acid racemases (Alr, MurI), soluble Mur cascade (MurA/Z → MurF + Ddl), inner-leaflet Lipid I/II assembly & modification (MraY, MurG, MurT/GatD, MurM/N), Lipid II flipping (MurJ), and Und-P recycling (UppS, UppP/PgpB, UptA/PopT).',
    zones: [
      { x: 290, text: 'LIPID I / II SYNTHESIS & MODIFICATION', cls: 'zone-h pbp' },
      { x: 640, text: 'LIPID II FLIPPASE', cls: 'zone-h div' },
      { x: 965, text: 'UND-P CARRIER RECYCLING', cls: 'zone-h elong' },
    ],
    halos: [],
    nodes: [
      // Membrane-spanning (ALL 6 integral membrane proteins physically span y = 228..268!)
      { gene: 'mraY',   x: 240, y: 246, shape: 'multiTM',    zone: 'Lipid I synthase (10-TM)', group: 'PG_synthesis' },
      { gene: 'murJ',   x: 640, y: 246, shape: 'seds',       zone: 'Lipid II flippase (14-TM)', group: 'PG_synthesis' },
      { gene: 'uppP',   x: 840, y: 246, shape: 'multiTM',    zone: 'Und-PP phosphatase (recycling)', group: 'PG_synthesis' },
      { gene: 'pgpB',   x: 926, y: 246, shape: 'multiTM',    zone: 'Redundant PAP2 Und-PP phosphatase', group: 'PG_synthesis' },
      { gene: 'uptA',   x: 1012, y: 246, shape: 'multiTM4',  zone: 'DedA Und-P flippase', group: 'PG_synthesis' },
      { gene: 'popT',   x: 1094, y: 246, shape: 'multiTM',   zone: 'DUF368 Und-P flippase (redundant with UptA)', group: 'PG_synthesis' },
      // Inner-leaflet peripheral (hugging the cytoplasmic side of the bilayer, y = 308..318!)
      { gene: 'murG',   x: 344, y: 308, shape: 'periphMem',  zone: 'Lipid II synthase (inner leaflet)', group: 'PG_synthesis' },
      { gene: 'murT',   x: 444, y: 312, shape: 'enzyme',     zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
      { gene: 'gatD',   x: 518, y: 312, shape: 'enzyme',     zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
      { gene: 'murM',   x: 444, y: 362, shape: 'enzyme',     zone: 'Lipid II peptide branching', group: 'PG_modification' },
      { gene: 'murN',   x: 518, y: 362, shape: 'enzyme',     zone: 'Lipid II peptide branching', group: 'PG_modification' },
      // Cytoplasmic Row 1: Upstream UDP-GlcNAc & Und-PP synthase (y = 420)
      { gene: 'glmS',   x: 110, y: 416, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'glmM',   x: 196, y: 416, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'glmU',   x: 282, y: 416, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'uppS',   x: 883, y: 386, shape: 'enzyme',     zone: 'Und-PP lipid carrier synthase', group: 'PG_synthesis' },
      // Cytoplasmic Row 2: Soluble Mur cascade + racemases (y = 486..522)
      { gene: 'murA',   x: 110, y: 472, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murZ',   x: 110, y: 518, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murB',   x: 204, y: 494, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murC',   x: 294, y: 494, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murD',   x: 384, y: 494, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murI',   x: 384, y: 438, shape: 'enzyme',     zone: 'Glutamate racemase (feeds MurD)', group: 'PG_synthesis' },
      { gene: 'murE',   x: 474, y: 494, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murF',   x: 564, y: 494, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'ddl',    x: 660, y: 494, shape: 'enzyme',     zone: 'D-Ala-D-Ala ligase (feeds MurF)', group: 'PG_synthesis' },
      { gene: 'alr',    x: 756, y: 494, shape: 'enzyme',     zone: 'Alanine racemase (feeds Ddl)', group: 'PG_synthesis' },
    ],
    arrows: [
      [130, 416, 174, 416], [216, 416, 260, 416], // glmS -> glmM -> glmU
      [130, 476, 182, 490], [130, 514, 182, 498], // murA/Z -> murB
      [224, 494, 272, 494], [314, 494, 362, 494], [404, 494, 452, 494], [494, 494, 542, 494], // murB..murF
      [384, 452, 384, 478], // murI -> murD
      [734, 494, 682, 494], [638, 494, 586, 494], // alr -> ddl -> murF
      [264, 276, 322, 304], // mraY -> murG
      [368, 310, 420, 312], [466, 312, 496, 312], // murG -> murT -> gatD
      [368, 316, 420, 360], [466, 362, 496, 362], // murG -> murM -> murN
      [542, 312, 622, 278], // Lipid II -> murJ
      [883, 370, 850, 286], // uppS -> uppP
      [950, 246, 988, 246], // uppP/pgpB -> uptA/popT
    ],
    notes: [
      { x: 196, y: 392, text: 'UDP-GlcNAc PATHWAY' },
      { x: 430, y: 534, text: 'SOLUBLE MUR CASCADE (UDP-MurNAc-PENTAPEPTIDE)' },
      { x: 965, y: 422, text: 'UND-P CARRIER CYCLE' },
    ],
  },

  {
    id: 'polymers',
    title: '4. Teichoic Acids & Serotype 2 Capsule',
    septumDip: false,
    caption: 'Secondary cell-wall polymers sharing the Und-P carrier: phosphocholine-decorated WTA/LTA initiation, polymerization, glycolipid anchoring (Spr1655, TarPQ, LafA/CpoA, TacF, TacL, LytR/Psr), D-alanylation (DltABCD), and D39 serotype 2 capsule (cps2) assembly.',
    zones: [
      { x: 325, text: 'TEICHOIC ACID (WTA / LTA), CHOLINE & D-ALANYLATION', cls: 'zone-h elong' },
      { x: 915, text: 'SEROTYPE 2 CAPSULE (D39 cps2)', cls: 'zone-h pbp' },
    ],
    halos: [],
    nodes: [
      // Membrane-spanning — Left: Teichoic acid & Dlt (ALL 10 physically span y = 228..268!)
      { gene: 'licB',    x: 80,  y: 246, shape: 'multiTM',    zone: 'Choline uptake permease', group: 'teichoic_acid' },
      { gene: 'spr1655', x: 142, y: 254, shape: 'bitopicBot', zone: 'Initiating AATGal-1-P transferase', group: 'teichoic_acid' },
      { gene: 'tarP',    x: 208, y: 246, shape: 'multiTM',    zone: 'TA repeating-unit polymerase (12-TM)', group: 'teichoic_acid' },
      { gene: 'tarQ',    x: 258, y: 224, shape: 'bitopicTop', zone: 'TA polymerase partner (2-TM)', group: 'teichoic_acid' },
      { gene: 'tacF',    x: 314, y: 246, shape: 'seds',       zone: 'Teichoic acid flippase (14-TM)', group: 'teichoic_acid' },
      { gene: 'tacL',    x: 376, y: 246, shape: 'multiTM',    zone: 'LTA glycolipid ligase', group: 'teichoic_acid' },
      { gene: 'lytR',    x: 430, y: 224, shape: 'bitopicTop', zone: 'Primary LCP WTA/CPS ligase', group: 'teichoic_acid' },
      { gene: 'psr',     x: 482, y: 224, shape: 'bitopicTop', zone: 'Redundant LCP wall ligase', group: 'teichoic_acid' },
      { gene: 'dltB',    x: 540, y: 246, shape: 'multiTM',    zone: 'Teichoic acid D-alanylation (MBOAT)', group: 'PG_modification' },
      { gene: 'dltD',    x: 598, y: 224, shape: 'bitopicTop', zone: 'Extracytoplasmic D-alanyltransferase', group: 'PG_modification' },
      // Membrane-spanning — Right: Serotype 2 Capsule cps2 (ALL 5 physically span y = 228..268!)
      { gene: 'cps2E',   x: 738, y: 246, shape: 'multiTM4',   zone: 'Capsule initiating transferase (WchA)', group: 'capsule' },
      { gene: 'cps2J',   x: 824, y: 246, shape: 'seds',       zone: 'Capsule Wzx flippase (14-TM)', group: 'capsule' },
      { gene: 'cps2H',   x: 910, y: 246, shape: 'multiTM',    zone: 'Capsule Wzy polymerase', group: 'capsule' },
      { gene: 'cps2C',   x: 996, y: 244, shape: 'bitopic',    zone: 'Capsule PCP-2B co-polymerase', group: 'capsule' },
      { gene: 'cps2A',   x: 1082, y: 224, shape: 'bitopicTop', zone: 'Capsule LCP ligase', group: 'capsule' },
      // Cytoplasm — Left: LTA glycolipid anchors, Choline, Ribitol-P & DltA/C
      { gene: 'lafA',    x: 328, y: 336, shape: 'enzyme',     zone: 'Glc-DAG synthase (LTA anchor)', group: 'teichoic_acid' },
      { gene: 'cpoA',    x: 410, y: 336, shape: 'enzyme',     zone: 'Gal-Glc-DAG synthase', group: 'teichoic_acid' },
      { gene: 'licA',    x: 98,  y: 404, shape: 'enzyme',     zone: 'Choline kinase', group: 'teichoic_acid' },
      { gene: 'licC',    x: 184, y: 404, shape: 'enzyme',     zone: 'CDP-choline cytidylyltransferase', group: 'teichoic_acid' },
      { gene: 'licD1',   x: 270, y: 404, shape: 'enzyme',     zone: 'TA phosphocholine transferase 1', group: 'teichoic_acid' },
      { gene: 'licD2',   x: 356, y: 404, shape: 'enzyme',     zone: 'TA phosphocholine transferase 2', group: 'teichoic_acid' },
      { gene: 'tarJ',    x: 142, y: 482, shape: 'enzyme',     zone: 'Ribulose-5-P reductase', group: 'teichoic_acid' },
      { gene: 'tarI',    x: 232, y: 482, shape: 'enzyme',     zone: 'CDP-ribitol cytidylyltransferase', group: 'teichoic_acid' },
      { gene: 'dltA',    x: 510, y: 404, shape: 'glob',       zone: 'D-Ala adenylation ligase', group: 'PG_modification' },
      { gene: 'dltC',    x: 584, y: 404, shape: 'globSm',     zone: 'D-alanyl carrier protein', group: 'PG_modification' },
      // Cytoplasm — Right: Capsule hexasaccharide glycosyltransferases & CpsBCD hub
      { gene: 'cps2T',   x: 738, y: 344, shape: 'enzyme',     zone: 'β1→4 rhamnosyltransferase (WchF)', group: 'capsule' },
      { gene: 'cps2F',   x: 816, y: 344, shape: 'enzyme',     zone: 'Bifunctional α1→3 rhamnosyltransferase', group: 'capsule' },
      { gene: 'cps2G',   x: 816, y: 406, shape: 'enzyme',     zone: 'α1→2 branch glucosyltransferase', group: 'capsule' },
      { gene: 'cps2I',   x: 896, y: 406, shape: 'enzyme',     zone: 'α1→6 glucuronosyltransferase', group: 'capsule' },
      { gene: 'cps2D',   x: 996, y: 344, shape: 'glob',       zone: 'Capsule BY-kinase (activated by Cps2C)', group: 'capsule' },
      { gene: 'cps2B',   x: 1082, y: 344, shape: 'glob',      zone: 'Capsule PHP tyrosine phosphatase', group: 'capsule' },
    ],
    arrows: [
      [84, 286, 94, 388], // licB -> licA
      [122, 404, 160, 404], [208, 404, 246, 404], [294, 404, 332, 404], // licA -> licC -> licD1 -> licD2
      [166, 482, 208, 482], // tarJ -> tarI
      [352, 336, 386, 336], [340, 322, 366, 286], // lafA -> cpoA & lafA -> tacL
      [526, 404, 566, 404], [568, 388, 544, 286], // dltA -> dltC -> dltB
      [738, 286, 738, 328], [762, 344, 792, 344], [816, 358, 816, 390], [840, 406, 872, 406], // cps2E -> T -> F -> G -> I
      [884, 392, 834, 288], [850, 246, 886, 246], // repeat unit -> cps2J -> cps2H
      [996, 286, 996, 326], [1064, 344, 1014, 344], // cps2C -> cps2D <- cps2B
    ],
    notes: [
      { x: 227, y: 440, text: 'CHOLINE ACTIVATION & TA DECORATION (Lic)' },
      { x: 187, y: 518, text: 'CDP-RIBITOL SYNTHESIS (Tar)' },
      { x: 547, y: 444, text: 'D-ALANYLATION (Dlt)' },
      { x: 816, y: 448, text: 'CPS2 HEXASACCHARIDE ASSEMBLY' },
      { x: 1039, y: 396, text: 'CpsBCD TYROSINE-KINASE HUB' },
    ],
  },
];

function el(tag, attrs = {}, parent = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (parent) parent.appendChild(n);
  return n;
}

function drawShape(g, shape, col) {
  const f = col.fill, s = col.stroke, lt = col.light;
  switch (shape) {
    case 'seds': {
      for (let i = -16; i <= 16; i += 8) {
        el('rect', { x: i - 3.2, y: -22, width: 6.4, height: 44, rx: 3.2, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      }
      el('path', { d: 'M-14,-22 Q0,-32 14,-22', fill: 'none', stroke: s, 'stroke-width': 2 }, g);
      break;
    }
    case 'multiTM': {
      for (let i = -14; i <= 14; i += 7) {
        el('rect', { x: i - 2.8, y: -19, width: 5.6, height: 38, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      }
      break;
    }
    case 'multiTM4': {
      for (let i = -9; i <= 9; i += 6) {
        el('rect', { x: i - 2.4, y: -17, width: 4.8, height: 34, rx: 2.4, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      }
      break;
    }
    case 'bpbp': {
      el('rect', { x: -3, y: 12, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-11,14 L-9,-14 Q-15,-28 0,-32 Q15,-28 11,-14 L9,14 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('circle', { cx: 0, cy: -18, r: 5, fill: lt, stroke: s, 'stroke-width': 1 }, g);
      break;
    }
    case 'bpbpPasta': {
      el('rect', { x: -3, y: 14, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-11,16 L-10,-12 Q-14,-26 0,-30 Q14,-26 10,-12 L9,16 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 11, cy: -34, rx: 6, ry: 4.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 14, cy: -44, rx: 5.5, ry: 4, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'apbp': {
      el('rect', { x: -3, y: 16, width: 6, height: 42, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: 6, rx: 13, ry: 10, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-13,-2 Q-16,-28 0,-32 Q16,-28 13,-2 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'stalk': {
      el('rect', { x: -2.5, y: 14, width: 5, height: 42, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('rect', { x: -7, y: -26, width: 14, height: 42, rx: 7, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('line', { x1: -5, y1: -10, x2: 5, y2: -10, stroke: s, 'stroke-width': 1 }, g);
      el('line', { x1: -5, y1: 2, x2: 5, y2: 2, stroke: s, 'stroke-width': 1 }, g);
      break;
    }
    case 'bitopic': {
      el('rect', { x: -3, y: -16, width: 6, height: 34, rx: 3, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('circle', { cx: 0, cy: -22, r: 9, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 0, cy: 24, r: 8.5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'bitopicTop': {
      el('rect', { x: -2.8, y: 0, width: 5.6, height: 38, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -14, rx: 11, ry: 14, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'bitopicBot': {
      el('rect', { x: -2.8, y: -24, width: 5.6, height: 34, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: 20, rx: 11, ry: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'bitopicSm': {
      el('rect', { x: -2.6, y: -6, width: 5.2, height: 40, rx: 2.6, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -14, rx: 7.5, ry: 11, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'lyaseTM': {
      el('rect', { x: -2.6, y: 8, width: 5.2, height: 42, rx: 2.6, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('path', { d: 'M-11,-2 A12,12 0 1,1 11,-2 L6,10 L-6,10 Z', fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ftsX': {
      el('rect', { x: -13, y: -12, width: 9, height: 36, rx: 4, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: 4, y: -12, width: 9, height: 36, rx: 4, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-9,-12 Q0,-30 9,-12', fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'atpase': {
      el('rect', { x: -15, y: -8, width: 13, height: 16, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: 2, y: -8, width: 13, height: 16, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'pcsB': {
      el('path', { d: 'M-10,24 L-3,-8 L3,-8 L10,24', fill: 'none', stroke: s, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: -16, r: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-5,-20 L5,-12 M5,-20 L-5,-12', stroke: lt, 'stroke-width': 1.6 }, g);
      break;
    }
    case 'stkP': {
      el('rect', { x: -2.5, y: 24, width: 5, height: 42, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('circle', { cx: 0, cy: 76, r: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      for (let i = 0; i < 4; i++) {
        el('ellipse', { cx: 0, cy: 14 - i * 13, rx: 8.5, ry: 5.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      }
      break;
    }
    case 'mapZ': {
      el('rect', { x: -2.5, y: -58, width: 5, height: 48, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -68, rx: 9, ry: 7, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: -84, rx: 8, ry: 6, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M0,-10 C0,8 14,14 14,24', fill: 'none', stroke: s, 'stroke-width': 2.2 }, g);
      el('circle', { cx: 14, cy: 26, r: 6, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ftsK': {
      el('rect', { x: -8, y: -64, width: 16, height: 34, rx: 5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('line', { x1: 0, y1: -30, x2: 0, y2: -6, stroke: s, 'stroke-width': 2, 'stroke-dasharray': '3,2' }, g);
      el('circle', { cx: 0, cy: 10, r: 15, fill: lt, stroke: s, 'stroke-width': 2 }, g);
      el('circle', { cx: 0, cy: 10, r: 6, fill: '#faf7f2', stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ezrA': {
      el('rect', { x: -2.5, y: -66, width: 5, height: 36, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('path', { d: 'M0,-30 Q18,-10 10,16', fill: 'none', stroke: f, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M0,-30 Q18,-10 10,16', fill: 'none', stroke: s, 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
      break;
    }
    case 'ftsA': {
      el('path', { d: 'M-13,-8 Q-15,12 0,12 Q15,12 13,-8 Q7,-14 0,-6 Q-7,-14 -13,-8 Z', fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'sepF': {
      el('path', { d: 'M-14,-4 Q0,14 14,-4 Q0,4 -14,-4 Z', fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'ftsZ': {
      for (let i = -30; i <= 30; i += 15) {
        const dy = Math.round(Math.abs(i) * 0.12);
        el('circle', { cx: i, cy: dy, r: 9.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
        el('circle', { cx: i - 2.5, cy: dy - 2.5, r: 2.5, fill: lt, opacity: 0.7 }, g);
      }
      break;
    }
    case 'zapA': {
      el('rect', { x: -11, y: -4, width: 22, height: 8, rx: 4, fill: lt, stroke: s, 'stroke-width': 1.2, transform: 'rotate(24)' }, g);
      el('rect', { x: -11, y: -4, width: 22, height: 8, rx: 4, fill: lt, stroke: s, 'stroke-width': 1.2, transform: 'rotate(-24)' }, g);
      break;
    }
    case 'hexamer': {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(Math.cos(a) * 14).toFixed(1)},${(Math.sin(a) * 14).toFixed(1)}`);
      }
      el('polygon', { points: pts.join(' '), fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      el('circle', { cx: 0, cy: 0, r: 5, fill: lt, stroke: s, 'stroke-width': 1 }, g);
      break;
    }
    case 'coiled': {
      el('rect', { x: -18, y: -5, width: 36, height: 10, rx: 5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: -16, cy: 0, r: 6.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 16, cy: 0, r: 6.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'khp': {
      el('rect', { x: -12, y: -9, width: 24, height: 18, rx: 9, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-6,0 Q0,-6 6,0', fill: 'none', stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'scissor': {
      el('path', { d: 'M0,0 L12,-8 A14,14 0 1,0 12,8 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'cbp': {
      el('circle', { cx: 0, cy: -8, r: 10, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('rect', { x: -7, y: 2, width: 14, height: 5, rx: 2, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      el('rect', { x: -7, y: 8, width: 14, height: 5, rx: 2, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      break;
    }
    case 'periphMem': {
      el('ellipse', { cx: -7, cy: 0, rx: 10, ry: 9, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 7, cy: 0, rx: 10, ry: 9, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'enzyme': {
      el('rect', { x: -22, y: -12, width: 44, height: 24, rx: 12, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'globSm': {
      el('circle', { cx: 0, cy: 0, r: 10.5, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'glob':
    default: {
      el('circle', { cx: 0, cy: 0, r: 12.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
  }
}

function labelOffsetY(shape) {
  switch (shape) {
    case 'bpbp': case 'bpbpPasta': case 'apbp': case 'stalk': return -42;
    case 'stkP': return -36;
    case 'mapZ': return -102;
    case 'pcsB': return -34;
    case 'lyaseTM': case 'bitopicTop': return -34;
    case 'bitopicSm': return -32;
    case 'bitopic': return -36;
    case 'bitopicBot': return 42;
    case 'ftsK': return 34;
    case 'ezrA': return 28;
    case 'ftsX': return -28;
    case 'atpase': return 20;
    case 'ftsZ': return 24;
    case 'seds': case 'multiTM': case 'multiTM4': return 32;
    case 'cbp': return -24;
    case 'enzyme': return 4;
    default: return 24;
  }
}

let LAST_PROCESS = 'divisome';

export function renderEnvelopeMap(container, DB, { onSelectGene, onSelectComplex }) {
  const byGene = new Map();
  for (const g of Object.values(DB.genes)) byGene.set(g.gene.toLowerCase(), g);

  const state = { processId: LAST_PROCESS, stageId: 'all' };

  container.innerHTML = `
    <div class="map-page">
      <div class="map-hero">
        <div class="map-hero-text">
          <div class="eyebrow"><em>Streptococcus pneumoniae</em> D39 (Serotype 2) &middot; Interactive Envelope Atlas</div>
          <h1>Pneumococcal Cell Envelope Map</h1>
          <p class="map-lead">Four uncluttered process views sharing the same dividing-cell membrane architecture—so every integral membrane protein spans the bilayer in its true compartment. Hover any molecule for a TL;DR; click to inspect its structure and data.</p>
        </div>
        <div class="map-stats">
          <div class="stat"><span class="stat-n">${Object.keys(DB.genes).length}</span><span class="stat-l">Proteins</span></div>
          <div class="stat"><span class="stat-n">${Object.keys(DB.complexes).length}</span><span class="stat-l">AF3 Complexes</span></div>
          <div class="stat"><span class="stat-n">${DB.edges.length.toLocaleString()}</span><span class="stat-l">Interactions</span></div>
        </div>
      </div>

      <div class="map-toolbar">
        <div class="process-bar" role="tablist" aria-label="Envelope processes">
          ${PROCESS_VIEWS.map((pv) => `
            <button class="process-tab${pv.id === state.processId ? ' on' : ''}" data-proc="${pv.id}" role="tab" aria-selected="${pv.id === state.processId}">
              <span>${pv.title}</span><span class="pt-n">${pv.nodes.length}</span>
            </button>`).join('')}
        </div>
        <div class="stage-bar" id="stage-bar" hidden></div>
      </div>

      <div class="stage-caption" id="stage-caption"></div>
      <div class="pw-link-bar" id="pw-link-bar" hidden>
        <span>Inspect complete SNFG LTA/WTA &amp; serotype 2 CPS enzymatic cascades, precursor synthesis, and PG/division integration.</span>
        <a class="btn primary-sm" href="#pathways">Open full SNFG LTA/WTA &amp; CPS Pathways &rarr;</a>
      </div>

      <div class="map-canvas-wrap">
        <svg id="envelope-svg" viewBox="0 0 1180 556" role="img" aria-label="Interactive cell envelope process map"></svg>
        <div class="map-tooltip" id="map-tooltip" hidden></div>
      </div>

      <div class="map-footer-grid">
        <div class="map-legend-card">
          <h3>Whole-Machinery 3D Assemblies <span class="badge clash" style="font-size:10.5px;margin-left:4px">Placed &middot; Not Docked</span></h3>
          <p class="muted-sm">AlphaFold monomers oriented upright inside a shared 30 &Aring; membrane slab for spatial scale and topology.</p>
          <div class="cx-chip-list">
            <a class="cx-chip" href="#assembly/divisome"><span class="cx-chip-name">Septal Divisome &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.divisome.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/elongasome"><span class="cx-chip-name">Elongasome &amp; aPBPs &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.elongasome.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/capsule"><span class="cx-chip-name">Serotype 2 Capsule (cps2) &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.capsule.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/teichoic"><span class="cx-chip-name">Teichoic Acid &amp; Dlt &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.teichoic.members.length} subunits &middot; 3D bilayer slab</span></a>
          </div>
        </div>
        <div class="map-legend-card">
          <h3>Validated AF3-Docked Subcomplexes (ipTM &gt; 0.4)</h3>
          <p class="muted-sm">Dashed halos on the Divisome and Elongasome maps link to computationally predicted atomic interfaces.</p>
          <div class="cx-chip-list">
            ${Object.values(DB.complexes).map((c) => `
              <a class="cx-chip" href="#complex/${encodeURIComponent(c.id)}">
                <span class="cx-chip-name">${c.name}</span>
                <span class="cx-chip-meta">${c.chains.length} chains${c.af3_result?.iptm != null ? ` &middot; ipTM ${c.af3_result.iptm}` : ''} &middot; ${c.stage}</span>
              </a>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  const svg = container.querySelector('#envelope-svg');
  const tooltip = container.querySelector('#map-tooltip');
  const captionEl = container.querySelector('#stage-caption');
  const pwLinkBar = container.querySelector('#pw-link-bar');
  const stageBar = container.querySelector('#stage-bar');
  const wrap = container.querySelector('.map-canvas-wrap');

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
  function hideTooltip() { tooltip.hidden = true; }

  function drawView() {
    const pv = PROCESS_VIEWS.find((x) => x.id === state.processId) || PROCESS_VIEWS[0];
    LAST_PROCESS = pv.id;
    svg.innerHTML = '';
    captionEl.textContent = pv.caption;
    if (pwLinkBar) pwLinkBar.hidden = pv.id !== 'polymers';

    // Optional cell-cycle stage filter bar (Divisome view)
    if (pv.stages && pv.stages.length) {
      stageBar.hidden = false;
      stageBar.innerHTML = `<span class="bar-label">Stage</span>` + pv.stages.map((st) => `
        <button class="stage-pill${st.id === state.stageId ? ' on' : ''}" data-stage="${st.id}">${st.label}</button>`).join('');
      stageBar.querySelectorAll('.stage-pill').forEach((b) => {
        b.onclick = () => { state.stageId = b.dataset.stage; applyStage(); };
      });
    } else {
      stageBar.hidden = true;
      state.stageId = 'all';
    }

    // ---- DEFS ----
    const defs = el('defs', {}, svg);
    const pgGrad = el('linearGradient', { id: 'pgGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#f5ebd6', 'stop-opacity': '0.28' }, pgGrad);
    el('stop', { offset: '100%', 'stop-color': '#ebd9b5', 'stop-opacity': '0.58' }, pgGrad);

    const cytoGrad = el('linearGradient', { id: 'cytoGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#eef3f8', 'stop-opacity': '0.8' }, cytoGrad);
    el('stop', { offset: '100%', 'stop-color': '#faf8f4', 'stop-opacity': '0.45' }, cytoGrad);

    const pat = el('pattern', { id: 'pgMesh', width: 28, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
    el('line', { x1: 0, y1: 7, x2: 28, y2: 7, stroke: '#d4bc8c', 'stroke-width': 1.2, opacity: 0.55 }, pat);
    el('line', { x1: 14, y1: 0, x2: 14, y2: 14, stroke: '#c7aa72', 'stroke-width': 0.9, 'stroke-dasharray': '2,2', opacity: 0.45 }, pat);

    const marker = el('marker', {
      id: 'arrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
    }, defs);
    el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#7f8a99' }, marker);

    // ---- SHARED MEMBRANE & ENVELOPE ANATOMY ----
    const bg = el('g', { class: 'map-anatomy' }, svg);

    // Optional capsule halo on the right half of View 4
    if (pv.id === 'polymers') {
      el('path', {
        d: 'M 685,78 Q 925,18 1166,78 L 1166,86 L 685,86 Z',
        fill: '#f1dff1', opacity: 0.72,
      }, bg);
      el('text', { x: 925, y: 42, 'text-anchor': 'middle', class: 'layer-tag', fill: '#7b4579' }, bg).textContent = 'SEROTYPE 2 CAPSULAR POLYSACCHARIDE LAYER';
      // Subtle vertical divider between TA (left) and Capsule (right)
      el('line', { x1: 660, y1: 78, x2: 660, y2: 536, stroke: '#ddd6c7', 'stroke-width': 1.2, 'stroke-dasharray': '5,5' }, bg);
    }

    el('text', { x: 18, y: 24, class: 'layer-tag' }, bg).textContent = 'EXTRACELLULAR SURFACE';

    // PG wall (with optional septal dip on Divisome view)
    const pgPath = pv.septumDip
      ? 'M 14,78 L 1166,78 L 1166,192 L 850,192 C 790,192 750,218 615,218 C 480,218 440,192 380,192 L 14,192 Z'
      : 'M 14,78 L 1166,78 L 1166,192 L 14,192 Z';
    el('path', { d: pgPath, fill: 'url(#pgGrad)', stroke: '#d9c296', 'stroke-width': 1.2 }, bg);
    el('path', { d: pgPath, fill: 'url(#pgMesh)' }, bg);
    el('text', { x: 18, y: 96, class: 'layer-tag' }, bg).textContent = 'PEPTIDOGLYCAN (PG) CELL WALL';

    // Subtle WTA chains above PG
    for (let x = 70; x < 1140; x += 110) {
      if (pv.id === 'polymers' && x > 650) continue;
      el('path', { d: `M${x},78 q-5,-11 0,-22 q5,-11 0,-22`, fill: 'none', stroke: '#cbb282', 'stroke-width': 1.4, opacity: 0.6 }, bg);
      el('circle', { cx: x, cy: 34, r: 2.5, fill: '#cbb282', opacity: 0.7 }, bg);
    }

    // Cytoplasm
    const cytoPath = pv.septumDip
      ? 'M 14,268 L 380,268 C 440,268 480,286 615,286 C 750,286 790,268 850,268 L 1166,268 L 1166,544 L 14,544 Z'
      : 'M 14,268 L 1166,268 L 1166,544 L 14,544 Z';
    el('path', { d: cytoPath, fill: 'url(#cytoGrad)' }, bg);
    el('text', { x: 18, y: 534, class: 'layer-tag' }, bg).textContent = 'CYTOPLASM';

    // Cytoplasmic membrane lipid bilayer
    const outerM = pv.septumDip
      ? 'M 14,228 L 380,228 C 440,228 480,246 615,246 C 750,246 790,228 850,228 L 1166,228'
      : 'M 14,228 L 1166,228';
    const innerM = pv.septumDip
      ? 'M 14,268 L 380,268 C 440,268 480,286 615,286 C 750,286 790,268 850,268 L 1166,268'
      : 'M 14,268 L 1166,268';
    const bandM = pv.septumDip
      ? 'M 14,228 L 380,228 C 440,228 480,246 615,246 C 750,246 790,228 850,228 L 1166,228 L 1166,268 L 850,268 C 790,268 750,286 615,286 C 480,286 440,268 380,268 L 14,268 Z'
      : 'M 14,228 L 1166,228 L 1166,268 L 14,268 Z';
    el('path', { d: bandM, fill: '#f7e6c4', opacity: 0.88 }, bg);
    el('path', { d: outerM, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
    el('path', { d: innerM, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
    el('text', { x: 18, y: 252, class: 'layer-tag mem-tag' }, bg).textContent = 'MEMBRANE';

    // Zone titles
    for (const z of (pv.zones || [])) {
      el('text', { x: z.x, y: 64, 'text-anchor': 'middle', class: z.cls }, bg).textContent = z.text;
    }

    // Pathway arrows
    for (const [x1, y1, x2, y2] of (pv.arrows || [])) {
      el('line', { x1, y1, x2, y2, stroke: '#7f8a99', 'stroke-width': 1.4, 'marker-end': 'url(#arrow)', opacity: 0.85 }, bg);
    }

    // Sub-annotations
    for (const n of (pv.notes || [])) {
      el('text', { x: n.x, y: n.y, 'text-anchor': 'middle', class: 'subpanel-tag' }, bg).textContent = n.text;
    }

    // ---- COMPLEX HALOS ----
    const haloLayer = el('g', { class: 'map-halos' }, svg);
    const haloEls = new Map();
    for (const h of (pv.halos || [])) {
      const c = DB.complexes[h.id];
      if (!c) continue;
      const col = GROUP_COLORS[h.group] || GROUP_COLORS.divisome;
      const g = el('g', { class: 'cx-halo', 'data-cx': h.id, tabindex: '0', role: 'button', 'aria-label': `Complex ${c.name}` }, haloLayer);
      el('rect', {
        x: h.x, y: h.y, width: h.w, height: h.h, rx: 12,
        fill: col.light, 'fill-opacity': h.nested ? '0.45' : '0.35',
        stroke: col.fill, 'stroke-width': h.nested ? 1.2 : 1.5,
        'stroke-dasharray': h.nested ? '3,3' : '5,4',
      }, g);
      el('text', {
        x: h.x + 8, y: h.nested ? h.y + h.h - 6 : h.y + 13,
        class: 'halo-label', fill: col.stroke,
      }, g).textContent = h.label;

      g.addEventListener('mouseenter', (ev) => showTooltip(ev, {
        title: c.name,
        sub: `AF3 Complex · ${c.chains.length} chains · ${c.stage}`,
        body: (c.does || '').replace(/\*/g, ''),
        hint: 'Click to open 3D complex & interface contacts',
      }));
      g.addEventListener('mousemove', moveTooltip);
      g.addEventListener('mouseleave', hideTooltip);
      g.addEventListener('click', (ev) => { ev.stopPropagation(); onSelectComplex(h.id); });
      haloEls.set(h.id, g);
    }

    // ---- PROTEIN NODES ----
    const nodeLayer = el('g', { class: 'map-nodes' }, svg);
    const nodeEls = new Map();
    for (const spec of pv.nodes) {
      const geneObj = byGene.get(spec.gene.toLowerCase());
      if (!geneObj) continue;
      const col = GROUP_COLORS[spec.group] || GROUP_COLORS.divisome;

      const g = el('g', {
        class: 'mol-node',
        transform: `translate(${spec.x},${spec.y})`,
        'data-gene': geneObj.gene,
        tabindex: '0', role: 'button', 'aria-label': `${geneObj.gene} (${geneObj.locus})`,
      }, nodeLayer);

      el('circle', { cx: 0, cy: 0, r: 22, class: 'mol-glow', fill: col.fill }, g);
      drawShape(g, spec.shape, col);
      el('text', {
        x: 0, y: labelOffsetY(spec.shape), 'text-anchor': 'middle',
        class: spec.shape === 'enzyme' ? 'mol-label inside' : 'mol-label',
      }, g).textContent = geneObj.gene;

      const topoStr = [
        geneObj.topology?.call,
        geneObj.topology?.n_tm ? `${geneObj.topology.n_tm} TM` : null,
        `${geneObj.aa} aa`,
      ].filter(Boolean).join(' · ');

      g.addEventListener('mouseenter', (ev) => showTooltip(ev, {
        title: geneObj.gene,
        locus: geneObj.locus,
        sub: `${spec.zone} · ${topoStr}`,
        body: (geneObj.tldr || geneObj.protein_name || '').replace(/\*/g, '').slice(0, 165),
        hint: 'Click to open protein page & 3D AlphaFold structure',
      }));
      g.addEventListener('mousemove', moveTooltip);
      g.addEventListener('mouseleave', hideTooltip);
      g.addEventListener('click', (ev) => { ev.stopPropagation(); onSelectGene(geneObj.gene); });
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelectGene(geneObj.gene); } });

      nodeEls.set(geneObj.gene.toLowerCase(), g);
    }

    function applyStage() {
      if (!pv.stages) return;
      const st = pv.stages.find((s) => s.id === state.stageId) || pv.stages[0];
      const gs = st.genes ? new Set(st.genes.map((x) => x.toLowerCase())) : null;
      const cs = st.complexes ? new Set(st.complexes) : null;
      stageBar.querySelectorAll('.stage-pill').forEach((b) => b.classList.toggle('on', b.dataset.stage === st.id));
      for (const [k, elG] of nodeEls.entries()) {
        const on = !gs || gs.has(k);
        elG.classList.toggle('dim', !on);
        elG.classList.toggle('lit-stage', on && !!gs);
      }
      for (const [cid, elH] of haloEls.entries()) {
        elH.classList.toggle('dim', !!cs && !cs.has(cid));
      }
    }
    applyStage();
  }

  container.querySelectorAll('.process-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.processId = btn.dataset.proc;
      state.stageId = 'all';
      container.querySelectorAll('.process-tab').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      drawView();
    });
  });

  drawView();
}

export function getGeneMapZone(geneName) {
  const key = String(geneName || '').toLowerCase();
  for (const pv of PROCESS_VIEWS) {
    const hit = pv.nodes.find((n) => n.gene.toLowerCase() === key);
    if (hit) {
      return {
        zone: `${pv.title.replace(/^\d+\.\s*/, '')} · ${hit.zone}`,
        group: hit.group,
        color: GROUP_COLORS[hit.group] || GROUP_COLORS.divisome,
        stages: [pv.title.replace(/^\d+\.\s*/, '')],
      };
    }
  }
  return null;
}
