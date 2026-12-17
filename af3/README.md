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

## Job file format

The AlphaFold Server rejects a job that carries more than one seed. The jobs that
ran successfully all look like this:

```json
{"name": "...", "modelSeeds": ["602662973"], "sequences": [...],
 "dialect": "alphafoldserver", "version": 3}
```

- `modelSeeds` takes exactly **one** seed, written as a **string**. Five seeds in a
  list is refused with "max 1 seed allowed per job".
- `version` is **3**.
- The server returns **five models per job**, sampled from that one seed. Those five
  are models, not seeds; the spread between them is sampling within a single seed.
- A chain repeated in the assembly is expressed with `count`, not by repeating the
  sequence: FtsEX-PcsB is submitted with FtsX at `count: 2`.
