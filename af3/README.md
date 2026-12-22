# AlphaFold Server inputs

`af3_jobs.json` holds the 6 validated subcomplexes (`ipTM > 0.4`: `DivIB-DivIC-FtsL`, `FtsW-PBP2x`, `RodA-PBP2b`, `Rod_complex__elongasome_`, `FtsEX-PcsB`, and `GarP-PBP1a`) as one upload: open alphafoldserver.com,
press **Upload JSON**, and they arrive as saved drafts to run. Each complex is also
here as a FASTA, which the Server's text box accepts directly. The 7 archived sub-threshold or unmodeled jobs (`FtsZ_ring`, `CozE-PBP1a`, `MacP-PBP2a`, `GpsB-PBP2a`, `GpsB-coordinated_remodeling_complex`, `CopD-PBP1a`, `CopD-PBP2b`) are stored separately in `archive_jobs_removed_complexes.json`.

Chain counts come from the wiki's stoichiometry field. Where stoichiometry is not
established the count is 1, which is an assumption and not evidence. In the validated set, FtsX is submitted as a dimer (`count: 2` in `FtsEX-PcsB`); archived jobs such as `GpsB-PBP2a` used hexameric GpsB (`count: 6`).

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
