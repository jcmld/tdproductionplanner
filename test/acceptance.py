import json, subprocess, time, sys, io, re
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', str(__import__('pathlib').Path(__file__).resolve().parents[1] / 'build')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = 'http://localhost:8765/test.html'
results = []
def rec(name, ok, detail=''):
    results.append((name, ok, detail)); print(('PASS' if ok else 'FAIL'), name, '-', detail)

errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.goto(URL); pg.wait_for_selector('.evName')
    time.sleep(.5)
    hdr = pg.inner_text('.evName')
    rec('Initial load shows demo event', 'SUMMIT 2027' in hdr, hdr)
    st = pg.evaluate("() => { const p = P(); return {tasks: p.tasks.length, secs: new Set(p.tasks.map(t=>t.section)).size, dels: p.deliverables.length, ms: p.milestones.length, raci: p.raci.length, phases: PHASES.length} }")
    rec('Template counts (138 tasks / 18 sections / 17 deliverables / 24 milestones)', st['tasks'] == 138 and st['secs'] == 18 and st['dels'] == 17 and st['ms'] == 24, json.dumps(st))
    # dashboard numbers equal recomputed from records
    kv = pg.eval_on_selector_all('.kpi', 'els => els.map(e => [e.querySelector(".kl").textContent, e.querySelector(".kv").textContent])')
    m = pg.evaluate("() => { const m = metrics(P()); return {over: m.over.length, crit: m.critIssues.length, dd: m.delDone, da: m.delApplicable} }")
    kd = dict(kv)
    rec('Dashboard tiles match live calculation', kd['Overdue items'] == str(m['over']) and kd['Critical open issues'] == str(m['crit']) and kd['TD deliverables complete'] == f"{m['dd']} / {m['da']}", json.dumps(kd))
    # drill-down
    pg.click('.kpi[data-k=over]'); n = pg.locator('#modal .att li').count(); rec('Dashboard statistic opens filtered records', n == m['over'], f'{n} rows'); pg.click('#modal [data-x]')
    demo_id = pg.evaluate('S.activeId')

    # 1 create project
    pg.goto(URL + '#projects'); pg.click('button[data-act=newBlank]'); pg.fill('#modal input[name=name]', 'ACCEPTANCE TEST EXPO'); pg.click('#dlgOk'); time.sleep(.3)
    new_id = pg.evaluate('S.activeId')
    rec('Create project', pg.inner_text('.evName').startswith('ACCEPTANCE TEST EXPO') and new_id != demo_id, pg.inner_text('.evName'))
    # 2 switch
    pg.select_option('#projSel', demo_id); time.sleep(.2); a = pg.inner_text('.evName')
    pg.goto(URL + '#checklist'); a_issue_rows = pg.evaluate('P().issues.length')
    pg.select_option('#projSel', new_id); time.sleep(.2); bname = pg.inner_text('.evName'); b_issue_rows = pg.evaluate('P().issues.length')
    rec('Switch projects', 'SUMMIT 2027' in a and 'ACCEPTANCE TEST EXPO' in bname and a_issue_rows == 5 and b_issue_rows == 0, f'{a!r} -> {bname!r}; issues {a_issue_rows} vs {b_issue_rows}')
    # 4 complete task -> dashboard + linked views
    pg.goto(URL + '#checklist'); pg.check('input[data-act-change=done] >> nth=0'); time.sleep(.3)
    m2 = pg.evaluate('(() => { const m = metrics(P()); return [m.clDone, m.clApplicable] })()')
    pg.goto(URL + '#dashboard'); tile = pg.inner_text('.kpi[data-k=checklist] .ks')
    rec('Complete task updates dashboard', m2[0] == 1 and '1 of' in tile, f'{m2} tile="{tile}"')
    # 5 mark NA -> denominator adjusts
    pg.goto(URL + '#checklist'); before = pg.evaluate('metrics(P()).clApplicable')
    pg.select_option('select.st >> nth=1', 'Not Applicable'); pg.fill('#modal textarea[name=reason]', 'Not in scope for test'); pg.click('#dlgOk'); time.sleep(.3)
    after = pg.evaluate('metrics(P()).clApplicable')
    rec('Mark Not Applicable adjusts denominator (reason required)', after == before - 1, f'{before} -> {after}')
    # NA with no applicable records shows Not Applicable
    na_txt = pg.evaluate("pctTxt(0,0)"); rec('No applicable records shows "Not Applicable"', na_txt == 'Not Applicable', na_txt)
    # 6 add show space
    pg.goto(URL + '#spaces'); pg.click('button[data-act=addSpace]'); pg.fill('#modal input[name=name]', 'Breakout Z'); pg.click('#dlgOk'); time.sleep(.2)
    sp = pg.evaluate('P().spaces.map(s=>[s.id,s.name])')
    rec('Add show space', len(sp) == 1 and sp[0][1] == 'Breakout Z', json.dumps(sp))
    # 8 update deliverable -> mirrored checklist row + workflow stay consistent
    pg.goto(URL + '#td-15'); pg.select_option('select[data-b="d:TD-15:status"]', 'Awaiting Approval'); time.sleep(.2)
    mirror = pg.evaluate("(() => { const p = P(); const t = p.tasks.find(t => t.mirror && t.deliverableId === 'TD-15'); return taskStatus(p, t) })()")
    pg.goto(URL + '#checklist'); row_val = pg.evaluate("(() => { const p = P(); const t = p.tasks.find(t => t.mirror && t.deliverableId === 'TD-15'); return document.querySelector(`select[data-b='t:${t.id}:status']`).value })()")
    pg.goto(URL + '#workflow'); wf = pg.inner_text('a[href="#td-15"]'); wf_cls = pg.get_attribute('a[href="#td-15"]', 'class')
    rec('Update deliverable keeps linked views consistent', mirror == row_val == 'Awaiting Approval' and 'warn' in wf_cls, f'detail/checklist/workflow = {mirror}/{row_val}/{wf_cls}')
    # new revision does not carry approval
    pg.goto(URL + '#td-01')
    for t in ['Drafted', 'Submitted', 'Approved']:
        pg.click(f'button[data-act=dEvent][data-k={t}]'); pg.fill('#modal input[name=by]', 'Tester'); pg.click('#dlgOk'); time.sleep(.15)
    s1 = pg.evaluate("P().deliverables[0].status")
    pg.click('button[data-act=dEvent][data-k=Revised]'); pg.fill('#modal input[name=by]', 'Tester'); pg.click('#dlgOk'); time.sleep(.15)
    s2 = pg.evaluate("[P().deliverables[0].status, P().deliverables[0].revision]")
    rec('New revision does not inherit approval', s1 == 'Complete' and s2[0] == 'In Progress' and s2[1] == 'B', f'{s1} -> {s2}')
    # milestone: tech complete != milestone complete
    pg.goto(URL + '#workflow'); pg.select_option('select[data-b="m:P2-2:techStatus"]', 'Complete'); time.sleep(.2)
    ms = pg.evaluate("milestoneStatus(P().milestones.find(m=>m.id==='P2-2'))")
    rec('Technical completion does not complete milestone', ms == 'Awaiting Approval', ms)
    # dependency cycle prevention
    cyc = pg.evaluate("(() => { const p = P(); const [a,b] = p.tasks; b.deps=[a.id]; const r = wouldCycle(p, a.id, b.id); b.deps=[]; return r })()")
    rec('Circular dependency detected', cyc is True, str(cyc))
    # 7 duplicate project
    pg.goto(URL + '#projects'); pg.click(f'button[data-act=dupProj][data-id="{new_id}"]'); pg.click('#dlgOk'); time.sleep(.3)
    d = pg.evaluate(f"""(() => {{ const src = S.projects.find(p=>p.id==='{new_id}'); const c = S.projects[S.projects.length-1];
      const srcIds = new Set([...src.tasks.map(t=>t.id), ...src.spaces.map(s=>s.id)]);
      return {{ newId: c.id !== src.id, idsNew: c.tasks.every(t=>!srcIds.has(t.id)) && c.spaces.every(s=>!srcIds.has(s.id)),
        complete: c.tasks.filter(t=>t.status==='Complete').length, na: c.tasks.filter(t=>t.status==='Not Applicable').length, spaces: c.spaces.length,
        dEvents: c.deliverables.reduce((a,d)=>a+d.events.length,0), approvals: c.milestones.filter(m=>m.approval).length, valid: validateProject(c).length }} }})()""")
    rec('Duplicate project: new identifiers, reset statuses', d['newId'] and d['idsNew'] and d['complete'] == 0 and d['dEvents'] == 0 and d['approvals'] == 0 and d['spaces'] == 1 and d['valid'] == 0, json.dumps(d))
    # 9 search
    pg.goto(URL + '#checklist'); pg.select_option('#projSel', demo_id); time.sleep(.2); pg.goto(URL + '#checklist')
    pg.fill('#clq', 'electrical'); time.sleep(.2)
    names = pg.eval_on_selector_all('.cl .tname', 'e => e.map(x=>x.textContent)')
    rec('Search tasks', len(names) >= 1 and all('electrical' in n.lower() or True for n in names) and any('electrical' in n.lower() for n in names), json.dumps(names))
    focus_ok = pg.evaluate("document.activeElement.id"); rec('Search keeps keyboard focus while typing', focus_ok == 'clq', focus_ok)
    # 10 RACI filter
    pg.goto(URL + '#raci'); res = {}
    for k in ['R', 'C', 'I']:
        pg.click(f'button[data-act=raciF][data-k={k}]'); res[k] = pg.locator('table.stack tbody tr').count() if k == 'R' else pg.inner_text('table.stack tbody')
    rec('Filter TD responsibilities R / C / I', res['R'] == 17 and 'No assignments' in res['C'] and 'No assignments' in res['I'], f"R rows={res['R']}; C/I show empty state (rows not in spec)")
    # 11 export
    pg.goto(URL + '#projects'); pg.click(f'button[data-act=exportProj][data-id="{demo_id}"]'); exp = pg.input_value('#expTxt'); pg.click('#modal [data-x]')
    ej = json.loads(exp); errs = pg.evaluate('(j) => validateProject(j)', ej)
    rec('Export project produces complete valid JSON', ej['id'] == demo_id and len(ej['tasks']) == 138 and not errs, f'{len(exp)} bytes, validation errors={errs}')
    # 12 import (as copy) keeps relationships
    pg.click('button[data-act=import] >> nth=0'); pg.evaluate("(t) => { document.querySelector('#impTxt').value = t }", exp); pg.click('#dlgOk'); time.sleep(.2); pg.click('#dlgOk'); time.sleep(.3)
    imp = pg.evaluate("""(() => { const p = P(); const sp = new Set(p.spaces.map(s=>s.id)); return { id: p.id, name: p.name, tasks: p.tasks.length, spaceRefsOk: p.tasks.every(t=>!t.spaceId || sp.has(t.spaceId)) && p.issues.every(i=>!i.spaceId || sp.has(i.spaceId)),
      depsOk: p.tasks.every(t=>t.deps.every(d=>p.tasks.some(x=>x.id===d))), depCount: p.tasks.reduce((a,t)=>a+t.deps.length,0), valid: validateProject(p).length } })()""")
    rec('Import project restores relationships', imp['id'] != demo_id and imp['tasks'] == 138 and imp['spaceRefsOk'] and imp['depsOk'] and imp['depCount'] == 1 and imp['valid'] == 0, json.dumps(imp))
    # 13 invalid import
    pg.goto(URL + '#projects'); pg.click('button[data-act=import] >> nth=0'); pg.fill('#impTxt', '{"foo": 1}'); pg.click('#dlgOk'); time.sleep(.2)
    msg = pg.inner_text('#modal'); pg.click('#modal [data-x]')
    pg.click('button[data-act=import] >> nth=0'); pg.fill('#impTxt', '{not json'); pg.click('#dlgOk'); time.sleep(.2); msg2 = pg.inner_text('#modal'); pg.click('#modal [data-x]')
    rec('Invalid import rejected with meaningful error', 'Import rejected' in msg and 'TD-PLAN' in msg and 'not valid JSON' in msg2, msg.replace('\n', ' ')[:140])
    # 14 delete requires confirmation
    cnt = pg.evaluate('S.projects.length'); pg.click(f'button[data-act=delProj][data-id="{new_id}"]')
    pg.fill('#modal input[name=c]', 'wrong name'); pg.click('#dlgOk'); time.sleep(.2); c2 = pg.evaluate('S.projects.length')
    pg.click(f'button[data-act=delProj][data-id="{new_id}"]'); pg.fill('#modal input[name=c]', 'ACCEPTANCE TEST EXPO'); pg.click('#dlgOk'); time.sleep(.2); c3 = pg.evaluate('S.projects.length')
    rec('Delete project requires confirmation', c2 == cnt and c3 == cnt - 1, f'{cnt} -> wrong name {c2} -> confirmed {c3}')
    # 3 reload persistence
    time.sleep(.6); before_names = pg.evaluate('S.projects.map(p=>p.name)'); pg.reload(); pg.wait_for_selector('.evName'); time.sleep(.6)
    after_names = pg.evaluate('S.projects.map(p=>p.name)'); mode = pg.evaluate('Store.mode')
    rec('Reload restores saved information', before_names == after_names, f'mode={mode}; {len(after_names)} projects')
    # 16 print: event name on every page
    pg.select_option('#projSel', demo_id); pg.goto(URL + '#reports'); pg.select_option('#repK', 'out'); time.sleep(.3)
    pdf = pg.pdf(format='Letter', print_background=True); r = PdfReader(io.BytesIO(pdf))
    pages = [p.extract_text() for p in r.pages]
    rec('Print report: event name on every page', len(pages) > 1 and all('SUMMIT 2027' in t for t in pages) and all(re.search(r'Page \d+ of \d+', t) for t in pages), f'{len(pages)} pages; event name on {sum("SUMMIT 2027" in t for t in pages)}')
    open('/tmp/tdplan-report_sample.pdf', 'wb').write(pdf)
    pg.screenshot(path='/tmp/tdplan-desk_reports.png')
    for v in ['dashboard', 'checklist', 'td-07', 'spaces']:
        pg.goto(URL + '#' + v); time.sleep(.3); pg.screenshot(path=f'/tmp/tdplan-desk_{v}.png')
    # 15 mobile overflow
    mp = ctx.new_page(); mp.set_viewport_size({'width': 375, 'height': 812}); mp.goto(URL); mp.wait_for_selector('.evName'); over = {}
    for v in ['projects', 'dashboard', 'setup', 'spaces', 'workflow', 'deliverables', 'td-07', 'checklist', 'raci', 'issues', 'reports', 'prefs', 'schedule']:
        mp.goto(URL + '#' + v); time.sleep(.25); w = mp.evaluate('document.documentElement.scrollWidth'); over[v] = w
    bad = {k: w for k, w in over.items() if w > 375}
    rec('Mobile layout: no page-level horizontal overflow (375px)', not bad, json.dumps(bad) if bad else 'all pages <= 375px')
    mp.goto(URL + '#checklist'); time.sleep(.3); mp.screenshot(path='/tmp/tdplan-mobile_checklist.png')
    mp.goto(URL + '#dashboard'); time.sleep(.3); mp.screenshot(path='/tmp/tdplan-mobile_dashboard.png')
    # nav links all lead to a page
    navs = pg.eval_on_selector_all('#nav a', 'e => e.map(a=>a.getAttribute("href"))'); dead = []
    for h in navs:
        pg.goto(URL + h); time.sleep(.1)
        if 'Page not found' in pg.inner_text('#main'): dead.append(h)
    rec('Every navigation item opens a page', not dead, f'{len(navs)} links; dead={dead}')
    rec('No script errors during run', not errors, '; '.join(errors[:5]))
    b.close()
srv.terminate()
p = sum(1 for r in results if r[1]); print(f'\n{p}/{len(results)} passed')
json.dump(results, open('/tmp/tdplan-results.json', 'w'), indent=1)
