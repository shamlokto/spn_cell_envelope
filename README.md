# Pneumococcal cell wall wiki

An internal reference for the players in cell division, cell elongation and peptidoglycan
synthesis in *Streptococcus pneumoniae* D39. One page per protein: AlphaFold structure you can
rotate, subcellular localization, and every recorded protein-protein and genetic interaction
with the source it came from.

Static site, no build step. Open `index.html` over HTTP (`python3 serve.py`, then
<http://localhost:8000>) or publish the folder with GitHub Pages.

## What is in it

61 proteins: 21 divisome, 12 PG synthesis, 8 PG modification, 7 elongasome, 7 PBP and 6
hydrolase. The first 55 came from the matching categories of
`pooled-af3-webapp/.../gene_metadata.json`; the rest were added from the primary literature as
it was read. Capsule genes are deliberately out of v1.

| Layer | Where it comes from |
|---|---|
| Gene identity, category, length | `pooled-af3-webapp` gene metadata |
| SPR / SP aliases | `dual-tnseq-explorer` gene annotations |
| UniProt accession | all 61 matched on the SPD ordered-locus name carried in the UniProtKB entry itself (`data/spd_to_uniprot.json` maps all 1,910 D39 loci) |
| Protein name, function, subcellular location, TRANSMEM / SIGNAL features | UniProtKB (CC BY 4.0) |
| Structures | AlphaFold DB, model v6, bundled under `structures/` |
| Interactions | see the table below |

## Interaction sources

Every row in the interaction tables carries its source. Nothing is merged across sources, and
no combined confidence score is computed, because the assays are not commensurable.

| Source | Kind | Origin |
|---|---|---|
| Sup-seq | genetic suppression | Sham lab, Nat Commun 2026, [10.1038/s41467-026-78840-y](https://doi.org/10.1038/s41467-026-78840-y) |
| Dual Tn-seq (strict) | genetic interaction | Sham lab |
| Dual Tn-seq | genetic interaction, medium/strong threshold | Sham lab |
| Dual CRISPRi-seq (Veening) | genetic interaction | external |
| RB-TnSeq | genetic interaction | external |
| STRING | predicted association | computational |

## Localization

Two independent annotations are shown side by side rather than reconciled:

- **UniProtKB** — topology class derived from TRANSMEM and SIGNAL features, with the
  transmembrane helix count.
- **Sham lab annotation** — the 13-value vocabulary from `dual-tnseq-explorer`
  (`Intracellular`, `Multi-transmembrane`, `LPxTG Cell-wall anchored`, and so on), collapsed to
  cytoplasmic / membrane / secreted / lipoprotein / LPXTG, with the original string kept.

Where the two disagree the page shows a **sources disagree** badge. Of the 28 entries
that carry a lab annotation to compare against, seven disagree: *dacB*, *divIB*, *dltA*, *mapZ*,
*mpgA*, *mpgB*, *rodZ*. These are worth a look rather than a
silent pick — UniProt misses the single N-terminal helix on several of them.

**Septal** localization is flagged when UniProt's subcellular-location or function text reports
localization to the septum, midcell or division site, and the PubMed IDs behind that statement
are linked on the badge. 15 of the 61 carry it, 8 of them without a citation. Absence of the badge means nothing was recorded
in UniProt, not that the protein is non-septal.

## Structure viewer

3Dmol.js, loaded from jsDelivr. Default style is a semi-transparent van der Waals surface over a
cartoon backbone, coloured by chain segment:

- blue — cytoplasmic
- amber — transmembrane helix
- green — extracytoplasmic
- violet — signal peptide

Segment boundaries come from UniProt TRANSMEM and SIGNAL features; the sides are assigned by
alternating across successive helices from a cytoplasmic N-terminus. The surface opacity slider,
the backbone toggle and a pLDDT colouring mode are in the controls strip. Structures are
AlphaFold predictions, not experimental models.

## Layout

```
index.html          page shell + password gate
css/style.css       theme
js/gate.js          decrypts the payload
js/wiki.js          all rendering; reads the decrypted data
data/core.enc.json       genes, edges, source registry (encrypted; see below)
structures/         AF-<accession>.pdb, one per protein
tools/crypt.mjs     lock / unlock data/core.json
serve.py            local static server
```

## The password

The wiki asks for a password before it shows anything. This is to keep a working
reference, parts of which are not yet checked against a primary source, from being
found and cited by someone who wandered in. It is not protecting secrets: every
structure is a public AlphaFold model and every interaction call traces to a
published paper or to this lab's published screens.

GitHub Pages has no server to check a password against, so a password compared in
JavaScript would leave the data readable at its own URL and stop nobody. Instead the
payload itself is encrypted — AES-256-GCM under a PBKDF2-SHA256 key, 250,000
iterations — and `data/core.json` is kept out of the repository. Without the password
`data/core.enc.json` is 75 kB of noise. The password is normalized before use (trimmed,
lowercased, spaces removed), so case and spacing do not matter. It is held in
`sessionStorage` for the tab, so a reload does not ask again.

The structure files are **not** encrypted. They are unmodified AlphaFold DB
downloads, public at source, and encrypting 14 MB of them would buy nothing.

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

Append an entry to `genes` in `data/core.json` with at least `locus`, `gene`, `category`, `aa`,
`uniprot`, `segments`, `topology` and `septal`, drop `structures/AF-<accession>.pdb` beside the
others, and set `pdb` to that path. The sidebar, search and interaction tables pick it up with
no other change. New interaction rows go in `edges` with a `source` key that exists in `sources`.

## References

44 references across 47 of the 61 proteins, with a registry under `references` in
`data/core.json`. Each is attached to the proteins it speaks to, with a line on what it
establishes and how far the paper was read. The other 14, mostly the Mur and Dlt enzymes, carry
no curated reference yet and say so on the page rather than borrowing one. A generic pathway
citation would have filled the gap and told the reader nothing, so the gap is left visible.

One label carries one DOI and one DOI carries one label, both enforced by `tools/audit.py`.

## Names across species

The field has a real cross-species naming problem, so every protein page carries
its alternative names and its *E. coli* counterpart, and each mapping says what it
rests on: **published** (the cited paper states it), **shared name** (the same gene
name is used in *E. coli* — a note on nomenclature, not a verified orthology call),
**absent**, or **not established**. Seven carry an explicit warning:

| | |
|---|---|
| DivIB | is **FtsQ**, not FtsB |
| DivIC | is **FtsB** — reading DivIB as FtsB is the common error |
| PBP2x | is **FtsI**, which is **PBP3** in *E. coli* |
| PBP2b | the elongasome bPBP here, but the **septal** bPBP in *B. subtilis* |
| PBP1a, PBP2a, PBP1b | class A PBPs, but not one-to-one with *E. coli* PBP1A/1B/1C |
| PBP2a | not the *S. aureus* methicillin-resistance PBP2a |

## Stoichiometry

Where it is known, each complex page states it with the source. Where it is not —
which is most of them — one copy of each component is assumed so the complex can be
shown, and the figure is marked **(assumed)** in a different color. That assumption
carries no evidence.

Sourced: the two SEDS–bPBP pairs are 1:1; FtsX is dimeric; GpsB is hexameric and
offers six SRxxR binding sites, though how many are occupied is undetermined.

## Homology checks

Every *E. coli* mapping was checked against InterPro: 28 of 31 share a domain family
with the protein they are mapped to, and each page lists the shared family
accessions. Three did not survive:

- **PcsB is not EnvC.** They share no InterPro family. PcsB is a CHAP-domain hydrolase,
  active on its own once its coiled coil is removed; EnvC is a degenerate LytM that
  activates other amidases. The pair occupy the same slot behind FtsEX — a functional
  counterpart, not an ortholog, and the page now says so.
- **Pneumococcal DacB is not *E. coli* DacB.** Same gene name, different families.
- **RodA**: the *E. coli* gene is `mrdB`; `rodA` is a synonym of it, not a primary name.

Two gene-name collisions are worth knowing: in *E. coli*, `ftsB` is both the divisome
gene and a historical synonym of `nrdB` (a ribonucleotide reductase), and `envC` is
also a synonym of `acrE`.

## Complexes

Six complexes are recorded, with membership and function taken largely from Briggs,
Bruce, Naskar, Winkler & Roper 2021, *The Pneumococcal Divisome*
([10.3389/fmicb.2021.737396](https://doi.org/10.3389/fmicb.2021.737396)). Each card
names its source, because this layer is one group's synthesis rather than a
per-protein result. Descriptions are paraphrased, not quoted.

| complex | chains | interface pTM |
|---|---|---|
| FtsW-PBP2x | 2 | 0.86 |
| RodA-PBP2b | 2 | 0.84 |
| DivIB-DivIC-FtsL (the FtsQLB homolog) | 3 | 0.63 |
| FtsEX-PcsB | 4 | 0.58 |
| Rod complex (elongasome) | 6 | 0.52 |
| GarP-PBP1a | 2 | 0.45 |

Thirteen assemblies were folded; these six are the ones whose model reached an
interface pTM above 0.4. The other seven were removed as complexes, because a
low-confidence model is not evidence that an interaction is absent and should not be
shown as a structure. What the literature says about each of them was moved onto the
member proteins first, as **documented interactions**: 22 records across 16 proteins,
each citing its source and each stating that no model of it cleared the threshold.
Nothing was deleted without being rehoused.

Every protein named as a member now has a page of its own, MacP, StkP, CcrZ and CopD
included.

## Subcellular localization

Each call names the source it rests on, and the page shows all three whether or not
they agree:

1. UniProtKB TRANSMEM / SIGNAL features (33 proteins)
2. the UniProtKB subcellular-location comment (21)
3. GO cellular-component terms (3)

Where none of the three says anything, the call is **not annotated** (4 proteins) —
not a default. An earlier build derived topology from TM features alone, so every
membrane protein UniProt has not annotated with a TM segment was silently rendered
as cytoplasmic. MreC is the clearest case: UniProtKB gives it no TM feature and no
location comment at all, but GO assigns GO:0005886, plasma membrane. Nine calls
changed when this was fixed, MreC, MurG, FtsE and FtsA among them.

## Complex pages

Each complex has its own page at `#complex/<id>`, showing every component in one
viewer. Pointing at a component fills in its surface and greys the rest; clicking
opens that protein's page. The page also lists any interaction between the
components that the screens in this wiki report.

The structures in `structures/complex-*.pdb` are AlphaFold 3 predictions of the
assembly: for each complex, the best-ranked of the five models the AlphaFold Server
returns for a job, converted from the ranked CIF, with per-atom pLDDT in the B-factor
column. The server takes one seed per job and samples five models from it, so the
spread between those five is sampling within one seed and not across seeds. Each chain was matched to its
component by exact sequence identity rather than by position. Under the viewer the
page lists where the chains touch, as residue pairs within 5 A over heavy atoms.

That contact list is a property of the prediction and not a measurement: it says
where AlphaFold put the interface, and a large contact area is not by itself evidence
that the contact is real.

An earlier build of these files laid the individual monomers side by side on a common
membrane plane. Those carried no interface at all, and their own note said so.

## Gene names

Each source table carries its own vintage of gene naming, and two of them
(RB-TnSeq, dual CRISPRi-seq) carry no gene names at all. Interaction tables
therefore display **this wiki's** name for any partner it has a record for, so one
protein reads the same on every page; where the source table called it something
else, that label is shown beside it in italics. The underlying `ga`/`gb` fields in
`data/core.json` keep each source's own wording untouched.

The 55 names present on 2026-12-15 were compared with the UniProtKB entry for their
accession. 35 agree outright. 18 are literature names where UniProtKB carries
only a bare locus tag or a legacy name, and are kept deliberately — `pbp2x` over
`pbpX`, `pbp2b` over `penA`, `murZ` over `murA-2`, `khpB` over UniProt's
misspelled `kphB`, and `mpgA` over `mltG`. Two were wrong and are corrected:

- **SPD_0767 `dacA` → `dacC`.** The accession and protein name were right; the
  label was not. In D39 `dacA` names the diadenylate cyclase A0A0H2ZPG9 at SPD_1392.
- **SPD_0912 `pmp23` → `mpgB`,** renamed in Taguchi et al. 2021
  ([10.1073/pnas.2103740118](https://doi.org/10.1073/pnas.2103740118)), the same
  paper that named MpgA. UniProtKB still lists `pvaA`. Both old names are kept as aliases.

One is unresolved and flagged on its own page: **SPD_0549 `dacB`** — UniProtKB leaves
A0A0H2ZP28 unnamed and gives its length as 238, against the 271 aa recorded here.

## Verification

`tools/audit.py` is the standing check: run `python3 tools/audit.py`, which exits
non-zero on any failure. **31/31 checks pass over 61 proteins, 6 complexes and 44
references.** Every check is written so that missing evidence fails — a check that
cannot be performed reports UNCHECKED and counts as a failure, never as a pass. That
rule exists because an earlier ad-hoc version of this audit reported "0 mismatches"
while silently skipping 26 citations whose metadata had never been fetched.

### 2026-12-17

| check | result |
|---|---|
| SPD locus, organism, length and protein name vs UniProtKB | 61/61, no discrepancy |
| D39 RefSeq CDS length vs the recorded length | 54 agree; 7 differ, all N-terminal start-codon calls, each documented on its page |
| each complex file's chains vs its record, in order | 6/6 match by exact sequence identity |
| structure files referenced but missing, or present but unreferenced | 0 and 0 |
| reference DOIs, resolved in Europe PMC | 44/44 found; 43/44 labels agree with the record, 1 accent corrected |
| retraction status | none of the 44 is typed as retracted or under an expression of concern |
| quoted numbers vs the cited paper's full text | 188 review notes, 0 numbers not found |

Crossref could not be reached for the DOI pass: it rate-limited this environment and
doi.org refused the connection, so 42 of 44 came back unverified there. Europe PMC
was used instead, and the result above is what it returned.

Two limits on that pass, both stated rather than smoothed over. Europe PMC confirms
that a DOI resolves to a paper with that author and year; it does not confirm that
the paper supports the claim the citation is attached to. And Europe PMC returned an
empty correction list for all 44, including the erratum to Fenton 2016
(10.1038/nmicrobiol.2017.11) that Crossref lists — so that field is not working here,
and its emptiness is not evidence that no corrections exist. That erratum is still
unretrieved and what it corrects is still unconfirmed.

### 2026-12-15 (the 55-protein build)

A snapshot, kept for the record. Its numbers describe that build, not this one.

| check | result |
|---|---|
| SPD locus vs UniProtKB ordered-locus name | 55/55 match |
| organism | 55/55 *S. pneumoniae* D39 |
| residue count vs UniProt length | 55/55 after 4 corrections |
| protein name vs UniProt | 55/55 match |
| bundled structure's sequence vs its UniProt entry | 55/55 identical |
| TM and signal ranges vs UniProt features | identical |
| reference DOIs via Crossref | reported 32/32 — **this result was wrong**, see below |

The DOI line in that table was produced by a verifier that counted "no metadata
fetched" as "match". Crossref had rate-limited partway through and 26 of the DOIs
were never checked. Redoing it found three real citation errors: a paper cited as
"Mercy 2025" that is Millat et al. 2026, a placeholder label "S protein 2025" on
Burnier et al. 2026, and "Fleurie 2014" used for two different papers, now 2014a and
2014b.

**Lengths corrected.** `aa` had been left at the length of the protein each entry
*used to* point at, from before the accessions were fixed: divIC 38 to 122, ftsK 283
to 767, ftsW 317 to 409, dacB 271 to 238. The structures and segment ranges were
always correct; only the displayed count was stale.

**Known caveats.**

- 18 duplicate edge rows, present in the source files themselves and left as they
  are. Four carry conflicting signs for the same pair from one source.
- 8 of the 15 septal-localization claims carry no citation and are marked *uncited*.
- SPD_0549 `dacB` keeps a literature name UniProtKB does not support.
- Crossref lists an erratum to Fenton 2016 (10.1038/nmicrobiol.2017.11) that could
  not be retrieved; what it corrects is unconfirmed.


## Caveats

- Interaction tables show the 40 highest-scoring rows per source; *dltB* has 390 edges in total.
- The AlphaFold models were fetched once and are pinned. Re-run the fetch to refresh them.
- Septal localization is flagged only where UniProt records it. Absence is not evidence.
