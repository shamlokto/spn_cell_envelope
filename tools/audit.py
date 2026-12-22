#!/usr/bin/env python3
"""Structural audit of data/core.json. Exits non-zero if any check fails.

Every check is written so that MISSING EVIDENCE FAILS. A check that cannot be
performed reports UNCHECKED and counts as a failure; it never reports pass.
That rule exists because an earlier ad-hoc version of this audit reported
"0 mismatches" while silently skipping 26 citations whose metadata had not
been fetched.
"""
import json, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
core = json.load(open(os.path.join(ROOT, 'data', 'core.json')))
genes, cx, refs = core['genes'], core['complexes'], core['references']
byname = {g['gene']: l for l, g in genes.items()}
AA3 = {'ALA':'A','ARG':'R','ASN':'N','ASP':'D','CYS':'C','GLN':'Q','GLU':'E','GLY':'G','HIS':'H','ILE':'I',
       'LEU':'L','LYS':'K','MET':'M','PHE':'F','PRO':'P','SER':'S','THR':'T','TRP':'W','TYR':'Y','VAL':'V'}

def pdb_residues(rel):
    p = os.path.join(ROOT, rel)
    if not os.path.exists(p):
        return None
    s = set()
    for line in open(p, errors='replace'):
        if line.startswith('ATOM') and line[12:16].strip() == 'CA':
            s.add(int(line[22:26]))
    return len(s)

results = []
def check(name, bad, unchecked=0):
    results.append((name, list(bad), unchecked))

THRESHOLD = 0.4

# --- proteins -------------------------------------------------------------
check('locus equals record key', [l for l, g in genes.items() if g['locus'] != l])
check('length matches UniProt, or the mismatch is documented',
      [g['gene'] for g in genes.values()
       if (g['aa'] != g['aa_uniprot'] and not (g.get('aa_mismatch') and (g.get('aa_mismatch_basis') or '').strip()))
       or (g['aa'] == g['aa_uniprot'] and g.get('aa_mismatch'))])
missing_struct = [g['gene'] for g in genes.values() if pdb_residues(g['pdb']) is None]
check('structure file present', missing_struct)
check('structure length equals reference length, or an offset note explains it',
      [g['gene'] for g in genes.values()
       if pdb_residues(g['pdb']) is not None and pdb_residues(g['pdb']) != g['aa']
       and not ((g.get('afdb_note') or '').strip() and pdb_residues(g['pdb']) == g['aa_uniprot'])],
      unchecked=len(missing_struct))
check('segments tile 1..aa without gap or overlap',
      [g['gene'] for g in genes.values()
       if [(s['start'], s['end']) for s in g['segments']] !=
          [(1, g['segments'][0]['end'])] + [(g['segments'][i-1]['end']+1, g['segments'][i]['end'])
                                            for i in range(1, len(g['segments']))]
       or g['segments'][-1]['end'] != g['aa']])
check('every topology call states a basis',
      [g['gene'] for g in genes.values() if not (g['topology'].get('basis') or '').strip()])
check('a transmembrane segment implies a membrane call',
      [g['gene'] for g in genes.values() if g['topology']['n_tm'] > 0 and g['topology']['call'] != 'membrane'])
check('n_tm equals the number of tm segments',
      [g['gene'] for g in genes.values()
       if g['topology']['n_tm'] != sum(1 for s in g['segments'] if s['kind'] == 'tm')])
check('every protein carries an E. coli entry with a basis',
      [g['gene'] for g in genes.values() if not isinstance(g.get('ecoli'), dict) or not g['ecoli'].get('basis')])
check('a d39_annotation block records both lengths',
      [g['gene'] for g in genes.values()
       if g.get('d39_annotation') and not (g['d39_annotation'].get('refseq_aa') and g['d39_annotation'].get('uniprot_aa'))])

# --- citations ------------------------------------------------------------
registry = {r['doi'] for r in refs}
check('every DOI cited on a protein is in the registry',
      [f"{g['gene']}:{r['doi']}" for g in genes.values()
       for r in (g.get('refs') or []) + (g.get('review_notes') or []) if r['doi'] not in registry])
check('every review note states how far the paper was read',
      [g['gene'] for g in genes.values() for r in (g.get('review_notes') or [])
       if r.get('read') not in ('in full', 'abstract only')])
check('no duplicate registry entries',
      [d for d, n in Counter(r['doi'] for r in refs).items() if n > 1])
check('every citation label reads "Author YYYY"',
      [r['label'] for r in refs if not re.match(r"^[A-ZÀ-Ý][A-Za-zÀ-ÿ'\-]+ \d{4}[ab]?$", r['label'])])
labels = defaultdict(set)
for r in refs:
    labels[r['doi']].add(r['label'])
for g in genes.values():
    for r in (g.get('refs') or []): labels[r['doi']].add(r['label'])
    for r in (g.get('review_notes') or []): labels[r['doi']].add(r['source'])
    for x in (g.get('interactions') or []):
        if x.get('doi'): labels[x['doi']].add(x.get('source'))
for c in cx.values():
    if c.get('doi'): labels[c['doi']].add(c.get('source'))
check('one DOI carries one label everywhere',
      [f"{d}: {sorted(v - {None})}" for d, v in labels.items() if len(v - {None}) > 1])
bydoi = defaultdict(set)
for r in refs: bydoi[r['label']].add(r['doi'])
check('one label names one DOI', [f"{l}: {sorted(v)}" for l, v in bydoi.items() if len(v) > 1])

# --- complexes and interactions ------------------------------------------
check('every complex member has a page',
      [f'{k}:{m}' for k, c in cx.items() for m in c['members'] if m not in byname])
check('membership is symmetric',
      [f'{k}:{m}' for k, c in cx.items() for m in c['members']
       if m in byname and k not in (genes[byname[m]].get('complexes') or [])])
check('every gene-to-complex link resolves',
      [f"{g['gene']}->{c}" for g in genes.values() for c in (g.get('complexes') or []) if c not in cx])
check('every complex states a stoichiometry',
      [k for k, c in cx.items() if not (c.get('stoichiometry') or {}).get('value')])
check('member_loci match members',
      [k for k, c in cx.items() if [byname.get(m) for m in c['members']] != list(c.get('member_loci') or [])])
check(f'every retained complex has a model above ipTM {THRESHOLD}',
      [k for k, c in cx.items() if not ((c.get('af3_result') or {}).get('iptm', 0) > THRESHOLD)])
check('a referenced complex structure file exists',
      [k for k, c in cx.items() if c.get('pdb') and not os.path.exists(os.path.join(ROOT, c['pdb']))])
check('every interaction partner resolves to a page',
      [f"{g['gene']}->{m}" for g in genes.values() for x in (g.get('interactions') or [])
       for m in (x.get('with') or []) if m not in byname])
check('every interaction record cites a source',
      [g['gene'] for g in genes.values() for x in (g.get('interactions') or [])
       if not (x.get('source') or x.get('doi'))])

# --- AlphaFold jobs -------------------------------------------------------
jobs_path = os.path.join(ROOT, 'af3', 'af3_jobs.json')
if os.path.exists(jobs_path):
    jobs = json.load(open(jobs_path))
    j2c = {re.sub(r'[^a-z0-9]+', '-', j['name'].lower()).strip('-'): j for j in jobs}
    def match(job):
        want = sorted(len(s['proteinChain']['sequence']) for s in job['sequences'])
        for cid, c in cx.items():
            if sorted(genes[byname[m]]['aa'] for m in c['members']) == want:
                return cid
        return None
    check('every live job matches a retained complex by chain lengths',
          [j['name'] for j in jobs if match(j) is None])
else:
    check('every live job matches a retained complex by chain lengths', [], unchecked=1)

# --- complex structure files ---------------------------------------------
def pdb_chains(rel):
    """Per-chain CA residue counts, in file order. None if the file is absent."""
    import collections
    f = os.path.join(ROOT, rel)
    if not os.path.exists(f):
        return None
    ch = collections.OrderedDict()
    for line in open(f, errors='replace'):
        if line.startswith('ATOM') and line[12:16].strip() == 'CA':
            ch.setdefault(line[21], set()).add(int(line[22:26]))
    return [(k, len(v)) for k, v in ch.items()]

bad, unchecked = [], 0
for cid, c in cx.items():
    rel = c.get('pdb')
    if not rel:
        bad.append(f'{cid}: no pdb'); continue
    got = pdb_chains(rel)
    if got is None:
        unchecked += 1; continue
    want = []
    for x in (c.get('chains') or []):
        g = genes.get(x.get('locus')) or {}
        n = g.get('aa_uniprot') if x.get('sequence_form') == 'uniprot' else g.get('aa')
        want.append((x.get('chain'), n))
    if not want:
        bad.append(f'{cid}: no chains declared')
    elif got != want:
        bad.append(f'{cid}: file has {got}, record declares {want}')
check('each complex file holds the chains its record declares, in order', bad, unchecked)

referenced = {g['pdb'] for g in genes.values() if g.get('pdb')} | {c['pdb'] for c in cx.values() if c.get('pdb')}
import glob as _glob
ondisk = {os.path.relpath(f, ROOT) for f in _glob.glob(os.path.join(ROOT, 'structures', '*.pdb'))}
check('no structure file that nothing references', sorted(ondisk - referenced))
check('no referenced structure file missing', sorted(referenced - ondisk))

# --- the README must not contradict the data ------------------------------
# A shipped document that states counts the payload no longer has is a wrong
# answer to the first question a reader asks, so it is checked here.
readme = os.path.join(ROOT, 'README.md')
if os.path.exists(readme):
    text = open(readme, errors='replace').read()
    want = [f'{len(genes)} proteins', f'{len(cx)} complexes', f'{len(refs)} references']
    check('README states the current protein, complex, and reference counts',
          [w for w in want if w not in text])
else:
    check('README states the current protein, complex, and reference counts', [], unchecked=1)

# --- the note and the record must quote the same score --------------------
# A complex whose assembly note says one ipTM while its af3_result says
# another is two shipped statements disagreeing about the model on screen.
bad, unchecked = [], 0
for cid, c in cx.items():
    m = re.search(r'interface pTM ([0-9]*\.?[0-9]+)', c.get('assembly_note') or '')
    rec = (c.get('af3_result') or {}).get('iptm')
    if m is None or rec is None:
        unchecked += 1; continue
    if abs(float(m.group(1)) - float(rec)) > 1e-9:
        bad.append(f'{cid}: note says {m.group(1)}, af3_result.iptm says {rec}')
check('the assembly note and the record quote the same ipTM', bad, unchecked)

# --- curated genetic interactions & network purity ------------------------
ref_by_doi = {r['doi']: r for r in refs}
cgi = core.get('curated_genetic_interactions')
if isinstance(cgi, list) and cgi:
    bad_cgi = []
    for idx, item in enumerate(cgi):
        a, b = item.get('a'), item.get('b')
        if a not in genes or b not in genes:
            bad_cgi.append(f'#{idx}: unresolved locus {a} / {b}')
        if item.get('polarity') not in ('negative', 'positive'):
            bad_cgi.append(f'#{idx} ({a}-{b}): invalid polarity {item.get("polarity")!r}')
        doi = item.get('doi')
        if not doi or doi not in ref_by_doi:
            bad_cgi.append(f'#{idx} ({a}-{b}): DOI not in registry ({doi!r})')
        elif item.get('source') != ref_by_doi[doi]['label']:
            bad_cgi.append(f'#{idx} ({a}-{b}): source {item.get("source")!r} != {ref_by_doi[doi]["label"]!r}')
    check('curated_genetic_interactions resolve and match references', bad_cgi)
else:
    check('curated_genetic_interactions resolve and match references', [], unchecked=1)

# --- Gram-positive homolog provenance -------------------------------------
homologs = [g for g in genes.values() if g.get('category') == 'gram_pos_homologs']
if homologs:
    bad_hom = []
    for g in homologs:
        hp = g.get('homolog_provenance')
        if not isinstance(hp, dict):
            bad_hom.append(f"{g['gene']}: missing homolog_provenance"); continue
        req_lists = ('source_organisms', 'source_genes')
        req_strs = ('conservation', 'evidence', 'doi')
        for k in req_lists:
            val = hp.get(k)
            if not isinstance(val, list) or not val or not all(isinstance(x, str) and x.strip() for x in val):
                bad_hom.append(f"{g['gene']}: invalid {k}")
        for k in req_strs:
            val = hp.get(k)
            if not isinstance(val, str) or not val.strip():
                bad_hom.append(f"{g['gene']}: missing {k}")
        if hp.get('doi') and hp['doi'] not in registry:
            bad_hom.append(f"{g['gene']}: DOI {hp['doi']} not in registry")
    check('gram_pos_homologs carry verified homolog_provenance', bad_hom)
else:
    check('gram_pos_homologs carry verified homolog_provenance', [], unchecked=1)

# --- genetic interaction sources & purity ---------------------------------
sources_meta = core.get('sources') or {}
if sources_meta:
    check('interaction source DOIs resolve in references',
          [f"{s}:{m.get('doi')}" for s, m in sources_meta.items()
           if m.get('doi') and m['doi'] not in registry])
else:
    check('interaction source DOIs resolve in references', [], unchecked=1)

bad_ppi = []
for idx, e in enumerate(core.get('edges') or []):
    if e.get('source') == 'STRING' or e.get('layer') == 'ppi' or e.get('sign') == 'PPI':
        if (e.get('layer') in ('genetic_interaction', 'suppression')
                or e.get('kind') in ('genetic_interaction', 'suppression')
                or e.get('sign') in ('negative', 'positive', 'suppression')):
            bad_ppi.append(f"edge #{idx} ({e.get('a')}-{e.get('b')}): STRING/ppi tagged as genetic interaction")
check('STRING/PPI edges are never tagged as genetic interactions', bad_ppi)

# --- Pathways, Map, and Assemblies static gene references -----------------
byname_lower = {k.lower(): v for k, v in byname.items()}
bad_ui_refs, unchecked_ui = [], 0

pw_path = os.path.join(ROOT, 'js', 'pathways.js')
if os.path.exists(pw_path):
    pw_txt = open(pw_path, errors='replace').read()
    m = re.search(r'export\s+const\s+PATHWAY_GENES\s*=\s*\[(.*?)\];', pw_txt, re.S)
    if not m:
        unchecked_ui += 1
    else:
        pw_genes = re.findall(r"""['"]([^'"]+)['"]""", m.group(1))
        if not pw_genes:
            unchecked_ui += 1
        for gname in pw_genes:
            if gname.lower() not in byname_lower:
                bad_ui_refs.append(f'pathways.js:{gname}')
else:
    unchecked_ui += 1

map_path = os.path.join(ROOT, 'js', 'map.js')
if os.path.exists(map_path):
    map_txt = open(map_path, errors='replace').read()
    pv_m = re.search(r'const\s+PROCESS_VIEWS\s*=\s*\[(.*?)\n\];', map_txt, re.S)
    if not pv_m:
        unchecked_ui += 1
    else:
        node_blocks = re.findall(r'nodes\s*:\s*\[(.*?)\n\s*\],', pv_m.group(1), re.S)
        map_genes = [gn for blk in node_blocks for gn in re.findall(r"""gene\s*:\s*['"]([^'"]+)['"]""", blk)]
        if not map_genes:
            unchecked_ui += 1
        for gname in map_genes:
            if gname.lower() not in byname_lower:
                bad_ui_refs.append(f'map.js:{gname}')
else:
    unchecked_ui += 1

asm_path = os.path.join(ROOT, 'js', 'assemblies.js')
if os.path.exists(asm_path):
    asm_txt = open(asm_path, errors='replace').read()
    asm_m = re.search(r'export\s+const\s+ASSEMBLIES\s*=\s*\{(.*?)\n\};', asm_txt, re.S)
    if not asm_m:
        unchecked_ui += 1
    else:
        mem_blocks = re.findall(r'members\s*:\s*\[(.*?)\n\s*\],', asm_m.group(1), re.S)
        asm_genes = [gn for blk in mem_blocks for gn in re.findall(r"""gene\s*:\s*['"]([^'"]+)['"]""", blk)]
        if not asm_genes:
            unchecked_ui += 1
        for gname in asm_genes:
            if gname.lower() not in byname_lower:
                bad_ui_refs.append(f'assemblies.js:{gname}')
else:
    unchecked_ui += 1

check('Pathways, Map, and Assemblies gene references resolve in core.json', bad_ui_refs, unchecked_ui)

# --- Prose & spelling hygiene (string values only, never JSON keys) -------
BRIT_WORDS = (
    'colour', 'coloured', 'colouring', 'analyse', 'synthesise', 'centre',
    'optimise', 'characterise', 'organise', 'recognise', 'favour',
    'behaviour', 'neighbour', 'modelled', 'modelling',
)
BRIT_RE = re.compile(r'\b(' + '|'.join(BRIT_WORDS) + r')\b', re.I)
FORBIDDEN_CITE_RE = re.compile(r'\b(Mercy 2025|S protein 2025)\b', re.I)

bad_hygiene, unchecked_hygiene = [], 0
def _scan_prose_strings(obj, path='core'):
    if isinstance(obj, str):
        for m in FORBIDDEN_CITE_RE.finditer(obj):
            bad_hygiene.append(f'{path}: forbidden citation {m.group(0)!r}')
        for m in BRIT_RE.finditer(obj):
            bad_hygiene.append(f'{path}: British spelling {m.group(0)!r}')
    elif isinstance(obj, list):
        for idx, val in enumerate(obj):
            _scan_prose_strings(val, f'{path}[{idx}]')
    elif isinstance(obj, dict):
        for key, val in obj.items():
            # Inspect string values only; never flag JSON schema keys like modelled_aa
            _scan_prose_strings(val, f'{path}.{key}')

_scan_prose_strings(core)
for rel_doc in ('index.html', 'README.md'):
    doc_path = os.path.join(ROOT, rel_doc)
    if not os.path.exists(doc_path):
        unchecked_hygiene += 1
        continue
    doc_txt = open(doc_path, errors='replace').read()
    for m in FORBIDDEN_CITE_RE.finditer(doc_txt):
        bad_hygiene.append(f'{rel_doc}: forbidden citation {m.group(0)!r}')
    for m in BRIT_RE.finditer(doc_txt):
        bad_hygiene.append(f'{rel_doc}: British spelling {m.group(0)!r}')
check('prose uses American spelling and no forbidden citations', bad_hygiene, unchecked_hygiene)

# --- report ---------------------------------------------------------------
width = max(len(n) for n, _, _ in results)
failed = 0
for name, bad, unchecked in results:
    status = 'pass'
    if bad or unchecked:
        status = f'FAIL ({len(bad)})' + (f' +{unchecked} UNCHECKED' if unchecked else '')
        failed += 1
    print(f'{name:{width}}  {status}')
    for b in bad[:8]:
        print(f'{"":{width}}    - {b}')
print(f'\n{len(results) - failed}/{len(results)} checks pass over '
      f'{len(genes)} proteins, {len(cx)} complexes, {len(refs)} references')
sys.exit(1 if failed else 0)
