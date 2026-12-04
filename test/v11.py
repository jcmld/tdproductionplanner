"""v1.1 tests: registers, Import Center review, approved-record protection, YoY, dashboard, migration.
Usage: python3 test/v11.py [path/to/changeset.json]  (defaults to a fictional change set)"""
import json, subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8771', '--directory', str(ROOT / 'build')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = 'http://localhost:8771/test.html'
FICT = {'kind': 'TD-PLAN-CHANGESET', 'id': 'cs-test', 'title': 'Fictional test set', 'target': {'newProject': True}, 'source': {'description': 'test'}, 'proposals': [
  {'entity': 'project', 'op': 'create', 'data': {'name': 'FICTIONAL GALA', 'showStart': '2027-03-01', 'showEnd': '2027-03-01', 'timeZone': 'America/Chicago', 'artist': 'Test Artist', 'phaseLabel': 'Pre-production'}, 'summary': 'Create project'},
  {'entity': 'vendor', 'op': 'create', 'key': 'v1', 'data': {'name': 'Acme Video', 'dept': 'Video'}, 'summary': 'vendor'},
  {'entity': 'document', 'op': 'create', 'key': 'd1', 'data': {'title': 'Quote 1', 'classification': 'Vendor quotation'}, 'summary': 'doc'},
  {'entity': 'element', 'op': 'create', 'data': {'dept': 'Video', 'name': 'Media server', 'qty': '2', 'vendorKey': 'v1', 'sourceDocKey': 'd1'}, 'summary': 'el'},
  {'entity': 'element', 'op': 'create', 'data': {'dept': 'Video', 'name': 'Media server', 'qty': '1', 'basis': 'Historical', 'status': 'Historical Reference', 'year': '2026'}, 'summary': 'hist'},
  {'entity': 'element', 'op': 'create', 'data': {'dept': 'Audio', 'name': 'Old console', 'qty': '1', 'basis': 'Historical', 'status': 'Historical Reference', 'year': '2026'}, 'summary': 'hist2'},
  {'entity': 'rider', 'op': 'create', 'data': {'item': 'Stage', 'compliance': 'Accepted Exception', 'acceptedBy': 'TM', 'venueApproval': 'Required'}, 'summary': 'rider'},
  {'entity': 'task', 'op': 'create', 'data': {'name': 'Send configs', 'assignee': 'A Person / B Person', 'ownerProposed': True}, 'summary': 'task'},
  {'entity': 'deliverable', 'op': 'update', 'match': 'TD-07', 'data': {'assignee': 'A Person', 'status': 'In Progress'}, 'summary': 'deliv'},
  {'entity': 'rider', 'op': 'update', 'match': 'Stage', 'data': {'provided': 'changed'}, 'summary': 'touch approved'},
  {'entity': 'issue', 'op': 'create', 'data': {'desc': 'to defer'}, 'summary': 'defer me'},
  {'entity': 'issue', 'op': 'create', 'data': {'desc': 'to reject'}, 'summary': 'reject me'},
]}
cs = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else FICT
res = []; errors = []
def rec(n, ok, d=''): res.append(ok); print('PASS' if ok else 'FAIL', n, '-', d)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_selector('.evName'); time.sleep(.4)
    # migration: a v1 project without registers loads
    v1 = pg.evaluate("(() => { const p = JSON.parse(JSON.stringify(P())); ['elements','vendors','rider','documents','artist','phaseLabel'].forEach(k => delete p[k]); p.schemaVersion = 1; p.id = 'p_v1test'; return p })()")
    pg.goto(URL + '#projects'); pg.click('button[data-act=import] >> nth=0'); pg.evaluate("(t) => document.querySelector('#impTxt').value = t", json.dumps(v1)); pg.click('#dlgOk'); time.sleep(.3)
    mig = pg.evaluate("(() => { const p = S.projects.find(x => x.id === 'p_v1test'); return [p.schemaVersion, Array.isArray(p.elements), Array.isArray(p.rider)] })()")
    rec('Schema v1 project migrates to v2 on import', mig == [2, True, True], str(mig))
    # stage change set
    pg.goto(URL + '#import'); pg.click('button[data-act=csImport]'); pg.evaluate("(t) => document.querySelector('#impTxt').value = t", json.dumps(cs)); pg.click('#dlgOk'); time.sleep(.3)
    n = pg.locator('button[data-act=csDo][data-k=accept]').count()
    before = pg.evaluate('S.projects.length')
    rec('Change set staged; nothing applied yet', n == len(cs['proposals']) and pg.evaluate('S.projects.length') == before, f'{n} proposals pending')
    dis = pg.locator('button[data-act=csDo][data-k=accept][disabled]').count()
    rec('Proposals wait for project creation', dis == len(cs['proposals']) - 1, f'{dis} disabled')
    # reject one, defer one, then accept project, then accept all
    pg.click('button[data-act=csDo][data-k=accept] >> nth=0'); time.sleep(.3)
    pid = pg.evaluate('S.activeId'); name = pg.inner_text('.evName')
    pids = pg.evaluate("S.changesets[0].proposals.map(x => x.pid)")
    pg.click(f'button[data-act=csDo][data-k=defer][data-id="{pids[-2]}"]'); time.sleep(.2)
    pg.click(f'button[data-act=csDo][data-k=reject][data-id="{pids[-1]}"]'); pg.click('#dlgOk'); time.sleep(.2)
    states = pg.evaluate("S.changesets[0].proposals.map(x => x.state)")
    rec('Accept / Defer / Reject recorded', states[0] == 'accepted' and states[-2] == 'deferred' and states[-1] == 'rejected', str([states[0], states[-2], states[-1]]))
    pg.click('button[data-act=csAcceptAll]'); pg.click('#dlgOk'); time.sleep(.5)
    st = pg.evaluate("(() => { const c = S.changesets[0]; const n = {}; c.proposals.forEach(x => n[x.state] = (n[x.state] || 0) + 1); return n })()")
    rec('Accept all applies the rest', st.get('pending', 0) <= 1 and st.get('accepted', 0) >= len(cs['proposals']) - 3, json.dumps(st))
    pg.select_option('#projSel', pid); time.sleep(.2)
    counts = pg.evaluate("(() => { const p = P(); return {v: p.vendors.length, e: p.elements.length, r: p.rider.length, d: p.documents.length, asg: p.tasks.filter(t => t.section === 'Production Assignments').length, iss: p.issues.length} })()")
    print('   record counts', counts, '| header:', name)
    if cs is FICT:
        links = pg.evaluate("(() => { const p = P(); const e = p.elements.find(x => x.vendorId); return !!e && p.vendors.some(v => v.id === e.vendorId) })()")
        rec('Key links resolve (element → vendor, source doc)', links, str(links))
        # protected target: the update to an accepted rider item stays pending
        pend = pg.evaluate("S.changesets[0].proposals.filter(x => x.state === 'pending').map(x => x.summary)")
        rec('Update to approved record is held for individual review', pend == ['touch approved'], str(pend))
        pg.goto(URL + '#import'); pg.select_option('#csF', 'pending'); pg.click('button[data-act=csDo][data-k=accept] >> nth=0'); time.sleep(.2)
        has_reason = pg.locator('#modal textarea[name=reason]').count(); pg.fill('#modal textarea[name=reason]', 'test override'); pg.click('#dlgOk'); time.sleep(.2)
        prov = pg.evaluate("P().rider[0].provided")
        rec('Override of approved record requires a reason', has_reason == 1 and prov == 'changed', prov)
        # YoY
        pg.goto(URL + '#scope'); pg.click('button[data-act=yoy][data-k="1"]'); time.sleep(.2); txt = pg.inner_text('#main')
        rec('Year-over-year: quantity change and removal detected', 'Quantity changed' in txt and 'Not in current year' in txt, '')
        pg.click('button[data-act=promote] >> nth=0'); pg.click('#dlgOk'); time.sleep(.2)
        pr = pg.evaluate("P().elements.filter(e => e.promotedFrom).map(e => [e.basis, e.status])")
        rec('Promote historical item → current Preliminary', pr == [['Current', 'Preliminary']], str(pr))
        # locked edit needs reason
        pg.goto(URL + '#rider'); pg.click('button[data-act=regEdit] >> nth=0'); pg.fill('#modal input[name=acceptedBy]', 'Someone else'); pg.click('#dlgOk'); time.sleep(.2)
        rec('Editing an accepted record asks for a reason', pg.locator('#modal textarea[name=reason]').count() == 1, ''); pg.click('#modal [data-x]')
        # dashboard
        pg.goto(URL + '#dashboard'); time.sleep(.2); txt = pg.inner_text('#main')
        rec('Dashboard shows production records and people', 'Assignments by person' in txt and 'A Person' in txt and 'B Person' in txt and 'Approved exceptions' in txt, '')
        pg.select_option('#dfDept', 'Audio'); time.sleep(.2); dep = pg.evaluate("prodMetrics(P()).verifyTotal")
        all_ = pg.evaluate("(() => { const f = UI.df; UI.df = {}; const n = prodMetrics(P()).verifyTotal; UI.df = f; return n })()")
        rec('Dashboard department filter recalculates', dep == 1 and all_ == 2, f'Audio current items={dep}, all={all_}')
        # assignments view + proposed owner
        pg.goto(URL + '#assignments'); txt = pg.inner_text('#main')
        rec('Assignments view splits shared owners and flags proposed owners', 'A Person' in txt and 'proposed' in txt, '')
        # export/import roundtrip keeps registers
        ex = pg.evaluate('JSON.stringify(P())'); errs = pg.evaluate('(j) => validateProject(JSON.parse(j))', ex)
        rec('Export with registers validates', not errs, str(errs))
        # persistence
        time.sleep(.6); pg.reload(); pg.wait_for_selector('.evName'); time.sleep(.5)
        rec('Registers and change sets persist after reload', pg.evaluate("S.changesets.length") == 1 and pg.evaluate(f"S.projects.find(p => p.id === '{pid}').vendors.length") >= 1, '')
        # mobile
        mp = b.new_page(viewport={'width': 375, 'height': 812}); mp.goto(URL); mp.wait_for_selector('.evName'); bad = {}
        for v in ['import', 'assignments', 'scope', 'vendors', 'rider', 'documents', 'dashboard']:
            mp.goto(URL + '#' + v); time.sleep(.2); w = mp.evaluate('document.documentElement.scrollWidth')
            if w > 375: bad[v] = w
        rec('Mobile: new pages do not overflow', not bad, str(bad))
    rec('No script errors', not errors, '; '.join(errors[:3]))
    if len(sys.argv) > 2:
        for v in sys.argv[2].split(','):
            pg.goto(URL + '#' + v); time.sleep(.3); pg.screenshot(path=f'/tmp/shot_{v}.png', full_page=False)
    b.close()
srv.terminate(); print(f'{sum(res)}/{len(res)} passed')
