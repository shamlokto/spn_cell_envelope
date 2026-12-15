# Pneumococcal cell wall wiki

An internal reference for the players in cell division, cell elongation and peptidoglycan
synthesis in *Streptococcus pneumoniae* D39. One page per protein: AlphaFold structure you can
rotate, subcellular localization, and every recorded protein-protein and genetic interaction
with the source it came from.

Static site, no build step. Open `index.html` over HTTP (`python3 serve.py`, then
<http://localhost:8000>) or publish the folder with GitHub Pages.

## What is in it

55 proteins, taken from the `divisome`, `elongasome`, `PBP`, `PG_synthesis`, `PG_modification`
and `hydrolase` categories of `pooled-af3-webapp/.../gene_metadata.json`. Capsule genes are
deliberately out of v1.

| Layer | Where it comes from |
|---|---|
| Gene identity, category, length | `pooled-af3-webapp` gene metadata |
| SPR / SP aliases | `dual-tnseq-explorer` gene annotations |
| UniProt accession | all 55 matched on the SPD ordered-locus name carried in the UniProtKB entry itself (`data/spd_to_uniprot.json` maps all 1,910 D39 loci) |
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

Where the two disagree the page shows a **sources disagree** badge. There are seven such genes:
*dacB*, *divIB*, *dltA*, *mapZ*, *mpgA*, *pmp23*, *rodZ*. These are worth a look rather than a
silent pick — UniProt misses the single N-terminal helix on several of them.

**Septal** localization is flagged when UniProt's subcellular-location or function text reports
localization to the septum, midcell or division site, and the PubMed IDs behind that statement
are linked on the badge. 13 of the 55 carry it. Absence of the badge means nothing was recorded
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
index.html          page shell
css/style.css       theme
js/wiki.js          all rendering; reads data/core.json
data/core.json      genes, edges, source registry
structures/         AF-<accession>.pdb, one per protein
serve.py            local static server
```

## Adding a protein

Append an entry to `genes` in `data/core.json` with at least `locus`, `gene`, `category`, `aa`,
`uniprot`, `segments`, `topology` and `septal`, drop `structures/AF-<accession>.pdb` beside the
others, and set `pdb` to that path. The sidebar, search and interaction tables pick it up with
no other change. New interaction rows go in `edges` with a `source` key that exists in `sources`.

## References

79 references across 29 of the 55 proteins, with a registry under `references` in
`data/core.json`. Each is attached to the proteins it speaks to, with a line on what it
establishes. All 32 DOIs resolved through Crossref on 2026-12-15 and none is retracted. The
other 26 proteins, mostly the Mur and Dlt enzymes, carry no curated reference yet and say so on
the page rather than borrowing one.

## Verification, 2026-12-15

Accessions were first resolved by exact sequence match against the D39 proteome, then checked
against the ordered-locus name inside each UniProtKB entry. That check caught three that the
sequence match had put on the wrong locus:

| gene | SPD | was | is | why it mattered |
|---|---|---|---|---|
| divIC | SPD_0008 | A0A0H2ZQ84, 38 aa, "Uncharacterized protein" | A0A0H2ZNW1, 122 aa, "Septum formation initiator" | wrong protein and wrong topology |
| ftsK | SPD_0774 | A0A0H2ZPE9, 283 aa, "Phosphosugar-binding transcriptional regulator" | A0A0H2ZQ12, 767 aa, "DNA translocase FtsK" | wrong protein |
| ftsW | SPD_0952 | A0A0H2ZLZ1, 317 aa, "CAAX amino terminal protease family protein" | A0A0H2ZRW0, 409 aa, "Probable peptidoglycan glycosyltransferase FtsW" | wrong protein, and it is membrane rather than cytoplasmic |

The sequences stored for those three genes in `pooled-af3-webapp/.../gene_metadata.json`
therefore belong to other proteins, which is worth fixing at source: anything folded from that
table for *divIC*, *ftsK* or *ftsW* was the wrong chain. `dacB` also differs in length
(271 aa in that table, 238 in UniProt) without changing which protein it is.

## Caveats

- Interaction tables show the 40 highest-scoring rows per source; *dltB* has 390 edges in total.
- The AlphaFold models were fetched once and are pinned. Re-run the fetch to refresh them.
- Septal localization is flagged only where UniProt records it. Absence is not evidence.
