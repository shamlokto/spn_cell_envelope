// Interactive process-split cross-section maps of the Streptococcus pneumoniae D39 (serotype 2) cell envelope.
// Reuses one consistent anatomical template (Extracellular / PG Wall -> Cytoplasmic Membrane Bilayer -> Cytoplasm)
// across 5 uncluttered process views so every membrane protein physically spans the bilayer.

import { ASSEMBLIES } from './assemblies.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Standard bacterial protein nomenclature (upright capitalized first letter; PBP uppercase).
const PROTEIN_OVERRIDES = {
  pbp1a: 'PBP1a', pbp1b: 'PBP1b', pbp2a: 'PBP2a', pbp2b: 'PBP2b', pbp2x: 'PBP2x',
  aatb_ta: 'AatB',
};
export function formatProteinName(gene) {
  if (!gene) return '';
  const low = String(gene).toLowerCase();
  if (PROTEIN_OVERRIDES[low]) return PROTEIN_OVERRIDES[low];
  return gene.charAt(0).toUpperCase() + gene.slice(1);
}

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

// Shared anatomical template across all 5 views (viewBox 0 0 1180 612):
// PG cell wall: y = 68..184 (dipping to 210 at midcell on Divisome)
// Cytoplasmic membrane bilayer: y = 220..262 (dipping to 238..280 at midcell on Divisome)
// Cytoplasm: y = 262..606

const PROCESS_VIEWS = [
  {
    id: 'divisome',
    title: '1. Divisome & Division',
    count: 29,
    septumDip: true,
    caption: 'Midcell Z-ring positioning, septal PG synthesis (FtsW–PBP2x and DivIB–DivIC–FtsL), FtsEX–PcsB cell separation, StkP/PhpP and WalRK signaling, and chromosome segregation (Briggs et al. 2021).',
    zones: [
      { x: 215, text: 'POSITIONING & CHROMOSOME COUPLING', cls: 'zone-h div' },
      { x: 622, text: 'SEPTAL DIVISOME & Z-RING (INNER RING)', cls: 'zone-h div' },
      { x: 1008, text: 'SIGNALING & REMODELING', cls: 'zone-h pbp' },
    ],
    subpanels: [
      { x: 404, y: 318, w: 422, h: 138, title: 'Z-RING & EARLY DIVISOME' },
      { x: 52,  y: 416, w: 332, h: 112, title: 'CHROMOSOME REPLICATION & SEGREGATION' },
      { x: 472, y: 470, w: 288, h: 80,  title: 'RNA & GROWTH REGULATORS' },
    ],
    tethers: [
      [548, 280, 548, 344], // inner leaflet -> FtsA
      [632, 280, 632, 344], // inner leaflet -> SepF
      [548, 378, 574, 404], // FtsA -> FtsZ
      [632, 378, 610, 404], // SepF -> FtsZ
      [638, 418, 678, 418], // FtsZ -> ZapA
      [482, 386, 526, 368], // DivIVA -> FtsA/Z-ring
      [756, 386, 718, 408], // GpsB -> Z-ring
    ],
    halos: [
      { id: 'divibc-ftsl', label: 'DivIB–DivIC–FtsL', x: 374, y: 126, w: 180, h: 164, group: 'divisome' },
      { id: 'ftsw-pbp2x',  label: 'FtsW–PBP2x',       x: 566, y: 110, w: 146, h: 182, group: 'divisome' },
      { id: 'ftsex-pcsb',  label: 'FtsEX–PcsB',       x: 724, y: 94,  w: 144, h: 234, group: 'divisome' },
    ],
    stages: [
      { id: 'all',    label: 'All Divisome',   genes: null, complexes: null },
      { id: 'early',  label: 'Early Z-Ring',   genes: ['mapZ','ftsZ','ftsA','sepF','ezrA','zapA','divIVA','ccrZ','rocS','parB','smc','khpA','khpB','engB'], complexes: [] },
      { id: 'septal', label: 'Septal Closure', genes: ['ftsW','pbp2x','divIB','divIC','ftsL','stkP','phpP','gpsB','ftsZ','ftsA','ezrA','ftsK'], complexes: ['ftsw-pbp2x','divibc-ftsl'] },
      { id: 'split',  label: 'Splitting',      genes: ['walK','walR','ftsE','ftsX','pcsB','lytB','divIVA','mapZ'], complexes: ['ftsex-pcsb'] },
    ],
    nodes: [
      // Extracellular / PG
      { gene: 'pcsB',   x: 822, y: 162, shape: 'pcsB',       zone: 'Septal remodeling (FtsEX–PcsB)', group: 'hydrolase' },
      { gene: 'lytB',   x: 1084, y: 124, shape: 'cbp',       zone: 'Polar chain dispersal', group: 'hydrolase' },
      // Membrane-spanning (ALL physically span the bilayer y = 220..262, dipping to 238..280 at midcell)
      { gene: 'mapZ',   x: 118, y: 292, shape: 'mapZ',       zone: 'Equatorial positioning', group: 'divisome' },
      { gene: 'ezrA',   x: 208, y: 310, shape: 'ezrA',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'ftsK',   x: 298, y: 304, shape: 'ftsK',       zone: 'Septal DNA translocation', group: 'divisome' },
      { gene: 'divIB',  x: 406, y: 214, shape: 'bitopicTop', zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'divIC',  x: 466, y: 222, shape: 'bitopicSm',  zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'ftsL',   x: 524, y: 222, shape: 'bitopicSm',  zone: 'Septal divisome (inner ring)', group: 'divisome' },
      { gene: 'ftsW',   x: 604, y: 252, shape: 'seds',       zone: 'Septal divisome (inner ring)', group: 'divisome', labelDy: 38 },
      { gene: 'pbp2x',  x: 672, y: 204, shape: 'bpbpPasta',  zone: 'Septal divisome (inner ring)', group: 'PBP', labelDy: -55 },
      { gene: 'ftsX',   x: 766, y: 248, shape: 'ftsX',       zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome' },
      { gene: 'stkP',   x: 938, y: 194, shape: 'stkP',       zone: 'Septal signaling (Ser/Thr kinase)', group: 'divisome' },
      { gene: 'walK',   x: 1054, y: 248, shape: 'bitopicBot', zone: 'WalRK cell-wall TCS (Type I kinase)', group: 'divisome' },
      // Cytoplasmic — FtsE & Signaling
      { gene: 'ftsE',   x: 766, y: 300, shape: 'atpase',     zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome', labelDy: 24 },
      { gene: 'phpP',   x: 938, y: 356, shape: 'glob',       zone: 'StkP cognate phosphatase', group: 'divisome' },
      { gene: 'walR',   x: 1054, y: 356, shape: 'glob',      zone: 'WalRK cell-wall response regulator', group: 'divisome' },
      // Cytoplasmic — Z-ring & Early Divisome (grouped tightly below septum)
      { gene: 'divIVA', x: 458, y: 386, shape: 'coiled',     zone: 'Polar & septal curvature scaffold', group: 'divisome' },
      { gene: 'ftsA',   x: 548, y: 360, shape: 'ftsA',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'sepF',   x: 632, y: 360, shape: 'sepF',       zone: 'Z-ring & membrane tether', group: 'divisome' },
      { gene: 'ftsZ',   x: 590, y: 418, shape: 'ftsZ',       zone: 'Z-ring protofilament', group: 'divisome' },
      { gene: 'zapA',   x: 698, y: 418, shape: 'zapA',       zone: 'Z-ring cross-linker', group: 'divisome' },
      { gene: 'gpsB',   x: 778, y: 386, shape: 'hexamer',    zone: 'Divisome scaffold', group: 'divisome' },
      // Cytoplasmic — Chromosome Replication & Segregation (directly below FtsK)
      { gene: 'ccrZ',   x: 96,  y: 472, shape: 'glob',       zone: 'Replication–division coupling', group: 'divisome' },
      { gene: 'rocS',   x: 174, y: 472, shape: 'glob',       zone: 'Chromosome segregation', group: 'divisome' },
      { gene: 'parB',   x: 252, y: 472, shape: 'glob',       zone: 'Chromosome partitioning', group: 'divisome' },
      { gene: 'smc',    x: 334, y: 472, shape: 'coiled',     zone: 'Chromosome condensin', group: 'divisome' },
      // Cytoplasmic — RNA & Growth Regulators
      { gene: 'khpA',   x: 526, y: 508, shape: 'khp',        zone: 'RNA-binding elongation regulator', group: 'divisome' },
      { gene: 'khpB',   x: 616, y: 508, shape: 'khp',        zone: 'RNA-binding elongation regulator', group: 'divisome' },
      { gene: 'engB',   x: 706, y: 508, shape: 'glob',       zone: 'Ribosome-biogenesis GTPase', group: 'divisome' },
    ],
    arrows: [
      [938, 294, 938, 336],  // StkP <-> PhpP
      [1054, 294, 1054, 336], // WalK -> WalR
    ],
    notes: [],
  },

  {
    id: 'elongasome',
    title: '2. Elongasome & PBPs',
    count: 23,
    septumDip: false,
    caption: 'Peripheral PG elongation (Rod complex, CozEa/b, CopD, and MpgA/B), class A PBPs and regulators (GarP–PBP1a, MacP–PBP2a, and PBP1b), carboxypeptidases (DacB/C), PG modification (PgdA/OatA), Sortase A, and surface hydrolases.',
    zones: [
      { x: 255, text: 'PERIPHERAL ELONGASOME (OUTER RING)', cls: 'zone-h elong' },
      { x: 690, text: 'CLASS A PBPs & REGULATORS', cls: 'zone-h pbp' },
      { x: 1025, text: 'MODIFICATION, SORTING & HYDROLASES', cls: 'zone-h pbp' },
    ],
    halos: [
      { id: 'rod-complex', label: 'Rod complex (AF3)', x: 76,  y: 118, w: 332, h: 198, group: 'elongasome' },
      { id: 'roda-pbp2b',  label: 'RodA–PBP2b',        x: 144, y: 134, w: 122, h: 174, group: 'elongasome', nested: true },
      { id: 'garp-pbp1a',  label: 'GarP–PBP1a',        x: 628, y: 112, w: 126, h: 176, group: 'PBP' },
    ],
    nodes: [
      // Extracellular / PG wall
      { gene: 'lytA',   x: 205, y: 102, shape: 'cbp',        zone: 'Major autolysin (amidase)', group: 'hydrolase' },
      { gene: 'lytC',   x: 330, y: 102, shape: 'cbp',        zone: 'Choline-binding muramidase', group: 'hydrolase' },
      { gene: 'cbpD',   x: 455, y: 102, shape: 'cbp',        zone: 'Fratricide CHAP hydrolase', group: 'hydrolase' },
      { gene: 'dacB',   x: 774, y: 98,  shape: 'scissor',    zone: 'Lipoprotein L,D-carboxypeptidase', group: 'PBP', labelDy: 24 },
      { gene: 'dacC',   x: 874, y: 98,  shape: 'scissor',    zone: 'D,D-carboxypeptidase (DacA / PBP3)', group: 'PBP', labelDy: 24 },
      // Membrane-spanning (ALL 18 physically span the bilayer y = 220..262)
      { gene: 'cozEa',  x: 112, y: 241, shape: 'multiTM',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'rodA',   x: 178, y: 241, shape: 'seds',       zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'pbp2b',  x: 236, y: 198, shape: 'bpbp',       zone: 'Peripheral elongasome', group: 'PBP' },
      { gene: 'mreC',   x: 288, y: 198, shape: 'stalk',      zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'mreD',   x: 336, y: 241, shape: 'multiTM',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'rodZ',   x: 388, y: 238, shape: 'bitopic',    zone: 'Peripheral elongasome', group: 'elongasome' },
      { gene: 'cozEb',  x: 446, y: 241, shape: 'multiTM',    zone: 'Elongasome paralog', group: 'elongasome' },
      { gene: 'copD',   x: 498, y: 230, shape: 'bitopicTop', zone: 'PBP1a/PBP2b coordinator', group: 'elongasome', labelDy: -42 },
      { gene: 'mpgA',   x: 548, y: 204, shape: 'lyaseTM',    zone: 'Peripheral PG muramidase', group: 'elongasome', labelDy: -38 },
      { gene: 'mpgB',   x: 602, y: 204, shape: 'lyaseTM',    zone: 'Membrane PG muramidase (Pmp23)', group: 'hydrolase', labelDy: -38 },
      { gene: 'garP',   x: 656, y: 238, shape: 'bitopic',    zone: 'PBP1a regulator', group: 'PG_synthesis' },
      { gene: 'pbp1a',  x: 718, y: 198, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'macP',   x: 780, y: 248, shape: 'bitopicBot', zone: 'PBP2a activator', group: 'PG_synthesis' },
      { gene: 'pbp2a',  x: 834, y: 198, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'pbp1b',  x: 900, y: 198, shape: 'apbp',       zone: 'Class A PBP (bifunctional)', group: 'PBP' },
      { gene: 'pgdA',   x: 970, y: 218, shape: 'bitopicTop', zone: 'PG GlcNAc N-deacetylase', group: 'PG_modification' },
      { gene: 'oatA',   x: 1040, y: 241, shape: 'multiTM',   zone: 'PG MurNAc O-acetyltransferase', group: 'PG_modification' },
      { gene: 'srtA',   x: 1110, y: 218, shape: 'bitopicTop', zone: 'LPxTG surface-protein Sortase A', group: 'PG_modification' },
    ],
    arrows: [],
    notes: [
      { x: 590, y: 372, text: 'All 18 integral membrane proteins span the cytoplasmic bilayer; DacB (lipoprotein) and DacC (C-terminal amphipathic helix) anchor to the outer leaflet.' },
    ],
  },

  {
    id: 'precursors',
    title: '3. PG Precursors & Und-P',
    septumDip: false,
    caption: 'Peptidoglycan precursor synthesis and Und-P carrier recycling: hexosamine synthesis (Fru-6-P to UDP-GlcNAc), the soluble Mur cascade (UDP-GlcNAc to Park\'s nucleotide), D-amino acid supply, Lipid I/II assembly and modification, Lipid II flipping by MurJ, and Und-P recovery.',
    zones: [
      { x: 280, text: 'LIPID I / II SYNTHESIS & MODIFICATION', cls: 'zone-h pbp' },
      { x: 640, text: 'LIPID II FLIPPING & PG POLYMERIZATION', cls: 'zone-h div' },
      { x: 965, text: 'UND-P CARRIER RECYCLING', cls: 'zone-h elong' },
    ],
    subpanels: [
      { x: 42,  y: 390, w: 414, h: 86, title: 'HEXOSAMINE PATHWAY' },
      { x: 486, y: 390, w: 604, h: 86, title: 'D-AMINO ACID PRECURSORS' },
      { x: 42,  y: 488, w: 912, h: 90, title: 'SOLUBLE MUR CASCADE (UDP-MurNAc-PENTAPEPTIDE)' },
    ],
    metabolites: [
      // Outer leaflet / PG wall
      { x: 640, y: 176, w: 102, label: 'Lipid II (out)', key: true },
      { x: 814, y: 176, w: 66,  label: 'Und-PP', key: true },
      { x: 994, y: 176, w: 58,  label: 'Und-P', key: true },
      // Inner leaflet Lipid I / II & Und-P pool
      { x: 106, y: 302, w: 66,  label: 'Und-P', key: true },
      { x: 282, y: 302, w: 64,  label: 'Lipid I', key: true },
      { x: 468, y: 302, w: 68,  label: 'Lipid II', key: true },
      { x: 572, y: 302, w: 86,  label: 'Mod. Lipid II', key: true },
      { x: 1074, y: 302, w: 72, label: 'Und-P (in)', key: true },
      // De novo Und-PP
      { x: 782, y: 342, w: 80,  label: 'FPP + 8 IPP' },
      { x: 996, y: 342, w: 64,  label: 'Und-PP' },
      // Hexosamine pathway (Row 1 Left)
      { x: 76,  y: 460, w: 58,  label: 'Fru-6-P' },
      { x: 184, y: 460, w: 68,  label: 'GlcN-6-P' },
      { x: 294, y: 460, w: 68,  label: 'GlcN-1-P' },
      { x: 406, y: 460, w: 86,  label: 'UDP-GlcNAc', key: true },
      // D-Amino acid supply (Row 1 Right)
      { x: 518, y: 460, w: 48,  label: 'L-Glu' },
      { x: 636, y: 460, w: 50,  label: 'D-Glu', key: true },
      { x: 752, y: 460, w: 48,  label: 'L-Ala' },
      { x: 874, y: 460, w: 50,  label: 'D-Ala' },
      { x: 1030, y: 460, w: 80, label: 'D-Ala-D-Ala', key: true },
      // Soluble Mur cascade (Row 2)
      { x: 192, y: 560, w: 100, label: 'UDP-GlcNAc-EP' },
      { x: 334, y: 560, w: 88,  label: 'UDP-MurNAc', key: true },
      { x: 462, y: 560, w: 56,  label: '-L-Ala' },
      { x: 586, y: 560, w: 58,  label: '-D-Glu' },
      { x: 710, y: 560, w: 56,  label: '-L-Lys' },
      { x: 874, y: 560, w: 120, label: 'UDP-MurNAc-5P', key: true },
    ],
    rxns: [
      // Hexosamine: Fru-6-P -> GlcN-6-P -> GlcN-1-P -> UDP-GlcNAc
      { d: 'M 106,460 L 146,460' },
      { d: 'M 220,460 L 256,460' },
      { d: 'M 330,460 L 359,460' },
      // UDP-GlcNAc feeds MurG (up) AND MurA/Z (down-left)
      { d: 'M 396,446 L 396,356 L 372,324', dashed: true },
      { d: 'M 406,474 L 406,482 L 54,482 L 54,560 L 138,560' },
      // Mur cascade: UDP-GlcNAc-EP -> UDP-MurNAc -> -L-Ala -> -D-Glu -> -L-Lys -> UDP-MurNAc-5P
      { d: 'M 244,560 L 286,560' },
      { d: 'M 380,560 L 430,560' },
      { d: 'M 492,560 L 553,560' },
      { d: 'M 617,560 L 678,560' },
      { d: 'M 740,560 L 810,560' },
      // D-Amino acid feeds: L-Glu -> D-Glu -> MurD; L-Ala -> D-Ala -> D-Ala-D-Ala -> MurF
      { d: 'M 544,460 L 607,460' },
      { d: 'M 636,474 L 636,482 L 524,482 L 524,510', dashed: true },
      { d: 'M 778,460 L 845,460' },
      { d: 'M 901,460 L 986,460' },
      { d: 'M 1030,474 L 1030,528 L 806,528', dashed: true },
      // Park's nucleotide (UDP-MurNAc-5P) -> MraY along clean bottom/left track
      { d: 'M 874,574 L 874,592 L 24,592 L 24,264 L 180,264', label: "Park's nucleotide → MraY", lx: 470, ly: 588 },
      // Inner leaflet: Und-P -> MraY -> Lipid I -> MurG -> Lipid II -> Mod. Lipid II -> MurJ
      { d: 'M 140,302 L 184,274' },
      { d: 'M 222,270 L 254,292' },
      { d: 'M 316,302 L 430,302' },
      { d: 'M 504,302 L 526,302' },
      // MurT/GatD & MurM/MurN catalysis ticks up to Lipid II
      { d: 'M 468,342 L 468,318', dashed: true },
      { d: 'M 596,342 L 578,318', dashed: true },
      // Mod. Lipid II -> MurJ -> Lipid II (out)
      { d: 'M 616,302 L 640,280 L 640,192' },
      // Lipid II (out) -> Nascent PG strand & releases Und-PP (out)
      { d: 'M 640,162 Q 638,136 622,124' },
      { d: 'M 692,176 L 777,176', label: 'SEDS / aPBPs', lx: 734, ly: 168 },
      // Und-PP (out) -> UppP/PgpB -> Und-P (out) -> UptA/PopT -> Und-P (in)
      { d: 'M 848,176 Q 906,154 961,176', label: '−Pi', lx: 906, ly: 156 },
      { d: 'M 1024,176 L 1074,176 L 1074,286' },
      // De novo UppS: FPP + 8 IPP -> Und-PP -> feeds Und-PP pool
      { d: 'M 824,342 L 960,342' },
      { d: 'M 996,328 L 996,294 L 908,294 L 878,270', dashed: true },
      // Und-P recycling return track (inner leaflet)
      { d: 'M 1074,316 L 1074,380 L 106,380 L 106,318', dashed: true, label: 'Und-P recycling (shared with TA & CPS)', lx: 786, ly: 376 },
    ],
    halos: [],
    nodes: [
      // Membrane-spanning (ALL 6 integral membrane proteins physically span y = 220..262!)
      { gene: 'mraY',   x: 204, y: 241, shape: 'multiTM',    zone: 'Lipid I synthase (10-TM)', group: 'PG_synthesis', labelDy: -30 },
      { gene: 'murJ',   x: 640, y: 241, shape: 'seds',       zone: 'Lipid II flippase (14-TM)', group: 'PG_synthesis', labelDy: 38 },
      { gene: 'uppP',   x: 868, y: 241, shape: 'multiTM',    zone: 'Und-PP phosphatase (recycling)', group: 'PG_synthesis', labelDy: 36 },
      { gene: 'pgpB',   x: 944, y: 241, shape: 'multiTM',    zone: 'Redundant PAP2 Und-PP phosphatase', group: 'PG_synthesis', labelDy: 36 },
      { gene: 'uptA',   x: 1034, y: 241, shape: 'multiTM4',  zone: 'DedA Und-P flippase', group: 'PG_synthesis', labelDy: -28 },
      { gene: 'popT',   x: 1114, y: 241, shape: 'multiTM',   zone: 'DUF368 Und-P flippase (redundant with UptA)', group: 'PG_synthesis', labelDy: -30 },
      // Inner-leaflet peripheral & modifying enzymes
      { gene: 'murG',   x: 372, y: 302, shape: 'periphMem',  zone: 'Lipid II synthase (inner leaflet)', group: 'PG_synthesis', labelDy: -20 },
      { gene: 'murT',   x: 438, y: 356, shape: 'enzyme',     zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
      { gene: 'gatD',   x: 500, y: 356, shape: 'enzyme',     zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
      { gene: 'murM',   x: 568, y: 356, shape: 'enzyme',     zone: 'Lipid II peptide branching', group: 'PG_modification' },
      { gene: 'murN',   x: 630, y: 356, shape: 'enzyme',     zone: 'Lipid II peptide branching', group: 'PG_modification' },
      // De novo Und-PP synthase
      { gene: 'uppS',   x: 896, y: 342, shape: 'enzyme',     zone: 'Und-PP lipid carrier synthase', group: 'PG_synthesis' },
      // Cytoplasmic Row 1: Hexosamine enzymes & D-amino acid racemases/ligase
      { gene: 'glmS',   x: 128, y: 428, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'glmM',   x: 238, y: 428, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'glmU',   x: 346, y: 428, shape: 'enzyme',     zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
      { gene: 'murI',   x: 576, y: 428, shape: 'enzyme',     zone: 'Glutamate racemase (feeds MurD)', group: 'PG_synthesis' },
      { gene: 'alr',    x: 812, y: 428, shape: 'enzyme',     zone: 'Alanine racemase (feeds Ddl)', group: 'PG_synthesis' },
      { gene: 'ddl',    x: 944, y: 428, shape: 'enzyme',     zone: 'D-Ala-D-Ala ligase (feeds MurF)', group: 'PG_synthesis' },
      // Cytoplasmic Row 2: Soluble Mur cascade enzymes
      { gene: 'murA',   x: 92,  y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murZ',   x: 154, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murB',   x: 264, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murC',   x: 404, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murD',   x: 524, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murE',   x: 648, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
      { gene: 'murF',   x: 774, y: 528, shape: 'enzyme',     zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
    ],
    arrows: [],
    notes: [],
  },

  {
    id: 'teichoic',
    title: '4. Teichoic Acids (LTA & WTA)',
    septumDip: false,
    caption: 'Lipoteichoic and wall teichoic acid assembly on Und-P: choline uptake and CDP-choline activation (Lic), CDP-ribitol synthesis (Tar), repeat-unit polymerization and flipping (Spr1655, TarPQ, TacF), LTA glycolipid anchoring (LafA/CpoA, TacL), WTA ligation (LytR/Psr), and D-alanylation (DltABCD).',
    zones: [
      { x: 260, text: 'CHOLINE UPTAKE & REPEAT-UNIT ASSEMBLY', cls: 'zone-h elong' },
      { x: 675, text: 'FLIPPING, LTA ANCHORING & WTA LIGATION', cls: 'zone-h div' },
      { x: 1025, text: 'D-ALANYLATION (Dlt)', cls: 'zone-h pbp' },
    ],
    subpanels: [
      { x: 50,  y: 394, w: 500, h: 86, title: 'CHOLINE ACTIVATION & TA PHOSPHOCHOLINATION (Lic)' },
      { x: 586, y: 394, w: 300, h: 86, title: 'GLYCOLIPID LTA ANCHOR (LafA / CpoA)' },
      { x: 912, y: 394, w: 232, h: 86, title: 'D-ALANYLATION (DltA / DltC)' },
      { x: 50,  y: 496, w: 390, h: 86, title: 'CDP-RIBITOL SYNTHESIS (TarJ / TarI)' },
    ],
    metabolites: [
      // Extracellular / PG Wall
      { x: 132, y: 158, w: 80,  label: 'Choline (out)' },
      { x: 540, y: 156, w: 120, label: 'Und-PP–(RU)ₙ', key: true },
      { x: 660, y: 106, w: 128, label: 'LTA (Glc-DAG–TA)', key: true },
      { x: 838, y: 106, w: 112, label: 'WTA (on PG)', key: true },
      // Inner Leaflet
      { x: 132, y: 312, w: 76,  label: 'Choline (in)' },
      { x: 256, y: 312, w: 62,  label: 'Und-P', key: true },
      { x: 378, y: 312, w: 92,  label: 'Und-PP–RU', key: true },
      { x: 540, y: 312, w: 106, label: 'Und-PP–(RU)ₙ' },
      // Subpanel 1: Lic
      { x: 92,  y: 462, w: 54,  label: 'Choline' },
      { x: 204, y: 462, w: 62,  label: 'P-Cho' },
      { x: 332, y: 462, w: 78,  label: 'CDP-Cho', key: true },
      { x: 484, y: 462, w: 88,  label: 'PCho–RU' },
      // Subpanel 2: Glycolipid LTA anchor
      { x: 622, y: 462, w: 50,  label: 'DAG' },
      { x: 726, y: 462, w: 76,  label: 'Glc-DAG', key: true },
      { x: 834, y: 462, w: 88,  label: 'Gal-Glc-DAG' },
      // Subpanel 3: D-Alanylation
      { x: 954, y: 462, w: 56,  label: 'D-Ala' },
      { x: 1074, y: 462, w: 90, label: 'D-Ala–DltC', key: true },
      // Subpanel 4: CDP-Ribitol
      { x: 104, y: 564, w: 80,  label: 'Ribulose-5-P' },
      { x: 242, y: 564, w: 84,  label: 'Ribitol-5-P' },
      { x: 382, y: 564, w: 90,  label: 'CDP-Ribitol', key: true },
    ],
    rxns: [
      // Choline uptake -> Lic
      { d: 'M 132,172 L 132,296' },
      { d: 'M 132,326 L 132,380 L 92,380 L 92,446' },
      { d: 'M 122,462 L 169,462' },
      { d: 'M 238,462 L 289,462' },
      { d: 'M 374,462 L 436,462' },
      // PCho-RU decorates Und-PP-RU
      { d: 'M 484,448 L 484,374 L 388,374 L 388,328', dashed: true },
      // CDP-Ribitol synthesis -> feeds Und-PP-RU
      { d: 'M 148,564 L 196,564' },
      { d: 'M 288,564 L 333,564' },
      { d: 'M 430,564 L 458,564 L 458,488 L 368,488 L 368,328', dashed: true },
      // Initiation, polymerization, flipping & branching to LTA / WTA
      { d: 'M 256,298 L 256,274' },
      { d: 'M 290,312 L 328,312' },
      { d: 'M 428,312 L 483,312' },
      { d: 'M 540,298 L 540,172' }, // TacF flip
      { d: 'M 588,142 L 628,120' }, // -> LTA
      { d: 'M 604,156 L 784,120' }, // -> WTA
      // Glycolipid LTA anchor -> feeds TacL
      { d: 'M 650,462 L 684,462' },
      { d: 'M 768,462 L 786,462' },
      { d: 'M 726,448 L 726,356 L 656,356 L 656,276', dashed: true },
      // D-Alanylation -> DltB/DltD -> WTA / LTA
      { d: 'M 986,462 L 1025,462' },
      { d: 'M 1074,448 L 1074,356 L 990,356 L 990,276', dashed: true },
      { d: 'M 1044,190 Q 980,118 898,106', dashed: true, label: '+ D-Ala', lx: 988, ly: 130 },
    ],
    halos: [],
    nodes: [
      // Membrane-spanning (ALL 10 span y = 220..262 with wide spacing & unobstructed MEMBRANE label)
      { gene: 'licB',    x: 132, y: 241, shape: 'multiTM',    zone: 'Choline uptake permease', group: 'teichoic_acid', labelDy: -30 },
      { gene: 'spr1655', x: 256, y: 248, shape: 'bitopicBot', zone: 'Initiating AATGal-1-P transferase', group: 'teichoic_acid', labelDy: -34 },
      { gene: 'tarP',    x: 378, y: 241, shape: 'multiTM',    zone: 'TA repeating-unit polymerase (12-TM)', group: 'teichoic_acid', labelDy: -30 },
      { gene: 'tarQ',    x: 454, y: 218, shape: 'bitopicTop', zone: 'TA polymerase partner (2-TM)', group: 'teichoic_acid', labelDy: -38 },
      { gene: 'tacF',    x: 540, y: 241, shape: 'seds',       zone: 'Teichoic acid flippase (14-TM)', group: 'teichoic_acid', labelDy: 36 },
      { gene: 'tacL',    x: 656, y: 241, shape: 'multiTM',    zone: 'LTA glycolipid ligase', group: 'teichoic_acid', labelDy: 36 },
      { gene: 'lytR',    x: 786, y: 218, shape: 'bitopicTop', zone: 'Primary LCP WTA/CPS ligase', group: 'teichoic_acid', labelDy: -38 },
      { gene: 'psr',     x: 874, y: 218, shape: 'bitopicTop', zone: 'Redundant LCP wall ligase', group: 'teichoic_acid', labelDy: -38 },
      { gene: 'dltB',    x: 990, y: 241, shape: 'multiTM',    zone: 'Teichoic acid D-alanylation (MBOAT)', group: 'PG_modification', labelDy: 36 },
      { gene: 'dltD',    x: 1084, y: 218, shape: 'bitopicTop', zone: 'Extracytoplasmic D-alanyltransferase', group: 'PG_modification', labelDy: -38 },
      // Cytoplasm — Lic, LafA/CpoA, DltA/C, TarJ/I
      { gene: 'licA',    x: 146, y: 430, shape: 'enzyme',     zone: 'Choline kinase', group: 'teichoic_acid' },
      { gene: 'licC',    x: 266, y: 430, shape: 'enzyme',     zone: 'CDP-choline cytidylyltransferase', group: 'teichoic_acid' },
      { gene: 'licD1',   x: 386, y: 430, shape: 'enzyme',     zone: 'TA phosphocholine transferase 1', group: 'teichoic_acid' },
      { gene: 'licD2',   x: 456, y: 430, shape: 'enzyme',     zone: 'TA phosphocholine transferase 2', group: 'teichoic_acid' },
      { gene: 'lafA',    x: 672, y: 430, shape: 'enzyme',     zone: 'Glc-DAG synthase (LTA anchor)', group: 'teichoic_acid' },
      { gene: 'cpoA',    x: 784, y: 430, shape: 'enzyme',     zone: 'Gal-Glc-DAG synthase', group: 'teichoic_acid' },
      { gene: 'dltA',    x: 980, y: 430, shape: 'enzyme',     zone: 'D-Ala adenylation ligase', group: 'PG_modification' },
      { gene: 'dltC',    x: 1064, y: 430, shape: 'enzyme',    zone: 'D-alanyl carrier protein', group: 'PG_modification' },
      { gene: 'tarJ',    x: 170, y: 532, shape: 'enzyme',     zone: 'Ribulose-5-P reductase', group: 'teichoic_acid' },
      { gene: 'tarI',    x: 310, y: 532, shape: 'enzyme',     zone: 'CDP-ribitol cytidylyltransferase', group: 'teichoic_acid' },
    ],
    arrows: [],
    notes: [],
  },

  {
    id: 'capsule',
    title: '5. Serotype 2 Capsule (cps2)',
    septumDip: false,
    caption: 'Serotype 2 capsular polysaccharide (cps2) synthesis on Und-P: nucleotide-sugar precursor synthesis (PgcA, GalU, Cps2K, and Cps2L/N/M/O), hexasaccharide repeat-unit assembly (Cps2E/T/F/G/I), Wzx/Wzy export and polymerization (Cps2J/H), PG attachment (Cps2A), and Cps2BCD tyrosine-kinase regulation.',
    zones: [
      { x: 250, text: 'INITIATION & REPEAT-UNIT ASSEMBLY', cls: 'zone-h pbp' },
      { x: 640, text: 'Wzx FLIPPING & Wzy POLYMERIZATION', cls: 'zone-h div' },
      { x: 1005, text: 'LCP ATTACHMENT & CpsBCD HUB', cls: 'zone-h pbp' },
    ],
    subpanels: [
      { x: 46,  y: 392, w: 344, h: 88, title: 'UDP-Glc & UDP-GlcA PRECURSORS' },
      { x: 418, y: 392, w: 506, h: 88, title: 'CPS2 HEXASACCHARIDE REPEAT-UNIT ASSEMBLY' },
      { x: 944, y: 392, w: 204, h: 190, title: 'CpsBCD KINASE HUB' },
      { x: 46,  y: 496, w: 580, h: 86, title: 'dTDP-L-RHAMNOSE PRECURSORS (RfbA / B / C / D)' },
    ],
    metabolites: [
      // Extracellular / PG Wall
      { x: 560, y: 152, w: 120, label: 'Und-PP–RU (out)', key: true },
      { x: 750, y: 152, w: 112, label: 'Und-PP–CPS', key: true },
      { x: 954, y: 106, w: 116, label: 'CPS2 (on PG)', key: true },
      // Inner Leaflet
      { x: 154, y: 312, w: 62,  label: 'Und-P', key: true },
      { x: 280, y: 312, w: 96,  label: 'Und-PP–Glc', key: true },
      { x: 560, y: 312, w: 110, label: 'Und-PP–RU (in)', key: true },
      // Subpanel 1: UDP-Glc & UDP-GlcA
      { x: 86,  y: 462, w: 62,  label: 'Glc-6-P' },
      { x: 174, y: 462, w: 62,  label: 'Glc-1-P' },
      { x: 264, y: 462, w: 72,  label: 'UDP-Glc', key: true },
      { x: 350, y: 462, w: 74,  label: 'UDP-GlcA', key: true },
      // Subpanel 2: Hexasaccharide assembly
      { x: 454, y: 462, w: 54,  label: '–Glc' },
      { x: 542, y: 462, w: 56,  label: '–Rha' },
      { x: 644, y: 462, w: 62,  label: '–Rha₃' },
      { x: 748, y: 462, w: 66,  label: '–(Glc)' },
      { x: 866, y: 462, w: 92,  label: '–GlcA (RU)', key: true },
      // Subpanel 4: dTDP-L-Rha
      { x: 90,  y: 564, w: 62,  label: 'Glc-1-P' },
      { x: 204, y: 564, w: 72,  label: 'dTDP-Glc' },
      { x: 326, y: 564, w: 78,  label: 'dTDP-4K6D' },
      { x: 446, y: 564, w: 72,  label: 'dTDP-4KR' },
      { x: 568, y: 564, w: 90,  label: 'dTDP-L-Rha', key: true },
    ],
    rxns: [
      // UDP-Glc & UDP-GlcA precursors
      { d: 'M 120,462 L 140,462' },
      { d: 'M 208,462 L 225,462' },
      { d: 'M 304,462 L 310,462' },
      // Glc-1-P branches down to dTDP-L-Rha
      { d: 'M 174,476 L 174,488 L 90,488 L 90,548', dashed: true },
      // UDP-Glc feeds Cps2E (initiation) & UDP-GlcA feeds Cps2I
      { d: 'M 264,448 L 264,376 L 236,376 L 236,276', dashed: true },
      { d: 'M 350,448 L 350,370 L 814,370 L 814,412', dashed: true },
      // dTDP-L-Rha cascade & feed to Cps2T/Cps2F
      { d: 'M 124,564 L 164,564' },
      { d: 'M 244,564 L 284,564' },
      { d: 'M 368,564 L 406,564' },
      { d: 'M 486,564 L 519,564' },
      { d: 'M 568,548 L 568,488 L 592,488 L 592,476', dashed: true },
      // Inner leaflet initiation -> hexasaccharide -> Und-PP-RU (in) -> Cps2J flip
      { d: 'M 188,312 L 220,276' },
      { d: 'M 252,276 L 274,296' },
      { d: 'M 280,326 L 280,382 L 454,382 L 454,446' },
      { d: 'M 484,462 L 510,462' },
      { d: 'M 574,462 L 609,462' },
      { d: 'M 678,462 L 711,462' },
      { d: 'M 784,462 L 816,462' },
      { d: 'M 866,448 L 866,356 L 560,356 L 560,328' },
      // Flip, polymerize, attach to PG
      { d: 'M 560,298 L 560,168' }, // Cps2J flip
      { d: 'M 624,152 L 690,152' }, // Cps2H polymerize
      { d: 'M 810,152 L 908,120' }, // Cps2A attach to PG
      // Cps2C -> Cps2D <-> Cps2B regulatory hub
      { d: 'M 1054,288 L 1054,432', dashed: true },
      { d: 'M 1054,486 L 1054,522', dashed: true, label: 'P-Tyr', lx: 1084, ly: 508 },
    ],
    halos: [],
    nodes: [
      // Membrane-spanning (ALL 5 span y = 220..262 with wide spacing)
      { gene: 'cps2E',   x: 236, y: 241, shape: 'multiTM4',   zone: 'Capsule initiating transferase (WchA)', group: 'capsule', labelDy: -28 },
      { gene: 'cps2J',   x: 560, y: 241, shape: 'seds',       zone: 'Capsule Wzx flippase (14-TM)', group: 'capsule', labelDy: 36 },
      { gene: 'cps2H',   x: 750, y: 241, shape: 'multiTM',    zone: 'Capsule Wzy polymerase', group: 'capsule', labelDy: 36 },
      { gene: 'cps2A',   x: 944, y: 218, shape: 'bitopicTop', zone: 'Capsule LCP ligase', group: 'capsule', labelDy: -38 },
      { gene: 'cps2C',   x: 1054, y: 238, shape: 'bitopic',   zone: 'Capsule PCP-2B co-polymerase', group: 'capsule', labelDy: -41 },
      // Cytoplasm — UDP-Glc / UDP-GlcA precursors
      { gene: 'pgcA',    x: 130, y: 430, shape: 'enzyme',     zone: 'Phosphoglucomutase (Glc-6-P → Glc-1-P)', group: 'PG_synthesis' },
      { gene: 'galU',    x: 218, y: 430, shape: 'enzyme',     zone: 'UDP-glucose pyrophosphorylase', group: 'PG_synthesis' },
      { gene: 'cps2K',   x: 312, y: 430, shape: 'enzyme',     zone: 'UDP-glucose 6-dehydrogenase (UDP-GlcA)', group: 'capsule' },
      // Cytoplasm — dTDP-L-Rha precursors
      { gene: 'cps2L',   x: 146, y: 532, shape: 'enzyme',     zone: 'RfbA Glc-1-P thymidylyltransferase', group: 'capsule' },
      { gene: 'cps2N',   x: 266, y: 532, shape: 'enzyme',     zone: 'RfbB dTDP-Glc 4,6-dehydratase', group: 'capsule' },
      { gene: 'cps2M',   x: 386, y: 532, shape: 'enzyme',     zone: 'RfbC dTDP-4-dehydrorhamnose epimerase', group: 'capsule' },
      { gene: 'cps2O',   x: 506, y: 532, shape: 'enzyme',     zone: 'RfbD dTDP-4-dehydrorhamnose reductase', group: 'capsule' },
      // Cytoplasm — Hexasaccharide GTs
      { gene: 'cps2T',   x: 498, y: 430, shape: 'enzyme',     zone: 'β1→4 rhamnosyltransferase (WchF)', group: 'capsule' },
      { gene: 'cps2F',   x: 594, y: 430, shape: 'enzyme',     zone: 'Processive α1→3 rhamnosyltransferase', group: 'capsule' },
      { gene: 'cps2G',   x: 696, y: 430, shape: 'enzyme',     zone: 'α1→2 branch glucosyltransferase', group: 'capsule' },
      { gene: 'cps2I',   x: 814, y: 430, shape: 'enzyme',     zone: 'α1→6 glucuronosyltransferase', group: 'capsule' },
      // Cytoplasm — CpsBCD Hub
      { gene: 'cps2D',   x: 1054, y: 454, shape: 'glob',      zone: 'Capsule BY-kinase (activated by Cps2C)', group: 'capsule' },
      { gene: 'cps2B',   x: 1054, y: 544, shape: 'glob',      zone: 'Capsule PHP tyrosine phosphatase', group: 'capsule' },
    ],
    arrows: [],
    notes: [],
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
      for (let i = -18; i <= 18; i += 9) {
        el('rect', { x: i - 3.6, y: -24, width: 7.2, height: 48, rx: 3.6, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      }
      el('path', { d: 'M-16,-24 Q0,-36 16,-24', fill: 'none', stroke: s, 'stroke-width': 2.2 }, g);
      break;
    }
    case 'multiTM': {
      for (let i = -16; i <= 16; i += 8) {
        el('rect', { x: i - 3.2, y: -22, width: 6.4, height: 44, rx: 3.2, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      }
      break;
    }
    case 'multiTM4': {
      for (let i = -10.5; i <= 10.5; i += 7) {
        el('rect', { x: i - 2.8, y: -20, width: 5.6, height: 40, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      }
      break;
    }
    case 'bpbp': {
      el('rect', { x: -3.5, y: 12, width: 7, height: 50, rx: 3.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-13,14 L-11,-16 Q-17,-32 0,-36 Q17,-32 13,-16 L11,14 Z', fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      el('circle', { cx: 0, cy: -20, r: 6, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      break;
    }
    case 'bpbpPasta': {
      el('rect', { x: -3.5, y: 14, width: 7, height: 50, rx: 3.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-13,16 L-12,-14 Q-16,-30 0,-34 Q16,-30 12,-14 L11,16 Z', fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      el('ellipse', { cx: 13, cy: -38, rx: 7, ry: 5, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 16, cy: -49, rx: 6.5, ry: 4.5, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'apbp': {
      el('rect', { x: -3.5, y: 16, width: 7, height: 46, rx: 3.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 0, cy: 6, rx: 15, ry: 11, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      el('path', { d: 'M-15,-2 Q-18,-31 0,-36 Q18,-31 15,-2 Z', fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'stalk': {
      el('rect', { x: -3, y: 14, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: -8, y: -30, width: 16, height: 46, rx: 8, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      el('line', { x1: -6, y1: -12, x2: 6, y2: -12, stroke: s, 'stroke-width': 1.1 }, g);
      el('line', { x1: -6, y1: 2, x2: 6, y2: 2, stroke: s, 'stroke-width': 1.1 }, g);
      break;
    }
    case 'bitopic': {
      el('rect', { x: -3.5, y: -18, width: 7, height: 38, rx: 3.5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 0, cy: -25, r: 10.5, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('circle', { cx: 0, cy: 27, r: 10, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'bitopicTop': {
      el('rect', { x: -3.2, y: 0, width: 6.4, height: 42, rx: 3.2, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: -16, rx: 13, ry: 16, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'bitopicBot': {
      el('rect', { x: -3.2, y: -26, width: 6.4, height: 38, rx: 3.2, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: 22, rx: 13, ry: 14, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'bitopicSm': {
      el('rect', { x: -3, y: -6, width: 6, height: 44, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: -16, rx: 9, ry: 13, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'lyaseTM': {
      el('rect', { x: -3, y: 8, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-13,-2 A14,14 0 1,1 13,-2 L7,12 L-7,12 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'ftsX': {
      el('rect', { x: -15, y: -14, width: 10.5, height: 40, rx: 4.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('rect', { x: 4.5, y: -14, width: 10.5, height: 40, rx: 4.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-10,-14 Q0,-34 10,-14', fill: lt, stroke: s, 'stroke-width': 1.5 }, g);
      break;
    }
    case 'atpase': {
      el('rect', { x: -18, y: -10, width: 15.5, height: 19, rx: 6, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('rect', { x: 2.5, y: -10, width: 15.5, height: 19, rx: 6, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'pcsB': {
      el('path', { d: 'M-12,26 L-4,-10 L4,-10 L12,26', fill: 'none', stroke: s, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: -18, r: 14, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      el('path', { d: 'M-6,-22 L6,-14 M6,-22 L-6,-14', stroke: lt, 'stroke-width': 1.8 }, g);
      break;
    }
    case 'stkP': {
      el('rect', { x: -3, y: 24, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 0, cy: 82, r: 14, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      for (let i = 0; i < 4; i++) {
        el('ellipse', { cx: 0, cy: 14 - i * 14, rx: 10, ry: 6.2, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      }
      break;
    }
    case 'mapZ': {
      el('rect', { x: -3, y: -64, width: 6, height: 52, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: -76, rx: 11, ry: 8, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 0, cy: -94, rx: 9.5, ry: 7, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M0,-12 C0,8 16,16 16,28', fill: 'none', stroke: s, 'stroke-width': 2.5 }, g);
      el('circle', { cx: 16, cy: 30, r: 7.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'ftsK': {
      el('rect', { x: -10, y: -70, width: 20, height: 38, rx: 6, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('line', { x1: 0, y1: -32, x2: 0, y2: -6, stroke: s, 'stroke-width': 2.2, 'stroke-dasharray': '3,2' }, g);
      el('circle', { cx: 0, cy: 12, r: 18, fill: lt, stroke: s, 'stroke-width': 2.2 }, g);
      el('circle', { cx: 0, cy: 12, r: 7, fill: '#faf7f2', stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'ezrA': {
      el('rect', { x: -3, y: -72, width: 6, height: 40, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M0,-32 Q22,-10 12,20', fill: 'none', stroke: f, 'stroke-width': 7.2, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M0,-32 Q22,-10 12,20', fill: 'none', stroke: s, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g);
      break;
    }
    case 'ftsA': {
      el('path', { d: 'M-16,-10 Q-18,14 0,14 Q18,14 16,-10 Q8,-17 0,-7 Q-8,-17 -16,-10 Z', fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'sepF': {
      el('path', { d: 'M-17,-5 Q0,17 17,-5 Q0,5 -17,-5 Z', fill: lt, stroke: s, 'stroke-width': 1.5 }, g);
      break;
    }
    case 'ftsZ': {
      for (let i = -36; i <= 36; i += 18) {
        const dy = Math.round(Math.abs(i) * 0.12);
        el('circle', { cx: i, cy: dy, r: 11.5, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
        el('circle', { cx: i - 3, cy: dy - 3, r: 3, fill: lt, opacity: 0.72 }, g);
      }
      break;
    }
    case 'zapA': {
      el('rect', { x: -13, y: -5, width: 26, height: 10, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.3, transform: 'rotate(24)' }, g);
      el('rect', { x: -13, y: -5, width: 26, height: 10, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.3, transform: 'rotate(-24)' }, g);
      break;
    }
    case 'hexamer': {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(Math.cos(a) * 17).toFixed(1)},${(Math.sin(a) * 17).toFixed(1)}`);
      }
      el('polygon', { points: pts.join(' '), fill: f, stroke: s, 'stroke-width': 1.5 }, g);
      el('circle', { cx: 0, cy: 0, r: 6, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      break;
    }
    case 'coiled': {
      el('rect', { x: -22, y: -6, width: 44, height: 12, rx: 6, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('circle', { cx: -20, cy: 0, r: 8, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('circle', { cx: 20, cy: 0, r: 8, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'khp': {
      el('rect', { x: -15, y: -11, width: 30, height: 22, rx: 11, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      el('path', { d: 'M-7,0 Q0,-7 7,0', fill: 'none', stroke: s, 'stroke-width': 1.5 }, g);
      break;
    }
    case 'scissor': {
      el('path', { d: 'M0,0 L14,-10 A16,16 0 1,0 14,10 Z', fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'cbp': {
      el('circle', { cx: 0, cy: -10, r: 12, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      el('rect', { x: -8.5, y: 2, width: 17, height: 6, rx: 2.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: -8.5, y: 9.5, width: 17, height: 6, rx: 2.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'periphMem': {
      el('ellipse', { cx: -8, cy: 0, rx: 12, ry: 10.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 8, cy: 0, rx: 12, ry: 10.5, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'enzyme': {
      el('rect', { x: -27, y: -13.5, width: 54, height: 27, rx: 13.5, fill: lt, stroke: s, 'stroke-width': 1.5 }, g);
      break;
    }
    case 'globSm': {
      el('circle', { cx: 0, cy: 0, r: 12.5, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'glob':
    default: {
      el('circle', { cx: 0, cy: 0, r: 15, fill: f, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
  }
}

function labelOffsetY(shape) {
  switch (shape) {
    case 'bpbp': case 'bpbpPasta': case 'apbp': case 'stalk': return -46;
    case 'stkP': return -42;
    case 'mapZ': return -110;
    case 'pcsB': return -38;
    case 'lyaseTM': case 'bitopicTop': return -38;
    case 'bitopicSm': return -36;
    case 'bitopic': return -41;
    case 'bitopicBot': return 48;
    case 'ftsK': return 42;
    case 'ezrA': return 34;
    case 'ftsX': return -34;
    case 'atpase': return 24;
    case 'ftsZ': return 28;
    case 'seds': case 'multiTM': case 'multiTM4': return 36;
    case 'cbp': return -28;
    case 'enzyme': return 4;
    default: return 28;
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
          <div class="eyebrow"><em>Streptococcus pneumoniae</em> D39 (Serotype 2) &middot; Cell Envelope Atlas</div>
          <h1>Pneumococcal Cell Envelope Map</h1>
          <p class="map-lead">Five process views share one dividing-cell membrane architecture so every integral membrane protein spans the bilayer in its native orientation. Hover any protein for a summary or click to inspect its AlphaFold structure and annotations.</p>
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
        <span id="pw-link-text">Inspect the complete SNFG pathway, precursor synthesis, and PG/division integration.</span>
        <a class="btn primary-sm" id="pw-link-btn" href="#pathways">Open full SNFG Pathway &rarr;</a>
      </div>

      <div class="map-canvas-wrap">
        <svg id="envelope-svg" viewBox="0 0 1180 612" role="img" aria-label="Interactive cell envelope process map"></svg>
        <div class="map-tooltip" id="map-tooltip" hidden></div>
      </div>

      <div class="map-footer-grid">
        <div class="map-legend-card">
          <h3>Whole-Machinery 3D Assemblies <span class="badge clash" style="font-size:10.5px;margin-left:4px">Placed &middot; Not Docked</span></h3>
          <p class="muted-sm">AlphaFold monomers oriented upright inside a shared 30 &Aring; membrane slab to compare scale and topology.</p>
          <div class="cx-chip-list">
            <a class="cx-chip" href="#assembly/divisome"><span class="cx-chip-name">Septal Divisome &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.divisome.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/elongasome"><span class="cx-chip-name">Elongasome &amp; aPBPs &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.elongasome.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/capsule"><span class="cx-chip-name">Serotype 2 Capsule (cps2) &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.capsule.members.length} subunits &middot; 3D bilayer slab</span></a>
            <a class="cx-chip" href="#assembly/teichoic"><span class="cx-chip-name">Teichoic Acid &amp; Dlt &rarr;</span><span class="cx-chip-meta">${ASSEMBLIES.teichoic.members.length} subunits &middot; 3D bilayer slab</span></a>
          </div>
        </div>
        <div class="map-legend-card">
          <h3>Validated AF3-Docked Subcomplexes (ipTM &gt; 0.4)</h3>
          <p class="muted-sm">Dashed halos on the Divisome and Elongasome views link to predicted atomic interfaces and contact tables.</p>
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
  const pwLinkBtn = container.querySelector('#pw-link-btn');
  const pwLinkText = container.querySelector('#pw-link-text');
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
    if (pwLinkBar) {
      const showPw = pv.id === 'teichoic' || pv.id === 'capsule';
      pwLinkBar.hidden = !showPw;
      if (pv.id === 'teichoic') {
        pwLinkText.textContent = 'Inspect the full SNFG teichoic acid (LTA/WTA) pathway, repeat-unit glycan structure, and PG/division links.';
        pwLinkBtn.href = '#pathways/ta';
        pwLinkBtn.innerHTML = 'Open full SNFG LTA/WTA Pathway &rarr;';
      } else if (pv.id === 'capsule') {
        pwLinkText.textContent = 'Inspect the full SNFG serotype 2 capsule (cps2) pathway, hexasaccharide linkages, and midcell divisome coupling.';
        pwLinkBtn.href = '#pathways/cps';
        pwLinkBtn.innerHTML = 'Open full SNFG CPS Pathway &rarr;';
      }
    }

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
    el('stop', { offset: '0%', 'stop-color': '#eef3f8', 'stop-opacity': '0.82' }, cytoGrad);
    el('stop', { offset: '100%', 'stop-color': '#faf8f4', 'stop-opacity': '0.45' }, cytoGrad);

    const pat = el('pattern', { id: 'pgMesh', width: 28, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
    el('line', { x1: 0, y1: 7, x2: 28, y2: 7, stroke: '#d4bc8c', 'stroke-width': 1.2, opacity: 0.55 }, pat);
    el('line', { x1: 14, y1: 0, x2: 14, y2: 14, stroke: '#c7aa72', 'stroke-width': 0.9, 'stroke-dasharray': '2,2', opacity: 0.45 }, pat);

    const marker = el('marker', {
      id: 'arrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse',
    }, defs);
    el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#7f8a99' }, marker);

    const rxnMarker = el('marker', {
      id: 'rxnArrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: 'auto',
    }, defs);
    el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#8c6223' }, rxnMarker);

    // ---- SHARED MEMBRANE & ENVELOPE ANATOMY ----
    const bg = el('g', { class: 'map-anatomy' }, svg);

    // Capsule halo across top of View 5 (Serotype 2 Capsule)
    if (pv.id === 'capsule') {
      el('path', {
        d: 'M 14,68 Q 590,10 1166,68 L 1166,76 L 14,76 Z',
        fill: '#f1dff1', opacity: 0.72,
      }, bg);
      el('text', { x: 590, y: 34, 'text-anchor': 'middle', class: 'layer-tag', fill: '#7b4579' }, bg).textContent = 'SEROTYPE 2 CAPSULAR POLYSACCHARIDE LAYER';
    }

    el('text', { x: 18, y: 22, class: 'layer-tag' }, bg).textContent = 'EXTRACELLULAR SURFACE';

    // PG wall (with optional septal dip on Divisome view)
    const pgPath = pv.septumDip
      ? 'M 14,68 L 1166,68 L 1166,184 L 850,184 C 790,184 750,210 615,210 C 480,210 440,184 380,184 L 14,184 Z'
      : 'M 14,68 L 1166,68 L 1166,184 L 14,184 Z';
    el('path', { d: pgPath, fill: 'url(#pgGrad)', stroke: '#d9c296', 'stroke-width': 1.2 }, bg);
    el('path', { d: pgPath, fill: 'url(#pgMesh)' }, bg);
    el('text', { x: 18, y: 88, class: 'layer-tag' }, bg).textContent = 'PEPTIDOGLYCAN (PG) CELL WALL';

    // Subtle WTA chains above PG (skipped on dedicated Capsule view)
    if (pv.id !== 'capsule') {
      for (let x = 70; x < 1140; x += 110) {
        el('path', { d: `M${x},68 q-5,-10 0,-20 q5,-10 0,-20`, fill: 'none', stroke: '#cbb282', 'stroke-width': 1.4, opacity: 0.6 }, bg);
        el('circle', { cx: x, cy: 28, r: 2.5, fill: '#cbb282', opacity: 0.7 }, bg);
      }
    }

    // Nascent PG glycan strand schematic on Precursors view (SNFG: blue square GlcNAc, purple flat hexagon MurNAc)
    if (pv.id === 'precursors') {
      const pgG = el('g', { class: 'nascent-pg' }, bg);
      const startX = 478;
      for (let i = 0; i < 8; i++) {
        const cx = startX + i * 28;
        const isMur = i % 2 === 1;
        if (i < 7) {
          el('line', { x1: cx + 8, y1: 106, x2: cx + 20, y2: 106, stroke: '#6c5a3f', 'stroke-width': 1.6 }, pgG);
        }
        if (isMur) {
          const pts = `${cx - 11},106 ${cx - 7},99 ${cx + 7},99 ${cx + 11},106 ${cx + 7},113 ${cx - 7},113`;
          el('polygon', { points: pts, fill: '#A54399', stroke: '#111111', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, pgG);
          el('line', { x1: cx, y1: 113, x2: cx, y2: 126, stroke: '#8c4119', 'stroke-width': 1.4 }, pgG);
          el('circle', { cx, cy: 127, r: 2.3, fill: '#c4642d' }, pgG);
        } else {
          el('rect', {
            x: cx - 7.5, y: 98.5, width: 15, height: 15,
            fill: '#0090BC', stroke: '#111111', 'stroke-width': 1.3,
          }, pgG);
        }
      }
      el('text', { x: 576, y: 91, 'text-anchor': 'middle', class: 'subpanel-tag' }, pgG).textContent = 'NASCENT PG GLYCAN STRAND (GlcNAc–MurNAc)';
    }

    // Cytoplasm
    const cytoPath = pv.septumDip
      ? 'M 14,262 L 380,262 C 440,262 480,280 615,280 C 750,280 790,262 850,262 L 1166,262 L 1166,606 L 14,606 Z'
      : 'M 14,262 L 1166,262 L 1166,606 L 14,606 Z';
    el('path', { d: cytoPath, fill: 'url(#cytoGrad)' }, bg);
    el('text', { x: 18, y: 602, class: 'layer-tag' }, bg).textContent = 'CYTOPLASM';

    // Cytoplasmic membrane lipid bilayer
    const outerM = pv.septumDip
      ? 'M 14,220 L 380,220 C 440,220 480,238 615,238 C 750,238 790,220 850,220 L 1166,220'
      : 'M 14,220 L 1166,220';
    const innerM = pv.septumDip
      ? 'M 14,262 L 380,262 C 440,262 480,280 615,280 C 750,280 790,262 850,262 L 1166,262'
      : 'M 14,262 L 1166,262';
    const bandM = pv.septumDip
      ? 'M 14,220 L 380,220 C 440,220 480,238 615,238 C 750,238 790,220 850,220 L 1166,220 L 1166,262 L 850,262 C 790,262 750,280 615,280 C 480,280 440,262 380,262 L 14,262 Z'
      : 'M 14,220 L 1166,220 L 1166,262 L 14,262 Z';
    el('path', { d: bandM, fill: '#f7e6c4', opacity: 0.9 }, bg);
    el('path', { d: outerM, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.5 }, bg);
    el('path', { d: innerM, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.5 }, bg);
    el('text', { x: 18, y: 245, class: 'layer-tag mem-tag' }, bg).textContent = 'MEMBRANE';

    // Zone titles
    for (const z of (pv.zones || [])) {
      el('text', { x: z.x, y: 56, 'text-anchor': 'middle', class: z.cls }, bg).textContent = z.text;
    }

    // Functional sub-panels (cohesive grouping cards)
    for (const sp of (pv.subpanels || [])) {
      el('rect', { x: sp.x, y: sp.y, width: sp.w, height: sp.h, rx: 10, class: 'group-box' }, bg);
      if (sp.title) {
        el('text', { x: sp.x + 12, y: sp.y + 15, class: 'subpanel-tag' }, bg).textContent = sp.title;
      }
    }

    // Subtle recruitment / tether lines
    for (const [x1, y1, x2, y2] of (pv.tethers || [])) {
      el('line', { x1, y1, x2, y2, class: 'tether-line' }, bg);
    }

    // Metabolic substrate -> product reaction paths
    for (const r of (pv.rxns || [])) {
      el('path', {
        d: r.d,
        class: r.dashed ? 'rxn-path dashed' : 'rxn-path',
        'marker-end': 'url(#rxnArrow)',
      }, bg);
      if (r.label) {
        el('text', { x: r.lx, y: r.ly, 'text-anchor': 'middle', class: 'rxn-label' }, bg).textContent = r.label;
      }
    }

    // Regulatory arrows
    for (const [x1, y1, x2, y2] of (pv.arrows || [])) {
      el('line', { x1, y1, x2, y2, stroke: '#7f8a99', 'stroke-width': 1.6, 'marker-end': 'url(#arrow)', opacity: 0.88 }, bg);
    }

    // Chemical intermediates / precursors
    const metabLayer = el('g', { class: 'map-metabolites' }, svg);
    for (const m of (pv.metabolites || [])) {
      const w = m.w || Math.max(58, m.label.length * 7.2 + 16);
      const h = 24;
      const mg = el('g', { transform: `translate(${m.x},${m.y})` }, metabLayer);
      el('rect', {
        x: -w / 2, y: -h / 2, width: w, height: h, rx: 6,
        class: m.key ? 'metab-pill key' : 'metab-pill',
      }, mg);
      el('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'metab-label' }, mg).textContent = m.label;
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
        stroke: col.fill, 'stroke-width': h.nested ? 1.3 : 1.6,
        'stroke-dasharray': h.nested ? '3,3' : '5,4',
      }, g);
      el('text', {
        x: h.x + 9, y: h.nested ? h.y + h.h - 7 : h.y + 15,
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
      const protName = formatProteinName(geneObj.gene);

      const g = el('g', {
        class: 'mol-node',
        transform: `translate(${spec.x},${spec.y})`,
        'data-gene': geneObj.gene,
        tabindex: '0', role: 'button', 'aria-label': `${protName} (${geneObj.locus})`,
      }, nodeLayer);

      el('circle', { cx: 0, cy: 0, r: 26, class: 'mol-glow', fill: col.fill }, g);
      drawShape(g, spec.shape, col);
      el('text', {
        x: 0, y: spec.labelDy != null ? spec.labelDy : labelOffsetY(spec.shape),
        'text-anchor': 'middle',
        class: spec.shape === 'enzyme' ? 'mol-label inside' : 'mol-label',
      }, g).textContent = protName;

      const topoStr = [
        geneObj.topology?.call,
        geneObj.topology?.n_tm ? `${geneObj.topology.n_tm} TM` : null,
        `${geneObj.aa} aa`,
      ].filter(Boolean).join(' · ');

      g.addEventListener('mouseenter', (ev) => showTooltip(ev, {
        title: protName,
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
