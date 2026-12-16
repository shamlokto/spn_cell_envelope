# CopD docking jobs

Two jobs, CopD-PBP1a and CopD-PBP2b.

The CopD chain is the full-length **162-residue D39 protein**, RefSeq
WP_000747251.1 at locus SPD_RS07300 (old tag SPD_1374). Its coding sequence runs
1,386,202-1,386,690 on the minus strand of NC_008533.2: 489 nt, 162 codons plus
stop.

Note on the sequence, because two annotations of the same D39 gene circulate.
UniProtKB A0A0H2ZN09 gives 143 residues, beginning at an internal methionine 19
codons downstream; it is exactly the C-terminal 143 of the full-length protein
and derives from the original 2007 annotation. The full-length form is identical
to R6 Q8DP25 over all 162 residues, which is why AlphaFold DB holds a model only
under the R6 accession. The chain used here is the D39 protein.

That choice is not cosmetic. Lenoir et al. 2023 (10.1128/mbio.01411-23) show
CopD binds PBP1a and PBP2b through the transmembrane helices and the short
cytoplasmic domains, and that the extracellular PEPSY region does not bind the
transpeptidase domains at all (KD above 10 micromolar by thermophoresis). The 19
residues the short annotation omits carry the cytoplasmic domain and the first 8
residues of the transmembrane helix, so folding the short form would remove the
interface under test.

What to look for: contact between the CopD transmembrane helix and that of the
PBP, and between the two short cytoplasmic domains (16 residues in CopD, 12 in
each PBP). A predicted interface sitting instead on the PEPSY domains and the
transpeptidase domain would disagree with the thermophoresis result.

PEPSY domains, in this numbering: S47-Q100 and Q109-E160. Transmembrane helix:
12-35.
