# CopD docking jobs

Two jobs, CopD-PBP1a and CopD-PBP2b.

The CopD chain is the **full-length 162-residue sequence** taken from the R6 start
(UniProt Q8DP25), not the 143-residue D39 annotation (A0A0H2ZN09, SPD_1374).
The two are identical over their shared length; the D39 annotation simply begins at
an internal methionine 19 residues downstream.

That choice is deliberate. Lenoir et al. 2023 (10.1128/mbio.01411-23) show that CopD
binds PBP1a and PBP2b through the transmembrane helices and the short cytoplasmic
domains, and that the extracellular PEPSY region does not bind the transpeptidase
domains at all (KD above 10 micromolar by thermophoresis). The 19 residues the D39
annotation drops carry the 16-residue cytoplasmic domain and the first 8 residues of
the transmembrane helix, so folding the D39 sequence would remove the interface
under test.

What to look for: contact between the CopD transmembrane helix and that of the PBP,
and between the two short cytoplasmic domains. A predicted interface sitting on the
PEPSY domains and the transpeptidase domain instead would disagree with the
thermophoresis result.
