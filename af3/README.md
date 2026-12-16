# AlphaFold Server inputs

`af3_jobs.json` holds all 11 complexes as one upload: open alphafoldserver.com,
press **Upload JSON**, and they arrive as saved drafts to run. Each complex is also
here as a FASTA, which the Server's text box accepts directly.

Chain counts come from the wiki's stoichiometry field. Where stoichiometry is not
established the count is 1, which is an assumption and not evidence. The two
exceptions are FtsX (dimeric) and GpsB (hexameric, six SRxxR sites).

Total residues per job are listed below; the larger ones may exceed the Server's
per-job limit and can be split or trimmed to the interacting domains.

When results come back, drop the `.cif` files into `structures/` as
`complex-<id>.cif` and the wiki will use the docked model in place of the
side-by-side monomer layout.
