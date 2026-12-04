// TD PLAN v1.1 — assignments by person and production-record dashboard section
const splitPeople = (s: string) => String(s || '').split(/\s*(?:\/|,|&|\band\b)\s*/i).map(x => x.trim()).filter(Boolean);
function assignmentRows(p: any) { return p.tasks.filter((t: any) => !t.mirror && (t.assignee || t.section === 'Production Assignments')); }
function peopleStats(p: any, rows: any[]) {
  const m = new Map<string, { open: number; done: number; blocked: number; over: number }>(); const today = todayIn(p.timeZone);
  rows.forEach(t => { const s = taskStatus(p, t); if (isNA(s)) return; const ppl = splitPeople(t.assignee); (ppl.length ? ppl : ['Unassigned']).forEach(n => { const k = m.get(n) || { open: 0, done: 0, blocked: 0, over: 0 }; isDone(s) ? k.done++ : k.open++; if (s === 'Blocked') k.blocked++; if (overdue(t.due, s, today)) k.over++; m.set(n, k); }); });
  return Array.from(m.entries()).sort((a, b) => b[1].open - a[1].open || a[0].localeCompare(b[0]));
}
function viewAssignments() {
  const p = P(); const F = UI.af ||= {}; const today = todayIn(p.timeZone);
  const rows = assignmentRows(p).filter((t: any) => { const s = taskStatus(p, t); return (!F.person || splitPeople(t.assignee).includes(F.person) || (F.person === 'Unassigned' && !t.assignee)) && (!F.dept || t.dept === F.dept) && (!F.st || s === F.st) && (!F.open || (!isDone(s) && !isNA(s))); });
  const stats = peopleStats(p, assignmentRows(p));
  return pageHead('Assignments', 'Production assignments and every checklist task with an owner. A person appears once per task they share.', '<button class="btn gold" data-act="addTask">Add assignment</button>') +
    `<div class="panel"><h3>By person</h3><div class="people">${stats.map(([n, k]) => `<button class="pp${F.person === n ? ' on' : ''}" data-act="aPerson" data-k="${esc(n)}"><b>${esc(n)}</b><span>${k.open} open · ${k.done} done${k.blocked ? ` · <i class="warnTxt">${k.blocked} blocked</i>` : ''}${k.over ? ` · <i class="warnTxt">${k.over} overdue</i>` : ''}</span></button>`).join('') || '<p class="muted">No assignments yet.</p>'}</div></div>
    <div class="panel"><div class="tools wrap"><select id="aPersonSel" aria-label="Person">${opts(stats.map(s => s[0]), F.person || '', 'Everyone')}</select><select id="aDept" aria-label="Department">${opts(DEPARTMENTS, F.dept || '', 'All departments')}</select><select id="aSt" aria-label="Status">${opts(STATUSES, F.st || '', 'All statuses')}</select><label class="ck"><input type="checkbox" id="aOpen"${F.open ? ' checked' : ''}>Open only</label><span class="muted">${rows.length} shown</span></div>
    <table class="stack"><thead><tr><th>Assignment</th><th>Owner</th><th>Department</th><th>Status</th><th>Due</th><th></th></tr></thead><tbody>${rows.map((t: any) => { const s = taskStatus(p, t); return `<tr><td><button class="lnk" data-act="editTask" data-id="${t.id}">${esc(t.name)}</button><div class="small muted">${esc(t.section)}${t.deliverableId ? ' · ' + esc(t.deliverableId) : ''}</div>${t.notes ? `<div class="small muted">${esc(t.notes)}</div>` : ''}</td><td>${esc(t.assignee || 'Unassigned')}${t.ownerProposed ? ' <span class="chip warn">proposed</span>' : ''}</td><td>${esc(t.dept)}</td><td><select class="st ${stCls(s)}" data-b="t:${t.id}:status" aria-label="Status">${opts(STATUSES, s)}</select></td><td class="nw">${t.due ? fmtDate(t.due) : '<span class="muted">No date</span>'}${overdue(t.due, s, today) ? ' <span class="chip bad">Overdue</span>' : ''}</td><td><button class="btn sm ghost" data-act="editTask" data-id="${t.id}">Edit</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">No assignments match.</td></tr>'}</tbody></table></div>`;
}
function prodMetrics(p: any) {
  ensureRegs(p); const F = UI.df || {};
  const el = p.elements.filter((e: any) => e.basis !== 'Historical' && (!F.dept || e.dept === F.dept) && (!F.vendor || e.vendorId === F.vendor) && (!F.owner || String(e.owner).toLowerCase().includes(F.owner.toLowerCase())) && (!F.st || e.status === F.st));
  const live = el.filter((e: any) => e.status !== 'Not Applicable');
  const vend = p.vendors.filter((v: any) => (!F.vendor || v.id === F.vendor) && (!F.dept || v.dept === F.dept));
  const rider = p.rider.filter((r: any) => (!F.dept || r.dept === F.dept) && r.compliance !== 'Not Applicable');
  const asg = assignmentRows(p).filter((t: any) => (!F.dept || t.dept === F.dept) && (!F.owner || String(t.assignee).toLowerCase().includes(F.owner.toLowerCase())) && !isNA(taskStatus(p, t)));
  const drawings = p.deliverables.filter((d: any) => d.applicable && (!F.dept || d.dept === F.dept));
  const laborCalls = (p.labor || []).filter((l: any) => l.basis !== 'Historical' && !['Cancelled', 'Not Applicable'].includes(l.status));
  return {
    asgOpen: asg.filter((t: any) => !isDone(taskStatus(p, t))).length, asgDone: asg.filter((t: any) => isDone(taskStatus(p, t))).length,
    quotes: vend.filter((v: any) => v.quoteStatus === 'Requested').length + live.filter((e: any) => e.procurement === 'Quote Requested').length,
    pos: vend.filter((v: any) => v.poStatus === 'Not Submitted' || v.poStatus === 'Submitted').length,
    verify: live.filter((e: any) => ['Preliminary', 'Pending Verification', 'Awaiting Information'].includes(e.status)).length, verifyTotal: live.length,
    labor: laborCalls.length, laborOk: laborCalls.filter((l: any) => l.status === 'Confirmed').length,
    drawOk: drawings.filter((d: any) => d.status === 'Complete').length, drawTotal: drawings.length, drawPending: drawings.filter((d: any) => d.status === 'Awaiting Approval').length,
    riderOk: rider.filter((r: any) => r.compliance === 'Compliant' || r.compliance === 'Accepted Exception').length, riderTotal: rider.length,
    exceptions: rider.filter((r: any) => r.compliance === 'Accepted Exception').length,
    approvalsOpen: rider.filter((r: any) => r.compliance === 'Accepted Exception' && [r.venueApproval, r.safetyApproval, r.engineeringApproval].some((a: string) => a === 'Required' || a === 'Pending')).length,
    roadblocks: live.filter((e: any) => e.status === 'Blocked').length + asg.filter((t: any) => taskStatus(p, t) === 'Blocked').length + p.issues.filter((i: any) => i.severity === 'Critical' && ['Open', 'In Progress'].includes(i.status)).length,
    depts: DEPARTMENTS.map(d => { const l = live.filter((e: any) => e.dept === d); return { d, n: l.length, ok: l.filter((e: any) => ['Approved', 'Ordered', 'Complete'].includes(e.status)).length, blocked: l.filter((e: any) => e.status === 'Blocked').length }; }).filter(x => x.n),
  };
}
function dashboardProduction(p: any) {
  const m = prodMetrics(p); const F = UI.df ||= {};
  const t = (k: string, label: string, val: string, sub = '', cls = '') => `<button class="kpi ${cls}" data-act="${k.includes(':') ? 'goReg' : 'drillP'}" data-k="${k}"><span class="kl">${esc(label)}</span><span class="kv">${esc(val)}</span><span class="ks">${esc(sub)}</span></button>`;
  const stats = peopleStats(p, assignmentRows(p).filter((x: any) => !F.dept || x.dept === F.dept));
  return `<section class="panel"><div class="row sb"><h3>Production records</h3><div class="tools wrap" style="margin:0">
    <select id="dfDept" aria-label="Department">${opts(DEPARTMENTS, F.dept || '', 'All departments')}</select><select id="dfVendor" aria-label="Vendor">${optsKV(p.vendors.map((v: any) => [v.id, v.name]), F.vendor || '', 'All vendors')}</select>
    <select id="dfSt" aria-label="Item status">${opts(ITEM_STATUS, F.st || '', 'All item statuses')}</select><input type="search" id="dfOwner" placeholder="Owner" value="${esc(F.owner || '')}" aria-label="Owner" style="max-width:140px"></div></div>
    <div class="kpis">${t('asg', 'Open assignments', String(m.asgOpen), `${m.asgDone} complete`)}
    ${t('elements:status:Pending Verification', 'Equipment to verify', String(m.verify), `of ${m.verifyTotal} current items`, m.verify ? 'warn' : '')}
    ${t('vendors:quoteStatus:Requested', 'Pending quotations', String(m.quotes))}
    ${t('vendors:poStatus:Not Submitted', 'Outstanding purchase orders', String(m.pos), 'vendors without an issued PO', m.pos ? 'warn' : '')}
    ${t('labor:status:Requested', 'Labor calls confirmed', m.labor ? `${m.laborOk} / ${m.labor}` : 'Not Applicable', m.labor ? 'current labor calls' : 'no current labor calls yet')}
    ${t('draw', 'Drawings complete', m.drawTotal ? `${m.drawOk} / ${m.drawTotal}` : 'Not Applicable', `${m.drawPending} awaiting approval`)}
    ${t('rider:compliance:Accepted Exception', 'Rider compliance', m.riderTotal ? `${m.riderOk} / ${m.riderTotal}` : 'Not Applicable', 'compliant or accepted')}
    ${t('rider:compliance:Accepted Exception', 'Approved exceptions', String(m.exceptions), m.approvalsOpen ? `${m.approvalsOpen} still need venue / safety / engineering` : '', m.approvalsOpen ? 'warn' : '')}
    ${t('road', 'Critical roadblocks', String(m.roadblocks), 'blocked items + critical issues', m.roadblocks ? 'bad' : '')}</div>
    <div class="grid2"><div><h3>Assignments by person</h3>${stats.length ? `<table><tbody>${stats.slice(0, 14).map(([n, k]) => `<tr><td><a href="#assignments" data-act="aPerson" data-k="${esc(n)}">${esc(n)}</a></td><td class="r nw">${k.open} open</td><td class="r nw muted">${k.done} done</td><td class="r nw">${k.blocked ? `<span class="chip bad">${k.blocked} blocked</span>` : ''}${k.over ? ` <span class="chip bad">${k.over} overdue</span>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No assignments yet.</p>'}</div>
    <div><h3>Department readiness (current items)</h3>${m.depts.length ? m.depts.map(d => `<div class="phase"><div class="row sb"><span>${esc(d.d)}</span><span class="muted">${d.ok} / ${d.n} approved or later${d.blocked ? ` · <b class="warnTxt">${d.blocked} blocked</b>` : ''}</span></div>${bar(d.ok, d.n)}</div>`).join('') : '<p class="muted">No scope or equipment items yet.</p>'}</div></div></section>`;
}
