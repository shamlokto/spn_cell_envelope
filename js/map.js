// Interactive dividing-cell cross-section map of the Streptococcus pneumoniae D39 cell envelope.
// Spatial organization and cell-cycle stages follow Briggs, Bruce, Naskar, Winkler & Roper (2021),
// Front. Microbiol. 12:737396. Every one of the 61 proteins and 6 AF3 complexes in core.json is placed.

const SVG_NS = 'http://www.w3.org/2000/svg';

// Palette tuned for an editorial scientific-illustration light canvas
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

// Cell-cycle stages (Briggs et al. 2021)
export const STAGES = [
  {
    id: 'all',
    label: 'Full Envelope',
    short: 'All 97',
    caption: 'Complete spatial overview of all 97 S. pneumoniae D39 (serotype 2) cell-envelope proteins and 6 AlphaFold 3 complexes. Click any molecule or complex halo to inspect its page.',
    genes: null, // all active
    complexes: null,
  },
  {
    id: 'stage1',
    label: '1. Site Selection & Z-Ring',
    short: 'Early',
    caption: 'MapZ marks the equatorial division site and guides FtsZ protofilaments tethered by FtsA, SepF, EzrA, and ZapA; CcrZ, RocS, ParB, and SMC couple chromosome replication and segregation to midcell.',
    genes: ['mapZ', 'ftsZ', 'ftsA', 'sepF', 'ezrA', 'zapA', 'divIVA', 'ccrZ', 'rocS', 'parB', 'smc', 'khpA', 'khpB', 'engB'],
    complexes: [],
  },
  {
    id: 'stage2',
    label: '2. Peripheral Elongation',
    short: 'Elongation',
    caption: 'The elongasome (RodA–PBP2b, MreCD, RodZ, CozEa/b, CopD, MpgA) and class A PBPs expand the outer midcell ring, fueled by Glm/Mur/Alr/MurI precursors, Lipid II amidation (MurT/GatD) & flipping (MurJ), and the Und-P cycle.',
    genes: ['rodA', 'pbp2b', 'mreC', 'mreD', 'rodZ', 'cozEa', 'cozEb', 'copD', 'mpgA',
            'pbp1a', 'garP', 'pbp2a', 'macP', 'pbp1b', 'stkP', 'phpP', 'gpsB',
            'glmS', 'glmM', 'glmU', 'alr', 'murI', 'murA', 'murZ', 'murB', 'murC', 'murD', 'murE', 'murF', 'ddl',
            'mraY', 'murG', 'murT', 'gatD', 'murM', 'murN', 'murJ', 'uppS', 'uppP', 'uptA'],
    complexes: ['rod-complex', 'roda-pbp2b', 'garp-pbp1a'],
  },
  {
    id: 'stage3',
    label: '3. Septal Constriction & Polymers',
    short: 'Septation',
    caption: 'The inner septal ring (FtsW–PBP2x, DivIB–DivIC–FtsL, StkP/PhpP, GpsB) closes the cross-wall alongside FtsK, while serotype 2 capsule (Cps2A–J), teichoic acids (Lic/Tar/Tac/LCPs), Dlt, PgdA, OatA, and SrtA mature the envelope.',
    genes: ['ftsW', 'pbp2x', 'divIB', 'divIC', 'ftsL', 'stkP', 'phpP', 'gpsB', 'ftsZ', 'ftsA', 'ezrA', 'ftsK',
            'dacB', 'dacC', 'pgdA', 'oatA', 'dltA', 'dltB', 'dltC', 'dltD', 'srtA',
            'lytR', 'psr', 'tacL', 'tacF', 'licA', 'licB', 'licC', 'licD1', 'licD2', 'tarI', 'tarJ',
            'cps2A', 'cps2B', 'cps2C', 'cps2D', 'cps2E', 'cps2H', 'cps2J'],
    complexes: ['ftsw-pbp2x', 'divibc-ftsl'],
  },
  {
    id: 'stage4',
    label: '4. Remodeling & Separation',
    short: 'Separation',
    caption: 'WalRK-regulated FtsEX–PcsB cleaves septal peptidoglycan to drive constriction and splitting, while choline-binding hydrolases (LytB at poles, LytA, LytC, CbpD) and MpgB remodel the mature wall.',
    genes: ['walR', 'walK', 'ftsE', 'ftsX', 'pcsB', 'lytA', 'lytB', 'lytC', 'cbpD', 'mpgB', 'divIVA', 'mapZ'],
    complexes: ['ftsex-pcsb'],
  },
];

// Complex halos drawn behind member molecules so users can click the complex directly
const COMPLEX_HALOS = [
  { id: 'rod-complex',  label: 'Rod complex (AF3)',  x: 68,  y: 190, w: 276, h: 184, group: 'elongasome' },
  { id: 'roda-pbp2b',   label: 'RodA–PBP2b',         x: 122, y: 204, w: 96,  h: 162, group: 'elongasome', nested: true },
  { id: 'divibc-ftsl',  label: 'DivIB–DivIC–FtsL',   x: 444, y: 215, w: 108, h: 150, group: 'divisome' },
  { id: 'ftsw-pbp2x',   label: 'FtsW–PBP2x',         x: 560, y: 196, w: 102, h: 174, group: 'divisome' },
  { id: 'ftsex-pcsb',   label: 'FtsEX–PcsB',         x: 672, y: 176, w: 108, h: 218, group: 'divisome' },
  { id: 'garp-pbp1a',   label: 'GarP–PBP1a',         x: 816, y: 200, w: 96,  h: 152, group: 'PBP' },
];

// Coordinates and simplified structure-mimicking shape types for all 61 proteins.
// Membrane bilayer sits at y = 290..332 (dipping gently to y = 308..350 at the central septum x = 440..780).
// PG mesh sits at y = 135..245 (with septal invagination dipping to y = 265 at center).
// Cytoplasm sits at y = 345..705.
export const MAP_NODES = [
  // ---- ZONE B: ELONGASOME / PERIPHERAL RING (left, x = 80..410) ----
  { gene: 'cozEa',  x: 96,  y: 308, shape: 'multiTM',    tm: 8,  zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'rodA',   x: 148, y: 308, shape: 'seds',       tm: 10, zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'pbp2b',  x: 192, y: 266, shape: 'bpbp',       tm: 1,  zone: 'Peripheral elongasome', group: 'PBP' },
  { gene: 'mreC',   x: 238, y: 266, shape: 'stalk',      tm: 1,  zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'mreD',   x: 276, y: 308, shape: 'multiTM',    tm: 6,  zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'rodZ',   x: 316, y: 306, shape: 'bitopic',    tm: 1,  zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'copD',   x: 364, y: 298, shape: 'bitopicTop', tm: 1,  zone: 'Peripheral elongasome', group: 'elongasome' },
  { gene: 'mpgA',   x: 400, y: 274, shape: 'lyaseTM',    tm: 1,  zone: 'Peripheral elongasome', group: 'elongasome' },

  // ---- ZONE A: SEPTAL DIVISOME (center, x = 435..790) ----
  // Late septal assembly (membrane-spanning into septum)
  { gene: 'divIB',  x: 464, y: 288, shape: 'bitopicTop', tm: 1,  zone: 'Septal divisome (inner ring)', group: 'divisome' },
  { gene: 'divIC',  x: 496, y: 294, shape: 'bitopicSm',  tm: 1,  zone: 'Septal divisome (inner ring)', group: 'divisome' },
  { gene: 'ftsL',   x: 528, y: 294, shape: 'bitopicSm',  tm: 1,  zone: 'Septal divisome (inner ring)', group: 'divisome' },
  { gene: 'ftsW',   x: 584, y: 320, shape: 'seds',       tm: 10, zone: 'Septal divisome (inner ring)', group: 'divisome' },
  { gene: 'pbp2x',  x: 630, y: 274, shape: 'bpbpPasta',  tm: 1,  zone: 'Septal divisome (inner ring)', group: 'PBP' },
  { gene: 'ftsX',   x: 702, y: 312, shape: 'ftsX',       tm: 4,  zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome' },
  { gene: 'ftsE',   x: 702, y: 362, shape: 'atpase',     tm: 0,  zone: 'Septal remodeling (FtsEX–PcsB)', group: 'divisome' },
  { gene: 'pcsB',   x: 742, y: 236, shape: 'pcsB',       tm: 0,  zone: 'Septal remodeling (FtsEX–PcsB)', group: 'hydrolase' },

  // Division-site positioning & signaling at midcell
  { gene: 'mapZ',   x: 430, y: 374, shape: 'mapZ',       tm: 1,  zone: 'Equatorial positioning', group: 'divisome' },
  { gene: 'stkP',   x: 794, y: 268, shape: 'stkP',       tm: 1,  zone: 'Septal signaling (Ser/Thr kinase)', group: 'divisome' },
  { gene: 'ftsK',   x: 500, y: 382, shape: 'ftsK',       tm: 4,  zone: 'Septal DNA translocation', group: 'divisome' },

  // Z-ring & cytoplasmic divisome (below septal membrane, y = 415..520)
  { gene: 'ezrA',   x: 548, y: 396, shape: 'ezrA',       tm: 1,  zone: 'Z-ring & membrane tether', group: 'divisome' },
  { gene: 'ftsA',   x: 598, y: 404, shape: 'ftsA',       tm: 0,  zone: 'Z-ring & membrane tether', group: 'divisome' },
  { gene: 'sepF',   x: 648, y: 406, shape: 'sepF',       tm: 0,  zone: 'Z-ring & membrane tether', group: 'divisome' },
  { gene: 'ftsZ',   x: 618, y: 454, shape: 'ftsZ',       tm: 0,  zone: 'Z-ring protofilament', group: 'divisome' },
  { gene: 'zapA',   x: 696, y: 452, shape: 'zapA',       tm: 0,  zone: 'Z-ring cross-linker', group: 'divisome' },
  { gene: 'gpsB',   x: 758, y: 424, shape: 'hexamer',    tm: 0,  zone: 'Divisome scaffold', group: 'divisome' },
  { gene: 'divIVA', x: 526, y: 468, shape: 'coiled',     tm: 0,  zone: 'Polar & septal curvature scaffold', group: 'divisome' },
  { gene: 'ccrZ',   x: 572, y: 522, shape: 'glob',       tm: 0,  zone: 'Replication–division coupling', group: 'divisome' },
  { gene: 'rocS',   x: 634, y: 522, shape: 'glob',       tm: 0,  zone: 'Chromosome segregation', group: 'divisome' },
  { gene: 'khpA',   x: 696, y: 522, shape: 'khp',        tm: 0,  zone: 'RNA-binding elongation regulator', group: 'divisome' },
  { gene: 'khpB',   x: 744, y: 522, shape: 'khp',        tm: 0,  zone: 'RNA-binding elongation regulator', group: 'divisome' },
  { gene: 'engB',   x: 806, y: 522, shape: 'glob',       tm: 0,  zone: 'Cytoplasmic division GTPase', group: 'divisome' },

  // ---- ZONE C: CLASS A PBPs, REGULATORS & CARBOXYPEPTIDASES (right-center, x = 830..1010) ----
  { gene: 'garP',   x: 838, y: 304, shape: 'bitopic',    tm: 1,  zone: 'Class A PBP regulation', group: 'PG_synthesis' },
  { gene: 'pbp1a',  x: 882, y: 266, shape: 'apbp',       tm: 1,  zone: 'Class A PBP (bifunctional)', group: 'PBP' },
  { gene: 'macP',   x: 928, y: 316, shape: 'bitopicBot', tm: 1,  zone: 'Class A PBP regulation', group: 'PG_synthesis' },
  { gene: 'pbp2a',  x: 966, y: 266, shape: 'apbp',       tm: 1,  zone: 'Class A PBP (bifunctional)', group: 'PBP' },
  { gene: 'pbp1b',  x: 1018, y: 266, shape: 'apbp',      tm: 1,  zone: 'Class A PBP (bifunctional)', group: 'PBP' },
  { gene: 'dacB',   x: 882, y: 158, shape: 'scissor',    tm: 0,  zone: 'PG stem-peptide trimming', group: 'PBP' },
  { gene: 'dacC',   x: 944, y: 158, shape: 'scissor',    tm: 0,  zone: 'PG stem-peptide trimming', group: 'PBP' },

  // ---- ZONE E: ENVELOPE MODIFICATION & HYDROLASES (far right + cell surface) ----
  // PG modifications (membrane)
  { gene: 'pgdA',   x: 1068, y: 286, shape: 'bitopicTop', tm: 1,  zone: 'PG glycan modification', group: 'PG_modification' },
  { gene: 'oatA',   x: 1122, y: 304, shape: 'multiTM',    tm: 11, zone: 'PG glycan modification', group: 'PG_modification' },

  // DltABCD teichoic acid D-alanylation cluster (lower-right membrane/cytoplasm)
  { gene: 'dltB',   x: 1048, y: 446, shape: 'multiTM',    tm: 10, zone: 'Teichoic acid D-alanylation', group: 'PG_modification' },
  { gene: 'dltD',   x: 1114, y: 444, shape: 'bitopicTop', tm: 1,  zone: 'Teichoic acid D-alanylation', group: 'PG_modification' },
  { gene: 'dltA',   x: 1044, y: 516, shape: 'glob',       tm: 0,  zone: 'Teichoic acid D-alanylation', group: 'PG_modification' },
  { gene: 'dltC',   x: 1114, y: 516, shape: 'globSm',     tm: 0,  zone: 'Teichoic acid D-alanylation', group: 'PG_modification' },

  // Surface PG hydrolases (extracellular PG layer, y = 96..170)
  { gene: 'lytB',   x: 242, y: 124, shape: 'cbp',        tm: 0,  zone: 'Cell-surface PG hydrolase (polar)', group: 'hydrolase' },
  { gene: 'lytA',   x: 330, y: 124, shape: 'cbp',        tm: 0,  zone: 'Cell-surface PG hydrolase (autolysin)', group: 'hydrolase' },
  { gene: 'lytC',   x: 418, y: 124, shape: 'cbp',        tm: 0,  zone: 'Cell-surface PG hydrolase', group: 'hydrolase' },
  { gene: 'cbpD',   x: 1018, y: 124, shape: 'cbp',       tm: 0,  zone: 'Cell-surface PG hydrolase (fratricide)', group: 'hydrolase' },
  { gene: 'mpgB',   x: 1098, y: 144, shape: 'lyaseExo',  tm: 1,  zone: 'Membrane-anchored PG muramidase', group: 'hydrolase' },

  // ---- ZONE D: CYTOPLASMIC PG PRECURSOR BIOSYNTHESIS (lower-left, y = 550..680) ----
  { gene: 'murA',   x: 78,  y: 590, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murZ',   x: 78,  y: 648, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murB',   x: 150, y: 618, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murC',   x: 218, y: 618, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murD',   x: 286, y: 618, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murE',   x: 354, y: 618, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'murF',   x: 422, y: 618, shape: 'enzyme',     tm: 0,  zone: 'Cytoplasmic PG precursor pathway', group: 'PG_synthesis' },
  { gene: 'ddl',    x: 422, y: 672, shape: 'globSm',     tm: 0,  zone: 'D-Ala-D-Ala ligase (feeds MurF)', group: 'PG_synthesis' },
  { gene: 'mraY',   x: 140, y: 468, shape: 'multiTM',    tm: 10, zone: 'Lipid I synthesis (membrane)', group: 'PG_synthesis' },
  { gene: 'murG',   x: 222, y: 470, shape: 'periphMem',  tm: 0,  zone: 'Lipid II synthesis (inner leaflet)', group: 'PG_synthesis' },
  { gene: 'murM',   x: 304, y: 472, shape: 'enzyme',     tm: 0,  zone: 'Lipid II peptide branching', group: 'PG_modification' },
  { gene: 'murN',   x: 374, y: 472, shape: 'enzyme',     tm: 0,  zone: 'Lipid II peptide branching', group: 'PG_modification' },

  // ---- NEW UPPER-CYTOPLASM REGULATORS & CHROMOSOME PARTNERS (y = 588..672) ----
  { gene: 'parB',   x: 548, y: 590, shape: 'glob',       tm: 0,  zone: 'Chromosome partitioning', group: 'divisome' },
  { gene: 'smc',    x: 616, y: 590, shape: 'coiled',     tm: 0,  zone: 'Chromosome condensin', group: 'divisome' },
  { gene: 'phpP',   x: 696, y: 590, shape: 'glob',       tm: 0,  zone: 'StkP cognate phosphatase', group: 'divisome' },
  { gene: 'walK',   x: 766, y: 590, shape: 'bitopicBot', tm: 1,  zone: 'WalRK cell-wall TCS', group: 'divisome' },
  { gene: 'walR',   x: 834, y: 590, shape: 'glob',       tm: 0,  zone: 'WalRK cell-wall TCS', group: 'divisome' },
  { gene: 'cozEb',  x: 912, y: 590, shape: 'multiTM',    tm: 7,  zone: 'Elongasome paralog', group: 'elongasome' },

  // ---- LOWER BAND PANEL 1: UPSTREAM PRECURSORS, LIPID II AMIDATION & UND-P CYCLE (x = 26..376, y = 720..940) ----
  { gene: 'glmS',   x: 68,  y: 768, shape: 'enzyme',     tm: 0,  zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
  { gene: 'glmM',   x: 140, y: 768, shape: 'enzyme',     tm: 0,  zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
  { gene: 'glmU',   x: 212, y: 768, shape: 'enzyme',     tm: 0,  zone: 'UDP-GlcNAc biosynthesis', group: 'PG_synthesis' },
  { gene: 'alr',    x: 284, y: 768, shape: 'enzyme',     tm: 0,  zone: 'D-Ala supply (feeds Ddl)', group: 'PG_synthesis' },
  { gene: 'murI',   x: 344, y: 768, shape: 'enzyme',     tm: 0,  zone: 'D-Glu supply (feeds MurD)', group: 'PG_synthesis' },
  { gene: 'murT',   x: 74,  y: 836, shape: 'enzyme',     tm: 0,  zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
  { gene: 'gatD',   x: 146, y: 836, shape: 'enzyme',     tm: 0,  zone: 'Lipid II D-Glu amidation', group: 'PG_modification' },
  { gene: 'murJ',   x: 230, y: 862, shape: 'seds',       tm: 13, zone: 'Lipid II flippase', group: 'PG_synthesis' },
  { gene: 'uppS',   x: 74,  y: 904, shape: 'enzyme',     tm: 0,  zone: 'Und-PP lipid carrier synthase', group: 'PG_synthesis' },
  { gene: 'uppP',   x: 294, y: 862, shape: 'multiTM',    tm: 8,  zone: 'Und-PP phosphatase (recycling)', group: 'PG_synthesis' },
  { gene: 'uptA',   x: 350, y: 862, shape: 'multiTM4',   tm: 4,  zone: 'DedA Und-P flippase', group: 'PG_synthesis' },

  // ---- LOWER BAND PANEL 2: TEICHOIC ACID (WTA / LTA) & CHOLINE PATHWAY (x = 396..776, y = 720..940) ----
  { gene: 'licB',   x: 438, y: 778, shape: 'multiTM',    tm: 10, zone: 'Choline uptake permease', group: 'teichoic_acid' },
  { gene: 'licA',   x: 506, y: 776, shape: 'enzyme',     tm: 0,  zone: 'Choline phosphorylation', group: 'teichoic_acid' },
  { gene: 'licC',   x: 576, y: 776, shape: 'enzyme',     tm: 0,  zone: 'CDP-choline activation', group: 'teichoic_acid' },
  { gene: 'licD1',  x: 648, y: 776, shape: 'enzyme',     tm: 0,  zone: 'TA phosphocholine transfer', group: 'teichoic_acid' },
  { gene: 'licD2',  x: 722, y: 776, shape: 'enzyme',     tm: 0,  zone: 'TA phosphocholine transfer', group: 'teichoic_acid' },
  { gene: 'tarJ',   x: 446, y: 874, shape: 'enzyme',     tm: 0,  zone: 'Ribitol-5-P synthesis', group: 'teichoic_acid' },
  { gene: 'tarI',   x: 516, y: 874, shape: 'enzyme',     tm: 0,  zone: 'CDP-ribitol activation', group: 'teichoic_acid' },
  { gene: 'tacF',   x: 586, y: 874, shape: 'seds',       tm: 14, zone: 'Teichoic acid flippase', group: 'teichoic_acid' },
  { gene: 'tacL',   x: 644, y: 874, shape: 'multiTM',    tm: 10, zone: 'LTA glycolipid ligase', group: 'teichoic_acid' },
  { gene: 'lytR',   x: 696, y: 874, shape: 'bitopicTop', tm: 1,  zone: 'LCP wall-polymer ligase', group: 'teichoic_acid' },
  { gene: 'psr',    x: 744, y: 874, shape: 'bitopicTop', tm: 1,  zone: 'LCP wall-polymer ligase', group: 'teichoic_acid' },

  // ---- LOWER BAND PANEL 3: SEROTYPE 2 CAPSULE (D39 cps2) & SORTASE (x = 796..1156, y = 720..940) ----
  { gene: 'cps2E',  x: 840, y: 786, shape: 'multiTM4',   tm: 5,  zone: 'Capsule initiating transferase', group: 'capsule' },
  { gene: 'cps2J',  x: 904, y: 786, shape: 'seds',       tm: 13, zone: 'Capsule Wzx flippase', group: 'capsule' },
  { gene: 'cps2H',  x: 968, y: 786, shape: 'multiTM',    tm: 9,  zone: 'Capsule Wzy polymerase', group: 'capsule' },
  { gene: 'cps2A',  x: 1034, y: 786, shape: 'bitopicTop', tm: 1, zone: 'Capsule LCP ligase', group: 'capsule' },
  { gene: 'srtA',   x: 1110, y: 786, shape: 'bitopicTop', tm: 1, zone: 'LPxTG surface-protein sortase', group: 'PG_modification' },
  { gene: 'cps2C',  x: 876, y: 884, shape: 'bitopic',    tm: 2,  zone: 'Capsule PCP-2B co-polymerase', group: 'capsule' },
  { gene: 'cps2D',  x: 954, y: 888, shape: 'glob',       tm: 0,  zone: 'Capsule BY-kinase', group: 'capsule' },
  { gene: 'cps2B',  x: 1034, y: 888, shape: 'glob',      tm: 0,  zone: 'Capsule tyrosine phosphatase', group: 'capsule' },
];

function el(tag, attrs = {}, parent = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (parent) parent.appendChild(n);
  return n;
}

// Draw simplified structure-mimicking silhouettes centered around (0, 0)
function drawShape(g, shape, col) {
  const f = col.fill, s = col.stroke, lt = col.light;
  switch (shape) {
    case 'seds': {
      // 10-TM SEDS polymerase: compact 5-helix stylized transmembrane bundle with catalytic groove
      for (let i = -16; i <= 16; i += 8) {
        el('rect', { x: i - 3.2, y: -22, width: 6.4, height: 44, rx: 3.2, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      }
      el('path', { d: 'M-14,-22 Q0,-32 14,-22', fill: 'none', stroke: s, 'stroke-width': 2 }, g);
      break;
    }
    case 'multiTM': {
      // Multi-pass integral membrane protein (8-11 TM)
      for (let i = -14; i <= 14; i += 7) {
        el('rect', { x: i - 2.8, y: -19, width: 5.6, height: 38, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      }
      break;
    }
    case 'multiTM4': {
      // 4-TM membrane bundle
      for (let i = -9; i <= 9; i += 6) {
        el('rect', { x: i - 2.4, y: -17, width: 4.8, height: 34, rx: 2.4, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      }
      break;
    }
    case 'bpbp': {
      // Class B PBP (PBP2b): TM stalk + pedestal + curved transpeptidase head
      el('rect', { x: -3, y: 12, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-11,14 L-9,-14 Q-15,-28 0,-32 Q15,-28 11,-14 L9,14 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('circle', { cx: 0, cy: -18, r: 5, fill: lt, stroke: s, 'stroke-width': 1 }, g);
      break;
    }
    case 'bpbpPasta': {
      // PBP2x: TM stalk + transpeptidase head + 2 C-terminal PASTA beads
      el('rect', { x: -3, y: 14, width: 6, height: 46, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-11,16 L-10,-12 Q-14,-26 0,-30 Q14,-26 10,-12 L9,16 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('ellipse', { cx: 11, cy: -34, rx: 6, ry: 4.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 14, cy: -44, rx: 5.5, ry: 4, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'apbp': {
      // Class A PBP (PBP1a/2a/1b): TM anchor + GTase lower lobe + TPase upper dome
      el('rect', { x: -3, y: 16, width: 6, height: 42, rx: 3, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: 6, rx: 13, ry: 10, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-13,-2 Q-16,-28 0,-32 Q16,-28 13,-2 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'stalk': {
      // MreC: membrane anchor + tall extracellular beta-barrel/coiled-coil stalk
      el('rect', { x: -2.5, y: 14, width: 5, height: 42, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('rect', { x: -7, y: -26, width: 14, height: 42, rx: 7, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('line', { x1: -5, y1: -10, x2: 5, y2: -10, stroke: s, 'stroke-width': 1 }, g);
      el('line', { x1: -5, y1: 2, x2: 5, y2: 2, stroke: s, 'stroke-width': 1 }, g);
      break;
    }
    case 'bitopic': {
      // 1-TM protein with both cytoplasmic & extracellular globular domains (RodZ, GarP)
      el('rect', { x: -3, y: -16, width: 6, height: 34, rx: 3, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('circle', { cx: 0, cy: -22, r: 9, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 0, cy: 24, r: 8.5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'bitopicTop': {
      // 1-TM with prominent extracytoplasmic domain (DivIB, CopD, PgdA, DltD)
      el('rect', { x: -2.8, y: 0, width: 5.6, height: 38, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -14, rx: 11, ry: 14, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'bitopicBot': {
      // 1-TM with prominent cytoplasmic domain (MacP)
      el('rect', { x: -2.8, y: -24, width: 5.6, height: 34, rx: 2.8, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: 20, rx: 11, ry: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'bitopicSm': {
      // Small 1-TM coiled-coil subunit (DivIC, FtsL)
      el('rect', { x: -2.6, y: -6, width: 5.2, height: 40, rx: 2.6, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -14, rx: 7.5, ry: 11, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'lyaseTM': {
      // MpgA: 1-TM with curved lytic domain in PG
      el('rect', { x: -2.6, y: 8, width: 5.2, height: 42, rx: 2.6, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('path', { d: 'M-11,-2 A12,12 0 1,1 11,-2 L6,10 L-6,10 Z', fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ftsX': {
      // FtsX dimer: two 4-TM bundles with prominent extracellular ECL1 arch
      el('rect', { x: -13, y: -12, width: 9, height: 36, rx: 4, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: 4, y: -12, width: 9, height: 36, rx: 4, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M-9,-12 Q0,-30 9,-12', fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'atpase': {
      // FtsE cytoplasmic ABC ATPase dimer
      el('rect', { x: -15, y: -8, width: 13, height: 16, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('rect', { x: 2, y: -8, width: 13, height: 16, rx: 5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'pcsB': {
      // PcsB: V-shaped coiled-coil tweezers + catalytic CHAP head
      el('path', { d: 'M-10,24 L-3,-8 L3,-8 L10,24', fill: 'none', stroke: s, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: -16, r: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-5,-20 L5,-12 M5,-20 L-5,-12', stroke: lt, 'stroke-width': 1.6 }, g);
      break;
    }
    case 'stkP': {
      // StkP: cytoplasmic kinase + 1 TM + 4 distinctive extracellular PASTA beads!
      el('rect', { x: -2.5, y: 24, width: 5, height: 42, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('circle', { cx: 0, cy: 76, r: 12, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      for (let i = 0; i < 4; i++) {
        el('ellipse', { cx: 0, cy: 14 - i * 13, rx: 8.5, ry: 5.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      }
      break;
    }
    case 'mapZ': {
      // MapZ: 1-TM + cytoplasmic FtsZ-binding tail + 2 extracellular PG-binding domains
      el('rect', { x: -2.5, y: -58, width: 5, height: 48, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('ellipse', { cx: 0, cy: -68, rx: 9, ry: 7, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 0, cy: -84, rx: 8, ry: 6, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('path', { d: 'M0,-10 C0,8 14,14 14,24', fill: 'none', stroke: s, 'stroke-width': 2.2 }, g);
      el('circle', { cx: 14, cy: 26, r: 6, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ftsK': {
      // FtsK: 4-TM anchor + cytoplasmic hexameric DNA translocase ring
      el('rect', { x: -8, y: -64, width: 16, height: 34, rx: 5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('line', { x1: 0, y1: -30, x2: 0, y2: -6, stroke: s, 'stroke-width': 2, 'stroke-dasharray': '3,2' }, g);
      el('circle', { cx: 0, cy: 10, r: 15, fill: lt, stroke: s, 'stroke-width': 2 }, g);
      el('circle', { cx: 0, cy: 10, r: 6, fill: '#faf7f2', stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'ezrA': {
      // EzrA: 1-TM + curved spectrin-like cytoplasmic arch
      el('rect', { x: -2.5, y: -66, width: 5, height: 36, rx: 2.5, fill: f, stroke: s, 'stroke-width': 1.1 }, g);
      el('path', { d: 'M0,-30 Q18,-10 10,16', fill: 'none', stroke: f, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M0,-30 Q18,-10 10,16', fill: 'none', stroke: s, 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
      break;
    }
    case 'ftsA': {
      // FtsA: actin-like bilobed tether at inner leaflet
      el('path', { d: 'M-13,-8 Q-15,12 0,12 Q15,12 13,-8 Q7,-14 0,-6 Q-7,-14 -13,-8 Z', fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'sepF': {
      // SepF: curved crescent arc hugging membrane
      el('path', { d: 'M-14,-4 Q0,14 14,-4 Q0,4 -14,-4 Z', fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
      break;
    }
    case 'ftsZ': {
      // FtsZ: iconic protofilament chain of tubulin-like beads!
      for (let i = -30; i <= 30; i += 15) {
        const dy = Math.round(Math.abs(i) * 0.12);
        el('circle', { cx: i, cy: dy, r: 9.5, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
        el('circle', { cx: i - 2.5, cy: dy - 2.5, r: 2.5, fill: lt, opacity: 0.7 }, g);
      }
      break;
    }
    case 'zapA': {
      // ZapA: X-shaped tetrameric cross-linker
      el('rect', { x: -11, y: -4, width: 22, height: 8, rx: 4, fill: lt, stroke: s, 'stroke-width': 1.2, transform: 'rotate(24)' }, g);
      el('rect', { x: -11, y: -4, width: 22, height: 8, rx: 4, fill: lt, stroke: s, 'stroke-width': 1.2, transform: 'rotate(-24)' }, g);
      break;
    }
    case 'hexamer': {
      // GpsB: hexameric ring/hexagon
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
      // DivIVA: antiparallel coiled-coil dumbbell
      el('rect', { x: -18, y: -5, width: 36, height: 10, rx: 5, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: -16, cy: 0, r: 6.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      el('circle', { cx: 16, cy: 0, r: 6.5, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'khp': {
      // KH-domain RNA-binding protein (rounded diamond/pill)
      el('rect', { x: -12, y: -9, width: 24, height: 18, rx: 9, fill: lt, stroke: s, 'stroke-width': 1.3 }, g);
      el('path', { d: 'M-6,0 Q0,-6 6,0', fill: 'none', stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'scissor': {
      // Carboxypeptidase (DacB/DacC): Pac-Man / catalytic cleft
      el('path', { d: 'M0,0 L12,-8 A14,14 0 1,0 12,8 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'cbp': {
      // Choline-binding hydrolase (LytA/B/C, CbpD): catalytic head + choline-binding repeat ladder
      el('circle', { cx: 0, cy: -8, r: 10, fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      el('rect', { x: -7, y: 2, width: 14, height: 5, rx: 2, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      el('rect', { x: -7, y: 8, width: 14, height: 5, rx: 2, fill: lt, stroke: s, 'stroke-width': 1.1 }, g);
      break;
    }
    case 'lyaseExo': {
      // MpgB: secreted globular PG lyase
      el('path', { d: 'M-12,-4 A12,12 0 1,1 12,-4 L8,10 L-8,10 Z', fill: f, stroke: s, 'stroke-width': 1.3 }, g);
      break;
    }
    case 'periphMem': {
      // MurG: inner-leaflet peripheral bilobed glycosyltransferase
      el('ellipse', { cx: -7, cy: 0, rx: 10, ry: 9, fill: f, stroke: s, 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: 7, cy: 0, rx: 10, ry: 9, fill: lt, stroke: s, 'stroke-width': 1.2 }, g);
      break;
    }
    case 'enzyme': {
      // Soluble Mur pathway enzyme: clean rounded capsule
      el('rect', { x: -18, y: -12, width: 36, height: 24, rx: 12, fill: lt, stroke: s, 'stroke-width': 1.4 }, g);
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

// Compute label y-offset so text never collides with tall or low shapes
function labelOffsetY(shape) {
  switch (shape) {
    case 'bpbp': case 'bpbpPasta': case 'apbp': case 'stalk': return -42;
    case 'stkP': return -36;
    case 'mapZ': return -104;
    case 'pcsB': return -34;
    case 'lyaseTM': case 'bitopicTop': return -34;
    case 'bitopicSm': return -32;
    case 'bitopic': return -36;
    case 'bitopicBot': return 40;
    case 'ftsK': return 34;
    case 'ezrA': return 28;
    case 'ftsX': return -28;
    case 'atpase': return 20;
    case 'ftsZ': return 24;
    case 'seds': case 'multiTM': case 'multiTM4': return 30;
    case 'cbp': return -25;
    case 'enzyme': return 4; // label inside capsule!
    default: return 24;
  }
}

export function renderEnvelopeMap(container, DB, { onSelectGene, onSelectComplex }) {
  // Build lookup by gene name (lowercase)
  const byGene = new Map();
  for (const g of Object.values(DB.genes)) byGene.set(g.gene.toLowerCase(), g);

  const state = { stage: 'all', group: 'all' };

  container.innerHTML = `
    <div class="map-page">
      <div class="map-hero">
        <div class="map-hero-text">
          <div class="eyebrow">Streptococcus pneumoniae D39 (Serotype 2) &middot; Complete Envelope Atlas</div>
          <h1>Pneumococcal Cell Envelope Map</h1>
          <p class="map-lead">Spatial organization of all ${Object.keys(DB.genes).length} divisome, elongasome, peptidoglycan, teichoic acid, and serotype 2 capsule (<em>cps2</em>) proteins plus ${Object.keys(DB.complexes).length} AlphaFold 3 complexes. Hover to inspect; click any molecule or complex halo to open its reference page.</p>
        </div>
        <div class="map-stats">
          <div class="stat"><span class="stat-n">${Object.keys(DB.genes).length}</span><span class="stat-l">Proteins</span></div>
          <div class="stat"><span class="stat-n">${Object.keys(DB.complexes).length}</span><span class="stat-l">AF3 Complexes</span></div>
          <div class="stat"><span class="stat-n">${DB.edges.length.toLocaleString()}</span><span class="stat-l">Interactions</span></div>
        </div>
      </div>

      <div class="map-toolbar">
        <div class="stage-bar" role="tablist" aria-label="Cell cycle stages">
          <span class="bar-label">Cell Cycle</span>
          ${STAGES.map((st, i) => `
            <button class="stage-pill${i === 0 ? ' on' : ''}" data-stage="${st.id}" role="tab" aria-selected="${i === 0}">
              ${st.label}
            </button>`).join('')}
        </div>
        <div class="filter-bar" aria-label="Subsystem filter">
          <span class="bar-label">Subsystem</span>
          <button class="filter-pill on" data-group="all">All</button>
          ${Object.entries(GROUP_COLORS).map(([k, v]) => `
            <button class="filter-pill" data-group="${k}">
              <i class="dot" style="background:${v.fill}"></i>${v.label}
            </button>`).join('')}
        </div>
      </div>

      <div class="stage-caption" id="stage-caption">${STAGES[0].caption}</div>

      <div class="map-canvas-wrap">
        <svg id="envelope-svg" viewBox="0 0 1180 962" role="img" aria-label="Interactive cross-section map of the Streptococcus pneumoniae D39 cell envelope"></svg>
        <div class="map-tooltip" id="map-tooltip" hidden></div>
      </div>

      <div class="map-footer-grid">
        <div class="map-legend-card">
          <h3>AlphaFold 3 Complexes (ipTM &gt; 0.4)</h3>
          <p class="muted-sm">Dashed regions on the map link directly to multi-chain AF3 predictions with residue-contact tables.</p>
          <div class="cx-chip-list">
            ${Object.values(DB.complexes).map((c) => `
              <a class="cx-chip" href="#complex/${encodeURIComponent(c.id)}">
                <span class="cx-chip-name">${c.name}</span>
                <span class="cx-chip-meta">${c.chains.length} chains &middot; ${c.stage}</span>
              </a>`).join('')}
          </div>
        </div>
        <div class="map-legend-card">
          <h3>Reading the Map</h3>
          <ul class="map-guide-list">
            <li><strong>Shapes mimic real topology:</strong> multi-pass TM barrels (FtsW, RodA, MraY, OatA), PASTA bead stalks (StkP, PBP2x), coiled-coil tweezers (FtsEX–PcsB), hexameric GpsB, and protofilament FtsZ.</li>
            <li><strong>Two concentric rings at midcell:</strong> the <em>outer ring</em> drives peripheral elongation (Rod complex), while the <em>inner ring</em> closes the septum (FtsW–PBP2x).</li>
            <li><strong>Cytoplasmic assembly line:</strong> MurA/Z &rarr; MurF + Ddl synthesize UDP-MurNAc-pentapeptide, feeding MraY &rarr; MurG &rarr; MurM/N at the inner leaflet.</li>
          </ul>
        </div>
      </div>
    </div>
  `;

  const svg = container.querySelector('#envelope-svg');
  const tooltip = container.querySelector('#map-tooltip');
  const captionEl = container.querySelector('#stage-caption');

  // ---- 1. DEFS (subtle gradients & PG pattern) ----
  const defs = el('defs', {}, svg);

  // Extracellular / PG sky-paper gradient
  const pgGrad = el('linearGradient', { id: 'pgGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#f5ebd6', 'stop-opacity': '0.25' }, pgGrad);
  el('stop', { offset: '100%', 'stop-color': '#ebd9b5', 'stop-opacity': '0.55' }, pgGrad);

  // Cytoplasm gradient
  const cytoGrad = el('linearGradient', { id: 'cytoGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#f0f4f8', 'stop-opacity': '0.75' }, cytoGrad);
  el('stop', { offset: '100%', 'stop-color': '#faf8f4', 'stop-opacity': '0.4' }, cytoGrad);

  // PG mesh pattern (subtle cross-linked glycan strands)
  const pat = el('pattern', { id: 'pgMesh', width: 28, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
  el('line', { x1: 0, y1: 7, x2: 28, y2: 7, stroke: '#d4bc8c', 'stroke-width': 1.2, opacity: 0.55 }, pat);
  el('line', { x1: 14, y1: 0, x2: 14, y2: 14, stroke: '#c7aa72', 'stroke-width': 0.9, 'stroke-dasharray': '2,2', opacity: 0.45 }, pat);

  // Arrowhead marker for Mur pathway
  const marker = el('marker', {
    id: 'arrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
    markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
  }, defs);
  el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#8a72b0' }, marker);

  // ---- 2. ANATOMICAL BACKGROUND LAYERS ----
  const bg = el('g', { class: 'map-anatomy' }, svg);

  // Extracellular space label
  el('text', { x: 18, y: 26, class: 'layer-tag' }, bg).textContent = 'EXTRACELLULAR SURFACE & TEICHOIC ACIDS';

  // Peptidoglycan (PG) sacculus band with septal invagination dip in the middle
  el('path', {
    d: 'M 14,92 L 1166,92 L 1166,246 L 810,246 C 770,246 750,278 615,278 C 480,278 460,246 420,246 L 14,246 Z',
    fill: 'url(#pgGrad)', stroke: '#d9c296', 'stroke-width': 1.2,
  }, bg);
  el('path', {
    d: 'M 14,92 L 1166,92 L 1166,246 L 810,246 C 770,246 750,278 615,278 C 480,278 460,246 420,246 L 14,246 Z',
    fill: 'url(#pgMesh)',
  }, bg);
  el('text', { x: 18, y: 112, class: 'layer-tag' }, bg).textContent = 'PEPTIDOGLYCAN (PG) CELL WALL';

  // Subtle WTA/LTA wavy vertical chains anchored to PG
  for (let x = 58; x < 1150; x += 92) {
    if (x > 210 && x < 450) continue; // leave space for LytA/B/C
    if (x > 990 && x < 1120) continue;
    el('path', {
      d: `M${x},92 q-5,-12 0,-24 q5,-12 0,-24`,
      fill: 'none', stroke: '#cbb282', 'stroke-width': 1.4, opacity: 0.6,
    }, bg);
    el('circle', { cx: x, cy: 44, r: 2.5, fill: '#cbb282', opacity: 0.7 }, bg);
  }

  // Cytoplasm background
  el('path', {
    d: 'M 14,332 L 420,332 C 460,332 480,354 615,354 C 750,354 770,332 810,332 L 1166,332 L 1166,704 L 14,704 Z',
    fill: 'url(#cytoGrad)',
  }, bg);

  // Cytoplasmic membrane lipid bilayer (curves inward at the septum!)
  const outerMem = 'M 14,292 L 420,292 C 460,292 480,312 615,312 C 750,312 770,292 810,292 L 1166,292';
  const innerMem = 'M 14,330 L 420,330 C 460,330 480,350 615,350 C 750,350 770,330 810,330 L 1166,330';
  const memBand = 'M 14,292 L 420,292 C 460,292 480,312 615,312 C 750,312 770,292 810,292 L 1166,292 '
                + 'L 1166,330 L 810,330 C 770,330 750,350 615,350 C 480,350 460,330 420,330 L 14,330 Z';
  el('path', { d: memBand, fill: '#f7e6c4', opacity: 0.85 }, bg);
  el('path', { d: outerMem, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
  el('path', { d: innerMem, fill: 'none', stroke: '#c99c4e', 'stroke-width': 2.4 }, bg);
  el('text', { x: 18, y: 315, class: 'layer-tag mem-tag' }, bg).textContent = 'MEMBRANE';

  // Zone headers across top of PG / cytoplasm
  const zoneHeaders = [
    { x: 225, y: 74,  text: 'PERIPHERAL ELONGATION (OUTER RING)', cls: 'zone-h elong' },
    { x: 615, y: 74,  text: 'SEPTAL CONSTRICTION (INNER RING)',    cls: 'zone-h div' },
    { x: 965, y: 74,  text: 'aPBPs, MODIFICATION & HYDROLASES',    cls: 'zone-h pbp' },
  ];
  for (const z of zoneHeaders) {
    const t = el('text', { x: z.x, y: z.y, 'text-anchor': 'middle', class: z.cls }, bg);
    t.textContent = z.text;
  }

  // Cytoplasmic sub-panels (clean framed boxes for Mur pathway & Dlt cluster)
  el('rect', {
    x: 26, y: 548, width: 454, height: 146, rx: 12,
    fill: '#f7f3fc', stroke: '#d8cce8', 'stroke-width': 1.2,
  }, bg);
  el('text', { x: 40, y: 568, class: 'subpanel-tag' }, bg).textContent = 'CYTOPLASMIC PG PRECURSORS (UDP-GlcNAc → UDP-MurNAc-5P)';

  // Lipid I/II box
  el('rect', {
    x: 92, y: 410, width: 332, height: 106, rx: 12,
    fill: '#faf5ff', stroke: '#dfd2ef', 'stroke-width': 1.1, 'stroke-dasharray': '4,3',
  }, bg);
  el('text', { x: 106, y: 426, class: 'subpanel-tag' }, bg).textContent = 'MEMBRANE LIPID CYCLE (LIPID I → LIPID II → BRANCHING)';

  // Dlt cluster box
  el('rect', {
    x: 996, y: 378, width: 166, height: 174, rx: 12,
    fill: '#fdf8eb', stroke: '#e8d6a8', 'stroke-width': 1.1, 'stroke-dasharray': '4,3',
  }, bg);
  el('text', { x: 1010, y: 394, class: 'subpanel-tag' }, bg).textContent = 'D-ALANYLATION (Dlt)';

  // Lower-band Panel 1: Upstream Precursors, Lipid II Amidation & Und-P Cycle
  el('rect', {
    x: 24, y: 718, width: 356, height: 230, rx: 12,
    fill: '#f7f3fc', stroke: '#d8cce8', 'stroke-width': 1.2,
  }, bg);
  el('text', { x: 38, y: 736, class: 'subpanel-tag' }, bg).textContent = 'PRECURSORS, LIPID II AMIDATION & UND-P CYCLE';

  // Lower-band Panel 2: Teichoic Acid (WTA / LTA) & Choline Pathway
  el('rect', {
    x: 394, y: 718, width: 384, height: 230, rx: 12,
    fill: '#eef8fa', stroke: '#bddce2', 'stroke-width': 1.2,
  }, bg);
  el('text', { x: 408, y: 736, class: 'subpanel-tag' }, bg).textContent = 'TEICHOIC ACID (WTA / LTA), CHOLINE & LCP LIGASES';

  // Lower-band Panel 3: Serotype 2 Capsule (D39 cps2) & Sortase
  el('rect', {
    x: 792, y: 718, width: 368, height: 230, rx: 12,
    fill: '#faf2fa', stroke: '#dfc2df', 'stroke-width': 1.2,
  }, bg);
  el('text', { x: 806, y: 736, class: 'subpanel-tag' }, bg).textContent = 'SEROTYPE 2 CAPSULE (D39 cps2) & SORTASE A';

  // Pathway arrows in Mur cascade
  const arrows = [
    [98, 594, 128, 612], [98, 646, 128, 624], // MurA/Z -> MurB
    [170, 618, 198, 618], // MurB -> MurC
    [238, 618, 266, 618], // MurC -> MurD
    [306, 618, 334, 618], // MurD -> MurE
    [374, 618, 402, 618], // MurE -> MurF
    [422, 658, 422, 634], // Ddl -> MurF
    [422, 602, 160, 496], // MurF -> MraY (curved dashed)
    [164, 470, 196, 470], // MraY -> MurG
    [246, 472, 282, 472], // MurG -> MurM
    [326, 472, 352, 472], // MurM -> MurN
  ];
  for (let i = 0; i < arrows.length; i++) {
    const [x1, y1, x2, y2] = arrows[i];
    if (i === 7) {
      el('path', {
        d: `M 422,604 C 422,528 140,552 140,498`,
        fill: 'none', stroke: '#8a72b0', 'stroke-width': 1.3, 'stroke-dasharray': '4,3',
        'marker-end': 'url(#arrow)', opacity: 0.75,
      }, bg);
    } else {
      el('line', {
        x1, y1, x2, y2, stroke: '#8a72b0', 'stroke-width': 1.3,
        'marker-end': 'url(#arrow)', opacity: 0.75,
      }, bg);
    }
  }

  // Z-ring cytoplasmic label
  el('text', { x: 618, y: 492, 'text-anchor': 'middle', class: 'subpanel-tag' }, bg).textContent = 'Z-RING & EARLY DIVISOME';

  // ---- 3. COMPLEX HALOS (clickable regions) ----
  const haloLayer = el('g', { class: 'map-halos' }, svg);
  const haloEls = new Map();
  for (const h of COMPLEX_HALOS) {
    const c = DB.complexes[h.id];
    if (!c) continue;
    const col = GROUP_COLORS[h.group] || GROUP_COLORS.divisome;
    const g = el('g', {
      class: 'cx-halo',
      'data-cx': h.id,
      tabindex: '0',
      role: 'button',
      'aria-label': `Complex ${c.name}`,
    }, haloLayer);
    el('rect', {
      x: h.x, y: h.y, width: h.w, height: h.h, rx: 12,
      fill: col.light, 'fill-opacity': h.nested ? '0.45' : '0.35',
      stroke: col.fill, 'stroke-width': h.nested ? 1.2 : 1.5,
      'stroke-dasharray': h.nested ? '3,3' : '5,4',
    }, g);
    const lbl = el('text', {
      x: h.x + 8, y: h.nested ? h.y + h.h - 6 : h.y + 13,
      class: 'halo-label', fill: col.stroke,
    }, g);
    lbl.textContent = h.label;

    g.addEventListener('mouseenter', (ev) => showTooltip(ev, {
      title: c.name,
      sub: `AF3 Complex · ${c.chains.length} chains · ${c.stage}`,
      body: (c.does || '').replace(/\*/g, ''),
      hint: 'Click to open 3D complex & interface contacts',
    }));
    g.addEventListener('mousemove', moveTooltip);
    g.addEventListener('mouseleave', hideTooltip);
    g.addEventListener('click', (ev) => { ev.stopPropagation(); onSelectComplex(h.id); });
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelectComplex(h.id); } });
    haloEls.set(h.id, g);
  }

  // ---- 4. PROTEIN SILHOUETTE NODES ----
  const nodeLayer = el('g', { class: 'map-nodes' }, svg);
  const nodeEls = new Map();

  for (const spec of MAP_NODES) {
    const geneObj = byGene.get(spec.gene.toLowerCase());
    if (!geneObj) continue;
    const col = GROUP_COLORS[spec.group] || GROUP_COLORS.divisome;

    const g = el('g', {
      class: 'mol-node',
      transform: `translate(${spec.x},${spec.y})`,
      'data-gene': geneObj.gene,
      'data-group': spec.group,
      tabindex: '0',
      role: 'button',
      'aria-label': `${geneObj.gene} (${geneObj.locus})`,
    }, nodeLayer);

    // Subtle selection/hover ring behind shape
    el('circle', { cx: 0, cy: 0, r: 22, class: 'mol-glow', fill: col.fill }, g);

    // Structure-mimicking vector shape
    drawShape(g, spec.shape, col);

    // Gene label
    const ly = labelOffsetY(spec.shape);
    const lbl = el('text', {
      x: 0, y: ly, 'text-anchor': 'middle',
      class: spec.shape === 'enzyme' ? 'mol-label inside' : 'mol-label',
    }, g);
    lbl.textContent = geneObj.gene;

    // Tooltip & click
    const topoStr = [
      geneObj.topology?.call,
      geneObj.topology?.n_tm ? `${geneObj.topology.n_tm} TM` : null,
      `${geneObj.aa} aa`,
    ].filter(Boolean).join(' · ');

    g.addEventListener('mouseenter', (ev) => showTooltip(ev, {
      title: `${geneObj.gene}`,
      locus: geneObj.locus,
      sub: `${spec.zone} · ${topoStr}`,
      body: (geneObj.tldr || geneObj.protein_name || geneObj.function || '').replace(/\*/g, '').slice(0, 160),
      hint: 'Click to open protein page & 3D AlphaFold structure',
    }));
    g.addEventListener('mousemove', moveTooltip);
    g.addEventListener('mouseleave', hideTooltip);
    g.addEventListener('click', (ev) => { ev.stopPropagation(); onSelectGene(geneObj.gene); });
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelectGene(geneObj.gene); } });

    nodeEls.set(geneObj.gene.toLowerCase(), { el: g, spec, geneObj });
  }

  // ---- Tooltip positioning ----
  const wrap = container.querySelector('.map-canvas-wrap');
  function showTooltip(ev, info) {
    tooltip.innerHTML = `
      <div class="tt-head">
        <strong>${info.title}</strong>
        ${info.locus ? `<span class="tt-locus">${info.locus}</span>` : ''}
      </div>
      <div class="tt-sub">${info.sub}</div>
      ${info.body ? `<div class="tt-body">${info.body}</div>` : ''}
      <div class="tt-hint">${info.hint}</div>
    `;
    tooltip.hidden = false;
    moveTooltip(ev);
  }
  function moveTooltip(ev) {
    const r = wrap.getBoundingClientRect();
    let x = ev.clientX - r.left + 14;
    let y = ev.clientY - r.top + 14;
    const tw = tooltip.offsetWidth || 260;
    const th = tooltip.offsetHeight || 110;
    if (x + tw > r.width - 10) x = Math.max(10, ev.clientX - r.left - tw - 14);
    if (y + th > r.height - 10) y = Math.max(10, ev.clientY - r.top - th - 14);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }
  function hideTooltip() { tooltip.hidden = true; }

  // ---- Filtering & Stage Highlighting ----
  function applyFilters() {
    const st = STAGES.find((s) => s.id === state.stage) || STAGES[0];
    const stageGenes = st.genes ? new Set(st.genes.map((x) => x.toLowerCase())) : null;
    const stageCxs = st.complexes ? new Set(st.complexes) : null;

    captionEl.textContent = st.caption;

    for (const [key, { el: g, spec }] of nodeEls.entries()) {
      const okStage = !stageGenes || stageGenes.has(key);
      const okGroup = state.group === 'all' || spec.group === state.group;
      const active = okStage && okGroup;
      g.classList.toggle('dim', !active);
      g.classList.toggle('lit-stage', active && (!!stageGenes || state.group !== 'all'));
    }

    for (const [cxId, g] of haloEls.entries()) {
      const haloSpec = COMPLEX_HALOS.find((h) => h.id === cxId);
      const okStage = !stageCxs || stageCxs.has(cxId);
      const okGroup = state.group === 'all' || (haloSpec && haloSpec.group === state.group);
      g.classList.toggle('dim', !(okStage && okGroup));
    }
  }

  container.querySelectorAll('.stage-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stage = btn.dataset.stage;
      container.querySelectorAll('.stage-pill').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      applyFilters();
    });
  });

  container.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.group = btn.dataset.group;
      container.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('on', b === btn));
      applyFilters();
    });
  });
}

// Helper for mini-map location pill on individual gene pages
export function getGeneMapZone(geneName) {
  const hit = MAP_NODES.find((n) => n.gene.toLowerCase() === String(geneName || '').toLowerCase());
  if (!hit) return null;
  const col = GROUP_COLORS[hit.group] || GROUP_COLORS.divisome;
  const stages = STAGES.filter((s) => s.genes && s.genes.some((g) => g.toLowerCase() === hit.gene.toLowerCase()))
    .map((s) => s.short);
  return { zone: hit.zone, group: hit.group, color: col, stages };
}
