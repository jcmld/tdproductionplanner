"""v1.2 tests: source template pack load/apply, RACI counts, guide reference.
Usage: python3 test/v12.py [pack.json] [changeset.json]  — defaults to a small fictional pack (no company data in the repo)."""
import json, subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8772', '--directory', str(ROOT / 'build')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = 'http://localhost:8772/test.html'
FICT = {'kind': 'TD-PLAN-TEMPLATE-PACK', 'version': 'fictional-1', 'sources': [{'file': 'x.xlsx', 'type': 'Test'}],
  'checklist': [{'section': 'Alpha', 'task': 'First task', 'row': 3, 'dept': 'Audio', 'milestoneId': 'P2-4', 'deliverableId': 'TD-09'}, {'section': 'Beta', 'task': 'Second task', 'row': 7, 'dept': 'Video', 'milestoneId': 'P2-6'}],
  'raci': [{'item': 'Lighting Plot', 'group': 'G', 'producer': 'A', 'td': 'R', 'prodM': 'C', 'pm': 'C', 'definition': 'Def', 'deliverableId': 'TD-13'}, {'item': 'Load-in', 'producer': 'A', 'td': 'C', 'prodM': 'R', 'pm': 'R', 'milestoneId': 'P3-1'}],
  'definitions': {'TD-13': 'Def', 'P3-1': 'Load def'}, 'accountable': {'TD-13': 'Producer'},
  'guide': {'version': 'T', 'businessTypes': [{'term': 'Full Production', 'guideline': 'g'}], 'opportunity': [{'term': 'High', 'definition': 'd'}],
    'routing': {'businessTypes': ['Full Production'], 'rows': {'High': [{'owner': 'Project Management', 'ownership': 'o'}], 'Complex': [{'owner': 'Producer', 'ownership': 'o'}], 'Enhanced': [{'owner': 'Producer', 'ownership': 'o'}], 'Standard': [{'owner': 'Producer', 'ownership': 'o'}]}, 'notes': []},
    'roles': [{'group': 'Production', 'role': 'Technical Director (TD)', 'definition': 'x'}], 'glossary': [{'term': 'Show Ready', 'definition': 'y'}], 'raciLegend': [],
    'milestones': {'P3-1': {'sourceName': 'Load-In', 'definition': 'Guide load def', 'steps': ['Set Up']}}, 'showReady': [{'name': 'GS', 'definition': 'z', 'steps': []}],
    'executionRaci': {'Producer-led': {'P3-1': {'R': ['PM'], 'A': ['Producer'], 'C': [], 'I': []}}}, 'executionGrid': {'Producer-led': {'roles': ['Producer', 'PM'], 'rows': {'P3-1': {'Producer': 'A', 'PM': 'R'}}}},
    'discrepancies': [{'model': 'Producer-led', 'milestone': 'P3-1', 'note': 'test difference'}]}}
pack = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else FICT
cs = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
N = len(pack['checklist']); NR = len(pack.get('raci', []))
res = []; errors = []
def rec(n, ok, d=''): res.append(ok); print('PASS' if ok else 'FAIL', n, '-', d)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_selector('.evName'); time.sleep(.4)
    demo = pg.evaluate('S.activeId')
    # bad pack rejected
    pg.goto(URL + '#prefs'); pg.click('button[data-act=packLoad]'); pg.evaluate("(t) => document.querySelector('#impTxt').value = t", '{"kind":"nope"}'); pg.click('#dlgOk'); time.sleep(.2)
    rec('Invalid pack rejected', 'Pack rejected' in pg.inner_text('#modal')); pg.click('#modal [data-x]')
    pg.click('button[data-act=packLoad]'); pg.evaluate("(t) => document.querySelector('#impTxt').value = t", json.dumps(pack)); pg.click('#dlgOk'); time.sleep(.3)
    rec('Pack loads and stays out of projects', pg.evaluate("!!S.templatePack && S.projects.every(p => !JSON.stringify(p).includes('TD-PLAN-TEMPLATE-PACK'))"), pg.evaluate('S.templatePack.version'))
    # new project uses pack
    pg.goto(URL + '#projects'); pg.click('button[data-act=newBlank]'); pg.fill('#modal input[name=name]', 'PACK TEST'); pg.click('#dlgOk'); time.sleep(.3)
    st = pg.evaluate("(() => { const p = P(); return {t: p.tasks.length, src: p.tasks.every(t => t.origin === 'source'), rows: p.tasks.every(t => t.sourceRow != null), raci: p.raci.length, tv: p.templateVersion, def13: p.deliverables.find(d => d.id === 'TD-13').definition, acc: p.deliverables.find(d => d.id === 'TD-13').accountable} })()")
    rec('New project built from pack (tasks, row refs, RACI, definitions)', st['t'] == N and st['src'] and st['rows'] and st['raci'] == NR and st['def13'] and st['acc'] == 'Producer', json.dumps(st))
    # apply to the demo project: custom tasks kept
    pg.select_option('#projSel', demo); time.sleep(.2)
    pg.evaluate("(() => { const p = P(); p.tasks.push({ id: 'custom1', ref: 'CU-001', origin: 'custom', section: 'Mine', name: 'Keep me', status: 'In Progress', assignee: 'X', due: '', priority: 'Normal', critical: false, dept: 'Audio', spaceId: null, milestoneId: '', deliverableId: null, mirror: false, notes: '', file: '', deps: [], naReason: '', history: [] }); })()")
    pg.goto(URL + '#prefs'); pg.click('button[data-act=packApply]'); time.sleep(.2); warn = pg.inner_text('#modal'); pg.click('#dlgOk'); time.sleep(.3)
    ap = pg.evaluate("(() => { const p = P(); return {t: p.tasks.length, keep: p.tasks.some(t => t.id === 'custom1' && t.status === 'In Progress'), raci: p.raci.length, tv: p.templateVersion} })()")
    rec('Apply pack: replaces template tasks, keeps custom tasks, warns about recorded work', ap['t'] == N + 1 and ap['keep'] and ap['raci'] == NR and 'work recorded' in warn, json.dumps(ap))
    pg.goto(URL + '#raci'); txt = pg.inner_text('#main')
    rec('RACI page reports source counts', (f'{NR} of 34' in txt and 'matches the source counts' in txt) or NR != 34, 'checked' if NR == 34 else 'fictional pack')
    pg.goto(URL + '#workflow'); txt = pg.inner_text('#main')
    rec('Workflow shows guide definitions and differences', 'Process Guide' in txt and 'source difference' in txt, '')
    pg.goto(URL + '#guide')
    for t in ['roles', 'glossary', 'routing', 'raci']:
        pg.click(f'button[data-act=gTab][data-k={t}]'); time.sleep(.1)
    rec('Process Reference tabs render', 'Difference' in pg.inner_text('#main') or 'difference' in pg.inner_text('#main'), '')
    pg.goto(URL + '#setup'); pg.select_option('select[data-b="p::businessType"]', pack['guide']['businessTypes'][-1]['term'] if len(sys.argv) > 1 else 'Full Production'); time.sleep(.1)
    pg.select_option('select[data-b="p::opportunity"]', 'High'); time.sleep(.2); txt = pg.inner_text('#main')
    rec('Event Setup shows guide routing for business type × opportunity', 'typical execution owner' in txt, txt[txt.find('Process Guide routing'):][:160])
    if cs:
        pg.goto(URL + '#import'); pg.click('button[data-act=csImport]'); pg.evaluate("(t) => document.querySelector('#impTxt').value = t", json.dumps(cs)); pg.click('#dlgOk'); time.sleep(.3)
        pg.click('button[data-act=csDo][data-k=accept] >> nth=0'); time.sleep(.3); pg.click('button[data-act=csAcceptAll]'); pg.click('#dlgOk'); time.sleep(.5)
        c = pg.evaluate("(() => { const p = P(); return {name: p.name, t: p.tasks.length, src: p.tasks.filter(t => t.origin === 'source').length, asg: p.tasks.filter(t => t.section === 'Production Assignments').length, raci: p.raci.length, tv: p.templateVersion} })()")
        rec('Change-set project created on the source template', c['src'] == N and c['asg'] == 24 and c['raci'] == NR, json.dumps(c))
        for v in ['workflow', 'raci', 'guide', 'checklist', 'setup']:
            pg.goto(URL + '#' + v); time.sleep(.3); pg.screenshot(path=f'/tmp/v12_{v}.png')
    mp = b.new_page(viewport={'width': 375, 'height': 812}); mp.goto(URL); mp.wait_for_selector('.evName'); bad = {}
    for v in ['guide', 'raci', 'workflow', 'prefs', 'setup']:
        mp.goto(URL + '#' + v); time.sleep(.2); w = mp.evaluate('document.documentElement.scrollWidth')
        if w > 375: bad[v] = w
    rec('Mobile: no overflow on pack pages', not bad, str(bad))
    rec('No script errors', not errors, '; '.join(errors[:3]))
    b.close()
srv.terminate(); print(f'{sum(res)}/{len(res)} passed')
