# Pneumococcal Cell Envelope Atlas

An internal working reference for cell division, cell elongation, peptidoglycan (PG) synthesis, teichoic acid (LTA/WTA) and serotype 2 capsule (*cps2*) pathways, and conserved Gram-positive division/elongation homologs in *Streptococcus pneumoniae* D39. Features an interactive cross-section Envelope Map, SNFG-depicted `Pathways`, a `Genetic Interactions` tab and network, 6 validated AlphaFold 3 (AF3) subcomplexes, 4 whole-machinery 3D spatial assemblies, and one page per protein with its AlphaFold structure, subcellular localization, and source-attributed interactions.

Static client-side web app with no build step. Serve locally with `python3 serve.py` (then open <http://localhost:8000>) or publish via GitHub Pages.

## What is in it

**135 proteins**, **6 complexes**, and **101 references** across 9 catalog categories:

| Category | Count | Scope |
|---|---|---|
| Divisome (`divisome`) | 26 | Z-ring positioning, septal PG synthesis, FtsEX–PcsB, StkP/PhpP, WalRK, chromosome segregation |
| PG precursors & Und-P cycle (`PG_synthesis`) | 25 | *glmSMU*, soluble *mur* cascade, Lipid I/II (*mraY*, *murG*), *murJ*, *uppS*, *uppP*/*pgpB*, *uptA*/*popT*, *pgcA*/*galU*, *garP*/*macP* |
| Teichoic acid & choline (`teichoic_acid`) | 22 | UDP-AATGal (*aatA*, *aatB_TA*), CDP-ribitol (*tarIJ*), choline (*licABC*, *licD1–3*), glycosyltransferases (*spr1655*, *spr0091*, *spr1223*, *spr1224*), *tarPQ*, *tacF*, *lafA*/*cpoA*/*tacL*, *lytR*/*psr* |
| Serotype 2 capsule (`capsule`) | 17 | Complete D39 *cps2* operon (*cps2A*–*cps2O*, *cps2T*, plus *cps2P* documented as a non-functional *glf* pseudogene remnant) |
| PG modification & sorting (`PG_modification`) | 12 | *dltXABCD*, *murMN*, *murT*/*gatD*, *pgdA*, *oatA*, *srtA* |
| Gram-positive homologs (`gram_pos_homologs`) | 12 | Dedicated bottom catalog section (*ireB*, *ypsA*, *whiA*, *ylmE*, *ylmG*, *ylmH*, *cdaA*, *cdaR*, *pde1*, *pde2*, *clpX*, *glmR*) |
| Elongasome (`elongasome`) | 8 | *rodA*, *mreC*, *mreD*, *rodZ*, *cozEa*, *cozEb*, *copD*, *mpgA* |
| Penicillin-binding proteins (`PBP`) | 7 | *pbp2x*, *pbp2b*, *pbp1a*, *pbp2a*, *pbp1b*, *dacB*, *dacC* |
| PG hydrolases (`hydrolase`) | 6 | *pcsB*, *lytA*, *lytB*, *lytC*, *cbpD*, *mpgB* |

| Layer | Provenance |
|---|---|
| Gene identity, category, length | `pooled-af3-webapp`, `dual-tnseq-explorer`, and primary D39 literature |
| SPR / SP aliases | `dual-tnseq-explorer` and UniProtKB / RefSeq cross-references |
| UniProt accession | Matched on the D39 `SPD_` ordered-locus tag against UniProtKB (`data/spd_to_uniprot.json` maps D39 loci) |
| Protein name, function, subcellular location, TRANSMEM / SIGNAL features | UniProtKB (CC BY 4.0) |
| Structures | AlphaFold DB models bundled under `structures/AF-*.pdb`, plus 6 AF3 complexes (`structures/complex-*.pdb`) |
| Interactions | 3,970 screen/PPI edges across 6 sources plus 36 curated primary genetic interactions |

## Pathways (SNFG LTA/WTA & Serotype 2 Capsule)

The **Pathways** tab (`#pathways`) renders pure-SVG biosynthetic cascades using standard Symbol Nomenclature for Glycans (SNFG) symbols across three cellular compartments (`Extracellular / PG Wall`, `30 Å Cytoplasmic Membrane`, `Cytoplasm`):

1. **Teichoic Acids (LTA & WTA, `#pathways/ta`):** Cytoplasmic precursor synthesis (*pgcA*, *galU*, *aatA*, *aatB_TA*, *tarJ*, *tarI*, *licB*/*licA*/*licC*), assembly of the pneumococcal pseudo-pentasaccharide repeating unit `AATGal–Glc–Rib-ol-5P–GalNAc(PCho)–GalNAc(PCho)` on Und-P (*spr1655*, *spr0091*, *spr1223*, *spr1224*, *licD3*, *licD1*, *licD2*), polymerization and translocation (*tarP*/*tarQ*, *tacF*), and the membrane-surface bifurcation between **LTA** (*lafA*, *cpoA*, *tacL* onto Glc-DAG) and **WTA** (LCP ligases *lytR*, *psr*, *cps2A* onto PG MurNAc C6-OH), plus *dltXABCD* D-alanylation. Note: *licD4* is native to *S. oralis* and absent from *S. pneumoniae* D39.
2. **Serotype 2 Capsule (`#pathways/cps`):** Nucleotide-sugar synthesis (*pgcA*, *galU*, *cps2K*, *cps2L*/*cps2M*/*cps2N*/*cps2O*), inner-leaflet hexasaccharide repeat-unit assembly on Und-P (*cps2E*, *cps2T*, *cps2F*, *cps2G*, *cps2I*; *cps2P* is a non-catalytic *glf* pseudogene remnant excluded from enzymatic arrows), export and polymerization (*cps2J*, *cps2H*) regulated by the *cps2C*–*cps2D*–*cps2B* tyrosine-kinase hub, and PG attachment by *cps2A* (redundant with *lytR*/*psr*).

Both sub-views explicitly wire in shared **Und-P carrier recycling** (*uppP*/*pgpB*, *uptA*/*popT* competing with *mraY*/*murG*/*murJ*), **nascent PG supply** (*ftsW*–*pbp2x*, *rodA*–*pbp2b*, *pbp1a*), **choline-binding hydrolases** (*lytB*, *lytA*, *lytC*, *cbpD*), and **cell-division coordination** (*walK*, *ftsZ*, *mapZ*, *stkP*).

## Gram-Positive Division & Elongation Homologs

A dedicated section at the bottom of the Directory drawer (**Gram-positive division & elongation homologs**) houses 12 verified *S. pneumoniae* D39 orthologs/homologs of characterized Firmicute and Actinobacteria division and elongation factors, each carrying a **Homolog Provenance** card documenting source organisms, source genes, conserved InterPro domains, and Crossref-verified primary citations:

- *ireB* (`SPD_0180`, *reoM*), *ypsA* (`SPD_0338`), *whiA* (`SPD_1394`), *ylmE* (`SPD_1478`), *ylmG* (`SPD_1476`), *ylmH* (`SPD_1475`), *cdaA* (`SPD_1392`, *dacA*), *cdaR* (`SPD_1391`), *pde1* (`SPD_2032`, *gdpP*), *pde2* (`SPD_1153`), *clpX* (`SPD_1399`), and *glmR* (`SPD_1395`, *yvcK*).

Eight additional Gram-positive factors checked against D39 (`UP000001452`) and found absent—including *facZ*, *pcdA*, *dedA2* (`SPD_1145` carries an HD domain, whereas `SPD_1530` *uptA* is the sole D39 DedA protein), *ylmD*, *sweC*/*sweD*/*cwlO*, *tcaA*, *reoY*, and *walH*/*walI*—are documented in `gaps.homologs_checked_absent` rather than forced into the catalog.

## Genetic Interactions Tab & Sources

The **Genetic Interactions** tab (`#interactions`) provides two integrated components restricted strictly to **genetic interactions** (excluding computational `STRING` protein–protein associations, which remain clearly labeled on individual protein `Interactions` tabs):

1. **Interactive Pure-SVG Genetic Interaction Network:** Displays all 135 cataloged proteins grouped by functional module with working toggles for **Negative** (synthetic lethal/sick and negative screen scores) and **Positive** (genetic suppression/epistasis and positive buffering scores) interactions, evidence-tier filtering (`All`, `Primary Literature & Sup-seq`, `High-Throughput Screens`), module filters, and 1-hop node focus (`#interactions/<gene>`).
2. **Per-Protein Genetic Interaction Summaries:** Always presents **Primary Literature & Validated Suppression** (36 curated pairs in `curated_genetic_interactions`, 57 `Sup-seq` suppressor edges, and validated `Dual Tn-seq` pairs) **first**, followed by high-throughput screens (`Dual Tn-seq (strict)`, `Dual Tn-seq`, `Dual CRISPRi-seq (Veening)`, `RB-TnSeq`) with an optional toggle for non-catalog genome-wide partners.

Every row retains its source; nothing is merged across non-commensurable assays:

| Source | Kind | Edges | Origin / Reference |
|---|---|---|---|
| `Sup-seq` | genetic suppression | 57 | Sham lab, Ng et al. 2026 ([10.1038/s41467-026-78840-y](https://doi.org/10.1038/s41467-026-78840-y)) |
| `Dual Tn-seq (strict)` | genetic interaction | 1,227 | Sham lab, Zik et al. 2025 ([10.1126/science.adt7685](https://doi.org/10.1126/science.adt7685)) |
| `Dual Tn-seq` | genetic interaction | 17 | Sham lab, Zik et al. 2025 ([10.1126/science.adt7685](https://doi.org/10.1126/science.adt7685)) |
| `Dual CRISPRi-seq (Veening)` | genetic interaction | 1,575 | Dénéréaz et al. 2025 ([10.1016/j.cels.2025.101408](https://doi.org/10.1016/j.cels.2025.101408)) |
| `RB-TnSeq` | genetic interaction | 938 | external |
| `STRING` | predicted association (PPI) | 156 | STRING db (excluded from Genetic Interactions tab/network) |

## Localization

Two independent annotations are shown side by side rather than reconciled:

- **UniProtKB** — topology class derived from TRANSMEM and SIGNAL features, subcellular-location comments, and GO cellular-component terms, with the transmembrane helix count.
- **Sham lab annotation** — the 13-value vocabulary from `dual-tnseq-explorer` (`Intracellular`, `Multi-transmembrane`, `LPxTG Cell-wall anchored`, and so on), collapsed to cytoplasmic / membrane / secreted / lipoprotein / LPXTG, with the original string kept.

Where the two disagree the page shows a **sources disagree** badge. Of the 28 entries that carry a lab annotation to compare against, five disagree: *dacB* is now aligned after topology review, leaving *divIB*, *dltA*, *mapZ*, *mpgA*, and *rodZ* flagged for inspection—UniProt misses the single N-terminal helix on several of them.

**Septal** localization is flagged when UniProt's subcellular-location or function text reports localization to the septum, midcell, or division site, and the PubMed IDs behind that statement are linked on the badge. Eighteen of the 135 proteins carry it, 11 of them without a UniProt-linked citation. Absence of the badge means nothing was recorded in UniProt, not that the protein is non-septal.

## Structure viewer

3Dmol.js v2.5.5 is vendored locally (`js/vendor/3Dmol-min.js`). Default style on monomer pages is a semi-transparent van der Waals surface over a cartoon backbone, colored by chain segment:

- blue — cytoplasmic
- amber — transmembrane helix
- green — extracytoplasmic
- violet — signal peptide

Segment boundaries come from UniProt TRANSMEM and SIGNAL features (supplemented by documented AlphaFold bilayer-slab projections where UniProt omits TM helices); the sides are assigned by alternating across successive helices from the annotated orientation. The surface opacity slider, backbone toggle, InterPro domain-coloring mode, and pLDDT coloring mode are in the controls strip. Structures are AlphaFold predictions, not experimental models.

## Layout

```
index.html               page shell + templates + password gate
css/style.css            responsive theme, SNFG & GI network styling
js/gate.js               decrypts data/core.enc.json in-browser
js/wiki.js               router, directory drawer, protein & complex views
js/map.js                4-process dividing-cell Envelope Map (SVG)
js/pathways.js           SNFG LTA/WTA & Serotype 2 CPS Pathways (SVG)
js/gi.js                 Genetic Interactions network (SVG) & summaries
js/assemblies.js         4 Whole-Machinery 3D Spatial Assemblies (3Dmol.js)
js/vendor/3Dmol-min.js   vendored 3Dmol.js v2.5.5
data/core.enc.json       encrypted data payload (shipped)
structures/              AF-*.pdb monomers + 6 validated complex-*.pdb models
tools/audit.py           structural, citation, UI-ref & prose audit
tools/crypt.mjs          lock / unlock data/core.json
serve.py                 local static server
```

## The password

The wiki asks for a password before it shows anything. This is to keep a working reference, parts of which are not yet checked against a primary source, from being found and cited by someone who wandered in. It is not protecting secrets: every structure is a public AlphaFold model and every interaction call traces to a published paper or to this lab's published screens.

GitHub Pages has no server to check a password against, so a password compared in JavaScript would leave the data readable at its own URL and stop nobody. Instead the payload itself is encrypted — AES-256-GCM under a PBKDF2-SHA256 key, 250,000 iterations — and `data/core.json` is kept out of the repository. The password is normalized before use (trimmed, lowercased, spaces removed), so case and spacing do not matter. It is held in `sessionStorage` for the tab, so a reload does not ask again.

The structure files are **not** encrypted. They are unmodified AlphaFold DB downloads and AF3 predictions, public at source.

## Editing the data

`data/core.json` is gitignored; `data/core.enc.json` is what ships. To change the data:

```
node tools/crypt.mjs unlock     # core.enc.json -> core.json
# edit data/core.json
node tools/crypt.mjs lock       # core.json -> core.enc.json
git add data/core.enc.json && git commit
```

Set `WIKI_PASSWORD` to use a password other than the default.

## Adding a protein

Append an entry to `genes` in `data/core.json` with at least `locus`, `gene`, `category`, `aa`, `uniprot`, `segments`, `topology`, `ecoli`, `external`, and `septal`, drop `structures/AF-<accession>.pdb` beside the others, and set `pdb` to that path. The sidebar, search, genetic interaction network, and interaction tables pick it up automatically. New interaction rows go in `edges` with a `source` key that exists in `sources`.

## References

**101 references** across all **135 proteins**, with a unified registry under `references` in `data/core.json`. Forty-five proteins carry detailed literature review notes stating what each paper establishes and how far it was read, while conserved core enzymes without pneumococcus-specific primary claims retain transparent UniProt annotations and curated baseline references.

One label carries one DOI and one DOI carries one label, both enforced by `tools/audit.py`.

## Names across species

The field has a real cross-species naming problem, so every protein page carries its alternative names and its *E. coli* counterpart, and each mapping says what it rests on: **published** (the cited paper states it), **shared name** (the same gene name is used in *E. coli* — a note on nomenclature, not a verified orthology call), **absent**, **not established**, or **functional counterpart, not a homolog**. Seven carry an explicit warning:

| | |
|---|---|
| DivIB | is **FtsQ**, not FtsB |
| DivIC | is **FtsB** — reading DivIB as FtsB is the common error |
| PBP2x | is **FtsI**, which is **PBP3** in *E. coli* |
| PBP2b | the elongasome bPBP here, but the **septal** bPBP in *B. subtilis* |
| PBP1a, PBP2a, PBP1b | class A PBPs, but not one-to-one with *E. coli* PBP1A/1B/1C |
| PBP2a | not the *S. aureus* methicillin-resistance PBP2a |

## Stoichiometry

Where it is known, each complex page states it with the source. Where it is not, one copy of each component is assumed so the complex can be shown, and the figure is marked **(assumed)** in a different color. That assumption carries no evidence.

Sourced: the two SEDS–bPBP pairs are 1:1; FtsX is dimeric; GpsB is hexameric and offers six SRxxR binding sites, though how many are occupied is undetermined.

## Homology checks

Every *E. coli* mapping with an InterPro assignment was checked against InterPro: 29 share a domain family with the protein they are mapped to, and each page lists the shared family accessions. Two carry explicit non-homology warnings (*pcsB* vs *envC*, and *dacB*), alongside the *rodA*/*mrdB* naming note:

- **PcsB is not EnvC.** They share no InterPro family. PcsB is a CHAP-domain hydrolase, active on its own once its coiled coil is removed; EnvC is a degenerate LytM that activates other amidases. The pair occupy the same slot behind FtsEX — a functional counterpart, not an ortholog, and the page says so.
- **Pneumococcal *dacB* is not *E. coli* *dacB*.** Same gene name, different families.
- **RodA:** the *E. coli* gene is *mrdB*; *rodA* is a synonym of it, not a primary name.

Two gene-name collisions are worth knowing: in *E. coli*, *ftsB* is both the divisome gene and a historical synonym of *nrdB* (a ribonucleotide reductase), and *envC* is also a synonym of *acrE*.

## Validated AF3 Complexes & Whole-Machinery 3D Spatial Assemblies

**6 complexes** are retained with AF3-docked atomic models (`ipTM > 0.4`), with membership and function synthesized largely from Briggs, Bruce, Naskar, Winkler & Roper 2021, *The Pneumococcal Divisome* ([10.3389/fmicb.2021.737396](https://doi.org/10.3389/fmicb.2021.737396)):

| Complex | Chains | Interface pTM |
|---|---|---|
| FtsW–PBP2x | 2 | 0.86 |
| RodA–PBP2b | 2 | 0.84 |
| DivIB–DivIC–FtsL (the FtsQLB homolog) | 3 | 0.63 |
| FtsEX–PcsB | 4 | 0.58 |
| Rod complex (elongasome) | 6 | 0.52 |
| GarP–PBP1a | 2 | 0.45 |

Thirteen assemblies were folded; these six are the ones whose model reached an interface pTM above 0.4. The other seven sub-threshold or unmodeled assemblies (`z-ring`, `coze-pbp1a`, `macp-pbp2a`, `gpsb-pbp2a`, `gpsb-remodeling`, `copd-pbp1a`, `copd-pbp2b`) were removed from `complexes`, archived in `af3/archive_jobs_removed_complexes.json`, and retained on the member protein pages as **documented interactions** (22 records across 16 proteins), each stating that no AF3 model cleared the 0.4 ipTM threshold.

Alongside the 6 validated AF3 subcomplexes, **4 Whole-Machinery 3D Spatial Assemblies** (`#assembly/divisome`, `#assembly/elongasome`, `#assembly/capsule`, `#assembly/teichoic`) orient bundled AlphaFold monomers upright inside a shared 30 Å membrane slab (`js/assemblies.js`: 17 divisome, 12 elongasome/aPBP, 7 *cps2*, and 14 teichoic acid/Dlt subunits) with an explicit **"Placed Together · Not Computationally Docked"** banner so schematic spatial placement is never confused with predicted atomic interfaces.

## Subcellular localization

Calls are grounded across UniProtKB TRANSMEM / SIGNAL features, UniProtKB subcellular-location comments, GO cellular-component terms, and primary-literature / AlphaFold bilayer-slab projections (especially for multi-pass transporters such as *murJ*, *cozEa*, *cozEb*, *cps2J*, *cps2H*, *tacL*, *uptA*, *popT*, and *pgpB* where UniProt misses TM segments). Where none of the three UniProt sources annotates localization, the call is **not annotated** rather than defaulting silently to cytoplasmic.

## Complex pages

Each complex has its own page at `#complex/<id>`, showing every component in one viewer with an explicit `AF3 ipTM` header badge. Pointing at a component fills in its surface and grays the rest; clicking opens that protein's page. The page also lists any interaction between the components that the screens in this wiki report.

The structures in `structures/complex-*.pdb` are AlphaFold 3 predictions of the assembly: for each complex, the best-ranked of the five models the AlphaFold Server returns for a job, converted from the ranked CIF, with per-atom pLDDT in the B-factor column. Under the viewer the page lists where the chains touch, as residue pairs within 5 Å over heavy atoms. That contact list is a property of the prediction and not an experimental measurement.

## Gene names

Each source table carries its own vintage of gene naming, and two of them (RB-TnSeq, Dual CRISPRi-seq) carry no gene names at all. Interaction tables therefore display **this wiki's** canonical name for any partner it has a record for, so one protein reads the same on every page; where the source table called it something else, that label is shown beside it in italics. The underlying `ga`/`gb` fields in `data/core.json` keep each source's own wording untouched.

Original naming corrections verified against UniProtKB (`UP000001452`):

- **SPD_0767 *dacA* → *dacC*.** In D39, *dacA* (*cdaA*) names the diadenylate cyclase `A0A0H2ZPG9` at `SPD_1392`.
- **SPD_0912 *pmp23* → *mpgB*** (Taguchi et al. 2021, [10.1073/pnas.2103740118](https://doi.org/10.1073/pnas.2103740118)); UniProtKB still lists *pvaA*.
- **SPD_0549 *dacB*** keeps its literature name while flagging the UniProtKB `A0A0H2ZP28` length discrepancy (238 vs 271 aa).
- **SPD_1619 *aatB_TA* vs SPD_1328 *aatB*** carries an explicit `naming_caution` distinguishing the TA aminotransferase from the aspartate aminotransferase *aatB*.

## Verification

`tools/audit.py` is the standing check: run `python3 tools/audit.py`, which exits non-zero on any failure. **All 37 checks pass over 135 proteins, 6 complexes, and 101 references.** Every check is written so that missing evidence fails — a check that cannot be performed reports UNCHECKED and counts as a failure, never as a pass.

### 2026-12-22 Expansion & Crossref Audit

- Added 16 teichoic acid / Und-P precursor & recycling enzymes, 10 serotype 2 *cps2* operon entries (*cps2P* marked as non-catalytic *glf* pseudogene), and 12 *S. pneumoniae* D39 Gram-positive division/elongation homologs (*cdaR* verified at `SPD_1391` `A0A0H2ZR21`).
- Verified all 101 DOIs in `references` via Crossref (none retracted), all 36 `curated_genetic_interactions`, all `homolog_provenance` records, and 100% static resolution of `PATHWAY_GENES` (`js/pathways.js`), `PROCESS_VIEWS` (`js/map.js`), and `ASSEMBLIES` (`js/assemblies.js`) against `data/core.json`.
- Verified byte-for-byte AES-256-GCM decryption match between `data/core.enc.json` and `data/core.json`, and enforced American English spelling and citation hygiene across `data/core.json`, `index.html`, and `README.md`.

### Historical Snapshots (2026-12-15 & 2026-12-17)

Earlier 55-protein and 97-protein snapshots are archived in `data/core.json` under `verification` (including the 188-note full-text numeric verification, Europe PMC label reconciliation, two placeholder citation label corrections to Millat et al. 2026 and Burnier et al. 2026, and the Fenton 2016 erratum notice `10.1038/nmicrobiol.2017.11`).

## Caveats

- Per-protein interaction tables show the 40 highest-scoring rows per source (*dltB* has 390 edges in total).
- Eighteen duplicate edge rows exist in the original high-throughput source files and are preserved verbatim.
- Eleven of the 18 septal-localization claims carry no UniProt-linked citation and are marked *uncited*.
- Crossref lists an erratum to Fenton 2016 (`10.1038/nmicrobiol.2017.11`) whose correction text could not be retrieved.
- Septal localization is flagged only where UniProt records it. Absence is not evidence.
