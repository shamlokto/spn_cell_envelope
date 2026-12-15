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
| UniProt accession | 28 from the Sham lab annotation, 27 resolved by exact sequence match against the D39 UniProt proteome in `pooled-af3-webapp` |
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

## Caveats

- `ftsK` (SPD_0774) is annotated in UniProt as a phosphosugar-binding transcriptional regulator,
  which does not match the gene name; and `divIC` (SPD_0008) is a 38-residue entry with no
  transmembrane feature, where the literature describes a single-pass protein. Both are shown as
  UniProt has them, and both need checking against the D39 annotation.
- Interaction tables show the 40 highest-scoring rows per source; *dltB* has 390 edges in total.
- The AlphaFold models were fetched once and are pinned. Re-run the fetch to refresh them.
