// TD PLAN — page views
const fld = (label: string, inner: string, cls = '') => `<label class="f ${cls}"><span>${esc(label)}</span>${inner}</label>`;
const inp = (b: string, v: any, type = 'text', extra = '') => `<input type="${type}" data-b="${b}" value="${esc(v)}" ${extra}>`;
const sel = (b: string, list: string[], v: any, blank = '') => `<select data-b="${b}">${opts(list, v, blank)}</select>`;
const spaceOpts = (p: any, v: any) => optsKV([['', 'Event-wide'], ...p.spaces.map((s: any) => [s.id, s.name] as [string, string])], v || '');
const inSpace = (rec: any) => UI.space === 'all' || (UI.space === 'event' ? !rec.spaceId : rec.spaceId === UI.space);

// ---------- event setup ----------
function viewSetup() {
  const p = P(); const b = (k: string) => `p::${k}`;
  const lst = (l: string[], v: string) => l.length ? l : (v ? [v] : []);
  return pageHead('Event Setup', 'Project information and scope. Entered once; used by every screen and report.') +
    `<div class="panel form"><h3>Event</h3><div class="fg">
    ${fld('Event name (required)', inp(b('name'), p.name, 'text', 'required'))}${fld('Client', inp(b('client'), p.client))}${fld('Show number', inp(b('showNumber'), p.showNumber))}
    ${fld('Venue', inp(b('venue'), p.venue))}${fld('City and state', inp(b('cityState'), p.cityState))}${fld('Event time zone (required)', inp(b('timeZone'), p.timeZone, 'text', 'list="tzs"'))}
    ${fld('Featured artist', inp(b('artist'), p.artist || ''))}${fld('Current phase (as stated)', inp(b('phaseLabel'), p.phaseLabel || '', 'text', 'placeholder="Calculated from milestones if blank"'))}${fld('Project status', sel(b('status'), PROJECT_STATUS, p.status))}${fld('File repository (link)', inp(b('repo'), p.repo, 'url', 'placeholder="https://"'))}
    ${fld('Navigator order (link)', `<div class="row" style="flex-wrap:nowrap">${inp(b('navigatorUrl'), p.navigatorUrl || '', 'url', 'placeholder="https:// — paste the Navigator order link" aria-label="Navigator order link"')}${/^https:\/\//i.test(p.navigatorUrl || '') ? `<a class="btn sm" href="${esc(p.navigatorUrl)}" target="_blank" rel="noopener">Open</a>` : ''}</div>`)}</div>
    <datalist id="tzs">${['America/Los_Angeles','America/Denver','America/Phoenix','America/Chicago','America/New_York','America/Toronto','Pacific/Honolulu','Europe/London','Europe/Paris','Asia/Singapore','Asia/Tokyo','Australia/Sydney'].map(t => `<option value="${t}">`).join('')}</datalist>
    <h3>Production team</h3><div class="fg">${fld('Technical Director', inp(b('td'), p.td))}${fld('Producer', inp(b('producer'), p.producer))}${fld('Production Manager', inp(b('prodManager'), p.prodManager))}${fld('Project Manager', inp(b('projectManager'), p.projectManager))}</div>
    <h3>Engagement</h3><div class="fg">
    ${fld('Business type', `<select data-b="${b('businessType')}">${opts(lst(S.lists.businessTypes, p.businessType), p.businessType, 'Not set')}</select>`)}
    ${fld('Opportunity assessment', `<select data-b="${b('opportunity')}">${opts(lst(S.lists.opportunity, p.opportunity), p.opportunity, 'Not set')}</select>`)}
    ${fld('Execution model', sel(b('executionModel'), EXEC_MODELS, p.executionModel))}</div>
    ${setupGuideNotes(p)}${!S.lists.businessTypes.length ? '<p class="note">Business type and opportunity assessment categories come from the Production Process Guide, which has not been imported yet. Add them under Settings → Selection lists.</p>' : ''}
    <h3>Dates <span class="muted small">(${esc(p.timeZone)})</span></h3><div class="fg">
    ${fld('Site survey start', inp(b('surveyStart'), p.surveyStart, 'date'))}${fld('Site survey end', inp(b('surveyEnd'), p.surveyEnd, 'date'))}${fld('Load-in', inp(b('loadIn'), p.loadIn, 'datetime-local'))}
    ${fld('Rehearsals', inp(b('rehearsal'), p.rehearsal, 'datetime-local'))}${fld('First show date', inp(b('showStart'), p.showStart, 'date'))}${fld('Last show date', inp(b('showEnd'), p.showEnd, 'date'))}${fld('Strike', inp(b('strike'), p.strike, 'datetime-local'))}</div>
    <h3>Notes</h3><textarea data-b="${b('notes')}" rows="4" aria-label="Project notes">${esc(p.notes)}</textarea></div>`;
}

// ---------- show spaces ----------
function readinessMatrix(p: any, edit: boolean) {
  if (!p.spaces.length) return `<p class="muted">No show spaces yet. ${edit ? '' : '<a href="#spaces">Add a show space</a>.'}</p>`;
  const cols = DEPARTMENTS.filter(d => p.spaces.some((s: any) => s.depts[d]));
  return `<div class="scroll"><table class="mx"><thead><tr><th>Space</th>${cols.map(d => `<th>${esc(d)}</th>`).join('')}<th>Ready</th></tr></thead><tbody>${p.spaces.map((s: any) => { const r = spaceReady(s);
    return `<tr><th scope="row">${esc(s.name)}<div class="muted small">${esc(s.type)}</div></th>${cols.map(d => !s.depts[d] ? '<td class="off">—</td>' : edit ? `<td><select class="vr ${stCls(s.readiness[d])}" data-b="s:${s.id}:ready.${d}" aria-label="${esc(s.name)} ${esc(d)}">${opts(VERIFY, s.readiness[d])}</select></td>` : `<td>${chip(s.readiness[d])}</td>`).join('')}<td>${r === null ? chip('Not Applicable') : r ? chip('Complete', '') : chip(DEPARTMENTS.some(d => s.depts[d] && s.readiness[d] === 'Fail') ? 'Blocked' : 'In Progress')}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="muted small">A space is ready only when every enabled department passes or is Not Applicable. Any failure blocks readiness. Detailed Systems Verified checks arrive in Release 1.2.</p>`;
}
function viewSpaces() {
  const p = P();
  return pageHead('Show Spaces', 'General sessions, breakouts and support spaces. Each space has its own departments and readiness.', `<button class="btn gold" data-act="addSpace">Add show space</button>`) +
    `<div class="spaces">${p.spaces.map((s: any) => { const tasks = p.tasks.filter((t: any) => t.spaceId === s.id); return `<section class="panel sp">
      <div class="row sb"><input class="h" data-b="s:${s.id}:name" value="${esc(s.name)}" aria-label="Space name"><div class="row"><button class="btn sm ghost" data-act="dupSpace" data-id="${s.id}">Duplicate</button><button class="btn sm danger ghost" data-act="delSpace" data-id="${s.id}">Delete</button></div></div>
      <div class="fg">${fld('Type', sel(`s:${s.id}:type`, SPACE_TYPES, s.type))}${fld('Space lead', inp(`s:${s.id}:lead`, s.lead))}${fld('Notes', inp(`s:${s.id}:notes`, s.notes))}</div>
      <div class="depts" role="group" aria-label="Departments in ${esc(s.name)}">${DEPARTMENTS.map(d => `<label class="tg${s.depts[d] ? ' on' : ''}"><input type="checkbox" data-b="s:${s.id}:dept.${d}"${s.depts[d] ? ' checked' : ''}>${esc(d)}</label>`).join('')}</div>
      <p class="muted small">${tasks.length} space-specific task${tasks.length === 1 ? '' : 's'} · ${p.deliverables.filter((d: any) => d.spaceId === s.id).length} deliverable(s) assigned</p></section>`; }).join('') || '<section class="panel empty"><p>No show spaces yet.</p></section>'}</div>
    <section class="panel"><h3>Event-wide readiness matrix</h3>${readinessMatrix(p, true)}</section>`;
}

// ---------- production workflow ----------
function viewWorkflow() {
  const p = P();
  return pageHead('Production Workflow', `Four phases, 24 milestones · Execution model: <b>${esc(p.executionModel)}</b>. Technical completion and production approval are tracked separately — a milestone completes only when approval is recorded.`) +
    (guide() ? `<p class="note">Definitions, steps and the project-level RACI for <b>${esc(p.executionModel)}</b> execution come from the Production Process Guide ${esc(guide().version)}. Win the Business milestones have no milestone pages in the guide; their RACI comes from the chart only. Where the guide's chart and milestone pages differ, both are shown.</p>` : `<p class="note">${p.milestones.some((m: any) => m.definition) ? 'Definitions shown come from the TD RACI workbook where it defines the same item. ' : ''}Load the source template pack to add the Production Process Guide definitions, steps and execution RACI.</p>`) +
    PHASES.map(ph => { const ms = p.milestones.filter((m: any) => m.phase === ph.id); const done = ms.filter((m: any) => isDone(milestoneStatus(m))).length;
      return `<section class="panel"><div class="row sb"><h3>${esc(ph.id.replace('P', 'Phase '))}: ${esc(ph.name)}</h3><span class="muted">${done} / ${ms.length}</span></div>${bar(done, ms.length)}
      <table class="stack wf"><thead><tr><th>Milestone</th><th>Technical status</th><th>Production approval</th><th>Status</th><th>Owner</th><th>Due</th><th>Linked work</th></tr></thead><tbody>${ms.map((m: any) => {
        const dls = p.deliverables.filter((d: any) => d.milestoneId === m.id); const ts = p.tasks.filter((t: any) => t.milestoneId === m.id && !t.mirror);
        const tDone = ts.filter((t: any) => isDone(taskStatus(p, t))).length, tApp = ts.filter((t: any) => !isNA(taskStatus(p, t))).length;
        return `<tr id="ms-${m.id}" class="${UI.hlMs === m.id ? 'hl' : ''}"><td><b>${esc(m.id)}</b> ${esc(m.name)}${m.sourceName ? ` <span class="chip neu" title="Name used in the RACI workbook">RACI: ${esc(m.sourceName)}</span>` : ''}${m.definition ? `<div class="small">${esc(m.definition)} <span class="muted">(${esc(m.defOrigin)})</span></div>` : ''}${m.notes ? `<div class="muted small">${esc(m.notes)}</div>` : ''}${workflowGuideCell(p, m)}</td>
          <td><select data-b="m:${m.id}:techStatus" aria-label="Technical status">${opts(STATUSES, m.techStatus)}</select></td>
          <td>${m.approval ? `<span class="small">${esc(m.approval.by)} · ${fmtDate(m.approval.at)}</span> <button class="btn sm ghost" data-act="revokeMs" data-id="${m.id}">Revoke</button>` : `<button class="btn sm" data-act="approveMs" data-id="${m.id}">Record approval</button>`}</td>
          <td>${chip(milestoneStatus(m))}</td><td>${inp(`m:${m.id}:owner`, m.owner, 'text', 'aria-label="Owner" class="sm"')}</td><td>${inp(`m:${m.id}:due`, m.due, 'date', 'aria-label="Due"')}</td>
          <td class="small">${dls.map((d: any) => `<a href="#${d.id.toLowerCase()}" class="chip ${stCls(delivStatus(d))}">${esc(d.id)}</a>`).join(' ')} ${ts.length ? `<a href="#checklist" data-act="msTasks" data-id="${m.id}">${tDone}/${tApp} tasks</a>` : ''}</td></tr>`; }).join('')}</tbody></table></section>`; }).join('');
}

// ---------- TD deliverables ----------
function delivDates(d: any) {
  const cur = d.events.filter((e: any) => e.rev === d.revision);
  const last = (t: string, l = cur) => l.filter((e: any) => e.type === t).slice(-1)[0];
  const appr = last('Approved', d.events);
  return { submitted: last('Submitted')?.at || '', approved: last('Approved')?.at || '', distributed: last('Distributed')?.at || '', approvedRev: appr?.rev || '' };
}
function viewDeliverables() {
  const p = P(); const q = (UI.f.dq || '').toLowerCase();
  const list = p.deliverables.filter((d: any) => inSpace(d) && (!q || (d.id + ' ' + d.name + ' ' + d.dept).toLowerCase().includes(q)) && (!UI.f.dst || delivStatus(d) === UI.f.dst));
  const m = metrics(p);
  return pageHead('TD Deliverables', `The 17 direct Technical Director responsibilities (RACI: Responsible). ${m.delDone} of ${m.delApplicable} applicable complete.`) +
    `<div class="panel"><div class="tools"><input id="dq" type="search" placeholder="Search deliverables" value="${esc(UI.f.dq || '')}" aria-label="Search deliverables"><select id="dst" aria-label="Status filter">${opts(STATUSES, UI.f.dst || '', 'All statuses')}</select>${UI.space !== 'all' ? `<span class="chip neu">Space filter: ${esc(UI.space === 'event' ? 'Event-wide' : spaceName(p, UI.space))}</span>` : ''}</div>
    <table class="stack"><thead><tr><th>ID</th><th>Deliverable</th><th>Department</th><th>Space</th><th>Status</th><th>Rev</th><th>Assigned</th><th>Due</th></tr></thead><tbody>${list.map((d: any) => { const s = delivStatus(d); const dt = delivDates(d);
      return `<tr><td class="nw"><a href="#${d.id.toLowerCase()}" class="strong">${esc(d.id)}</a></td><td><a href="#${d.id.toLowerCase()}">${esc(d.name)}</a>${dt.approvedRev && dt.approvedRev !== d.revision ? `<div class="small warnTxt">Rev ${esc(d.revision)} not yet approved (last approved: ${esc(dt.approvedRev)})</div>` : ''}</td><td>${esc(d.dept)}</td><td class="small">${esc(spaceName(p, d.spaceId))}</td><td>${chip(s)}${overdue(d.due, s, m.today) ? ' <span class="chip bad">Overdue</span>' : ''}</td><td>${esc(d.revision || '—')}</td><td>${esc(d.assignee || '—')}</td><td class="nw">${fmtDate(d.due)}</td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">No deliverables match.</td></tr>'}</tbody></table></div>`;
}
function viewDeliverable(id: string) {
  const p = P(); const d = p.deliverables.find((x: any) => x.id === id); if (!d) return `<section class="panel empty"><p>Deliverable ${esc(id)} not found.</p></section>`;
  const b = (k: string) => `d:${d.id}:${k}`; const dt = delivDates(d); const s = delivStatus(d);
  const tasks = p.tasks.filter((t: any) => t.deliverableId === d.id); const raci = p.raci.filter((r: any) => r.deliverableId === d.id);
  const idx = p.deliverables.indexOf(d); const prev = p.deliverables[idx - 1], next = p.deliverables[idx + 1];
  return `<div class="ph"><div><p class="crumb"><a href="#deliverables">TD Deliverables</a> / ${esc(d.id)}</p><h2>${esc(d.id)} · ${esc(d.name)}</h2><p class="sub">${chip(s)} Current revision <b>${esc(d.revision || '—')}</b> · Last approved revision <b>${esc(dt.approvedRev || 'none')}</b>${dt.approvedRev && dt.approvedRev !== d.revision ? ' <span class="chip warn">Current revision not approved</span>' : ''}</p></div>
    <div class="row">${prev ? `<a class="btn ghost sm" href="#${prev.id.toLowerCase()}">← ${esc(prev.id)}</a>` : ''}${next ? `<a class="btn ghost sm" href="#${next.id.toLowerCase()}">${esc(next.id)} →</a>` : ''}</div></div>
    <div class="grid2"><section class="panel form"><h3>Details</h3>
    <div class="def"><span class="muted small">Source definition (RACI workbook)</span><p>${d.definition ? esc(d.definition) : '<i class="muted">Pending import of the RACI workbook definitions.</i>'}</p></div>
    <div class="fg">${fld('Status', sel(b('status'), STATUSES, s))}${fld('Applicable', `<select data-act-change="applic" data-id="${d.id}"><option value="1"${d.applicable ? ' selected' : ''}>Applicable</option><option value="0"${!d.applicable ? ' selected' : ''}>Not Applicable</option></select>`)}
    ${fld('Department', sel(b('dept'), DEPARTMENTS, d.dept))}${fld('Event or show space', `<select data-b="${b('spaceId')}">${spaceOpts(p, d.spaceId)}</select>`)}
    ${fld('Assigned person', inp(b('assignee'), d.assignee))}${fld('Accountable role', sel(b('accountable'), ROLES, d.accountable, 'Not set'))}
    ${fld('Priority', sel(b('priority'), PRIORITIES, d.priority))}${fld('Due date', inp(b('due'), d.due, 'date'))}
    ${fld('Approver', inp(b('approver'), d.approver))}${fld('Document location', inp(b('docLocation'), d.docLocation))}
    ${fld('Distribution list', inp(b('distribution'), d.distribution), 'w2')}${fld('Related milestone', `<select data-b="${b('milestoneId')}">${optsKV(p.milestones.map((m: any) => [m.id, `${m.id} ${m.name}`]), d.milestoneId)}</select>`, 'w2')}</div>
    ${!d.applicable ? `<p class="note">Not Applicable — ${esc(d.naReason)}</p>` : ''}
    ${fld('Notes', `<textarea data-b="${b('notes')}" rows="3">${esc(d.notes)}</textarea>`, 'w2')}
    <dl class="dates"><dt>Submission date</dt><dd>${fmtDate(dt.submitted)}</dd><dt>Approval date</dt><dd>${fmtDate(dt.approved)}</dd><dt>Distribution date</dt><dd>${fmtDate(dt.distributed)}</dd><dt>Completion date</dt><dd>${s === 'Complete' ? fmtDate(dt.approved || (d.history.slice(-1)[0]?.at || '')) : '—'}</dd></dl></section>
    <section class="panel"><h3>Document workflow</h3><p class="muted small">Drafting, submission, approval and distribution are separate events. A new revision never inherits an earlier approval.</p>
    <div class="row wrap">${['Drafted', 'Submitted', 'Approved', 'Distributed'].map(t => `<button class="btn sm" data-act="dEvent" data-id="${d.id}" data-k="${t}">Record ${t.toLowerCase()}</button>`).join('')}<button class="btn sm gold" data-act="dEvent" data-id="${d.id}" data-k="Revised">New revision</button></div>
    <ol class="tl">${d.events.slice().reverse().map((e: any) => `<li><b>${esc(e.type)}</b> · Rev ${esc(e.rev)} <span class="muted">${fmtDate(e.at)} · ${esc(e.by)}</span>${e.note ? `<div class="small">${esc(e.note)}</div>` : ''}</li>`).join('') || '<li class="muted">No workflow events recorded.</li>'}</ol>
    <h3 class="mt">Linked checklist tasks</h3>${tasks.length ? `<ul class="att">${tasks.map((t: any) => `<li><button class="lnk" data-act="goRec" data-k="task" data-id="${t.id}">${esc(t.ref)} ${esc(t.name)}</button>${t.mirror ? '<span class="muted small">same record</span>' : '<span class="muted small">separate action</span>'}${chip(taskStatus(p, t))}</li>`).join('')}</ul>` : '<p class="muted">None linked.</p>'}
    <h3 class="mt">RACI</h3>${raci.map((r: any) => `<p class="small">Producer <b>${esc(r.producer || '—')}</b> · TD <b>${esc(r.td || '—')}</b> · ProdM <b>${esc(r.prodM || '—')}</b> · PM <b>${esc(r.pm || '—')}</b></p>`).join('') || '<p class="muted">No RACI row.</p>'}
    <h3 class="mt">Status history</h3><ul class="hist">${d.history.slice().reverse().map((h: any) => `<li>${fmtDate(String(h.at).slice(0, 10))} · ${esc(h.from || '')} → ${esc(h.to)}${h.note ? ' — ' + esc(h.note) : ''}</li>`).join('') || '<li class="muted">No changes yet.</li>'}</ul></section></div>`;
}
async function deliverableEvent(id: string, type: string) {
  const p = P(); const d = p.deliverables.find((x: any) => x.id === id);
  const nextRev = (r: string) => !r ? 'A' : /^[A-Y]$/.test(r) ? String.fromCharCode(r.charCodeAt(0) + 1) : /^\d+$/.test(r) ? String(+r + 1) : r + '.1';
  const rev = type === 'Revised' ? nextRev(d.revision) : (d.revision || 'A');
  const r = await dialog(`${type === 'Revised' ? 'New revision' : 'Record ' + type.toLowerCase()} — ${d.id}`, `${fld('Revision', `<input name="rev" value="${esc(rev)}" required data-label="Revision">`)}${fld('Date', `<input type="date" name="at" value="${todayIn(p.timeZone)}" required data-label="Date">`)}${fld(type === 'Approved' ? 'Approved by' : 'By', `<input name="by" value="${esc(type === 'Approved' ? d.approver : d.assignee)}" required data-label="Name">`)}${type === 'Distributed' ? fld('Distributed to', `<input name="dist" value="${esc(d.distribution)}">`) : ''}${fld('Note', '<input name="note">')}`, 'Record');
  if (!r) return;
  const from = delivStatus(d);
  d.events.push({ id: uid('e_'), type, at: r.at, rev: r.rev, by: r.by, note: r.note || '' });
  d.revision = r.rev; d.applicable = true;
  if (type === 'Drafted' && (d.status === 'Not Started' || d.status === 'Not Applicable')) d.status = 'In Progress';
  if (type === 'Submitted') d.status = 'Awaiting Approval';
  if (type === 'Approved') { d.status = 'Complete'; d.approver = r.by; }
  if (type === 'Revised') d.status = 'In Progress';
  if (type === 'Distributed' && r.dist) d.distribution = r.dist;
  if (from !== d.status) d.history.push({ at: nowISO(), from, to: d.status, by: r.by, note: `${type} Rev ${r.rev}` });
  log(`${d.id} ${d.name}: ${type} Rev ${r.rev}`); save(); render();
}

// ---------- master checklist ----------
function checklistRows(p: any) {
  const f = UI.f, q = (f.q || '').toLowerCase(), today = todayIn(p.timeZone);
  return p.tasks.filter((t: any) => { const s = taskStatus(p, t);
    return inSpace(t) && (!q || (t.ref + ' ' + t.name + ' ' + t.notes + ' ' + t.assignee + ' ' + t.section).toLowerCase().includes(q)) && (!f.st || s === f.st) && (!f.dept || t.dept === f.dept) && (!f.sec || t.section === f.sec) && (!f.ms || t.milestoneId === f.ms)
      && (!f.crit || t.critical) && (!f.over || overdue(t.due, s, today)) && (!f.hideNA || !isNA(s)) && (!f.hideDone || !isDone(s)); });
}
function viewChecklist() {
  const p = P(); const f = UI.f; const rows = checklistRows(p); const today = todayIn(p.timeZone); const m = metrics(p);
  const sections = Array.from(new Set(p.tasks.map((t: any) => t.section))) as string[];
  const g = f.group || 'section';
  const key = (t: any) => g === 'section' ? t.section : g === 'dept' ? t.dept : g === 'ms' ? msName(p, t.milestoneId) : spaceName(p, t.spaceId);
  const groups: Record<string, any[]> = {}; rows.forEach((t: any) => (groups[key(t)] ||= []).push(t));
  const nSel = Array.from(UI.sel).filter((id: any) => p.tasks.some((t: any) => t.id === id)).length;
  return pageHead('Master Checklist', `${m.clDone} of ${m.clApplicable} applicable tasks complete (${pctTxt(m.clDone, m.clApplicable)}); rows that are the same record as a TD deliverable (⇄) count once, under TD Deliverables. Template ${esc(p.templateVersion)}${p.tasks.some((t: any) => t.origin === 'proposed') ? ' — task wording is interim until the source template pack is applied (Settings).' : ' — source checklist wording.'}`, `<button class="btn" data-act="addSection">Add category</button><button class="btn gold" data-act="addTask">Add task</button><button class="btn ghost" data-act="csvTasks">Copy CSV</button>`) +
    `<div class="panel"><div class="tools wrap"><input id="clq" type="search" placeholder="Search tasks, notes, people" value="${esc(f.q || '')}" aria-label="Search tasks">
    <select id="clgroup" aria-label="View by">${optsKV([['section', 'Category view'], ['dept', 'Department view'], ['ms', 'Milestone view'], ['space', 'Show space view']], g)}</select>
    <select id="clst" aria-label="Status">${opts(STATUSES, f.st || '', 'All statuses')}</select><select id="cldept" aria-label="Department">${opts(DEPARTMENTS, f.dept || '', 'All departments')}</select>
    <select id="clsec" aria-label="Category">${opts(sections, f.sec || '', 'All categories')}</select>
    <label class="ck"><input type="checkbox" id="clcrit"${f.crit ? ' checked' : ''}>Critical</label><label class="ck"><input type="checkbox" id="clover"${f.over ? ' checked' : ''}>Overdue</label><label class="ck"><input type="checkbox" id="clna"${f.hideNA ? ' checked' : ''}>Hide N/A</label><label class="ck"><input type="checkbox" id="cldone"${f.hideDone ? ' checked' : ''}>Hide complete</label>
    ${f.ms ? `<span class="chip neu">Milestone ${esc(f.ms)} <button class="x" data-act="clearMs" aria-label="Clear milestone filter">×</button></span>` : ''}${UI.space !== 'all' ? `<span class="chip neu">Space: ${esc(UI.space === 'event' ? 'Event-wide' : spaceName(p, UI.space))}</span>` : ''}<span class="muted">${rows.length} shown</span></div>
    ${nSel ? `<div class="bulk"><b>${nSel} selected</b><button class="btn sm" data-act="bulk" data-k="assign">Assign</button><button class="btn sm" data-act="bulk" data-k="due">Set due date</button><button class="btn sm" data-act="bulk" data-k="space">Set space</button><button class="btn sm gold" data-act="bulk" data-k="complete">Mark complete</button><button class="btn sm" data-act="bulk" data-k="na">Mark N/A</button><button class="btn sm ghost" data-act="bulk" data-k="clear">Clear selection</button></div>` : ''}
    <table class="stack cl"><thead><tr><th><input type="checkbox" data-act-change="selAll" aria-label="Select all shown"></th><th>Done</th><th>Task</th><th>Status</th><th>Assigned</th><th>Due</th><th>Priority</th><th></th></tr></thead>` +
    Object.entries(groups).map(([gname, list]) => { const app = list.filter(t => !isNA(taskStatus(p, t))); const dn = app.filter(t => isDone(taskStatus(p, t))).length;
      return `<tbody><tr class="grp"><th colspan="8"><span>${esc(gname)}</span><span class="muted small">${dn} / ${app.length}${g === 'section' && EXPECTED_COUNTS[gname] ? '' : ''}</span></th></tr>` + list.map(t => { const s = taskStatus(p, t); const od = overdue(t.due, s, today); const dl = t.deliverableId ? p.deliverables.find((d: any) => d.id === t.deliverableId) : null;
        return `<tr class="${isDone(s) ? 'done' : ''}${isNA(s) ? ' na' : ''}"><td><input type="checkbox" data-act-change="sel" data-id="${t.id}"${UI.sel.has(t.id) ? ' checked' : ''} aria-label="Select ${esc(t.name)}"></td>
          <td><input type="checkbox" class="big" data-act-change="done" data-id="${t.id}"${isDone(s) ? ' checked' : ''}${isNA(s) ? ' disabled' : ''} aria-label="Complete ${esc(t.name)}"></td>
          <td><button class="lnk tname" data-act="editTask" data-id="${t.id}">${esc(t.name)}</button><div class="small muted">${esc(t.ref)} · ${esc(t.dept)}${t.spaceId ? ' · ' + esc(spaceName(p, t.spaceId)) : ''}${t.origin === 'custom' ? ' · custom' : ''}</div>
            <div class="tags">${t.critical ? '<span class="chip bad">Critical</span>' : ''}${od ? '<span class="chip bad">Overdue</span>' : ''}${dl ? `<a class="chip prog" href="#${dl.id.toLowerCase()}" title="${t.mirror ? 'Same record as the deliverable' : 'Linked deliverable'}">${t.mirror ? '⇄ ' : ''}${esc(dl.id)}</a>` : ''}${t.deps.length ? `<span class="chip ${openPrereqs(p, t).length ? 'warn' : 'neu'}">${t.deps.length} prereq</span>` : ''}${isNA(s) && t.naReason ? `<span class="small muted">N/A: ${esc(t.naReason)}</span>` : ''}</div></td>
          <td><select class="st ${stCls(s)}" data-b="t:${t.id}:status" aria-label="Status">${opts(STATUSES, s)}</select></td><td>${inp(`t:${t.id}:assignee`, t.assignee, 'text', 'aria-label="Assigned person" placeholder="Unassigned"')}</td>
          <td>${inp(`t:${t.id}:due`, t.due, 'date', 'aria-label="Due date"')}</td><td><select data-b="t:${t.id}:priority" aria-label="Priority">${opts(PRIORITIES, t.priority)}</select></td><td><button class="btn sm ghost" data-act="editTask" data-id="${t.id}">Edit</button></td></tr>`; }).join('') + '</tbody>'; }).join('') +
    (rows.length ? '' : '<tbody><tr><td colspan="8" class="muted">No tasks match these filters.</td></tr></tbody>') + `</table></div>`;
}
async function editTask(id: string | null) {
  const p = P(); const isNew = !id; const t = isNew ? { id: uid('t_'), ref: 'CU-' + String(p.tasks.filter((x: any) => x.origin === 'custom').length + 1).padStart(3, '0'), sourceRow: null, origin: 'custom', section: UI.f.sec || p.customSections[0] || 'Event Details', order: 9999, name: '', status: 'Not Started', assignee: '', due: '', priority: 'Normal', critical: false, dept: 'Production', spaceId: UI.space !== 'all' && UI.space !== 'event' ? UI.space : null, milestoneId: '', deliverableId: null, mirror: false, notes: '', file: '', deps: [], naReason: '', history: [] } : p.tasks.find((x: any) => x.id === id);
  if (!t) return;
  const sections = Array.from(new Set([...p.tasks.map((x: any) => x.section), ...p.customSections])) as string[];
  const others = p.tasks.filter((x: any) => x.id !== t.id);
  const s = taskStatus(p, t);
  const body = `<div class="fg">${fld('Task name', `<input name="name" value="${esc(t.name)}" required data-label="Task name">`, 'w2')}
    ${fld('Category', `<select name="section">${opts(sections, t.section)}</select>`)}${fld('Department', `<select name="dept">${opts(DEPARTMENTS, t.dept)}</select>`)}
    ${fld('Show space', `<select name="spaceId">${spaceOpts(p, t.spaceId)}</select>`)}${fld('Related milestone', `<select name="milestoneId">${optsKV(p.milestones.map((m: any) => [m.id, `${m.id} ${m.name}`]), t.milestoneId, 'None')}</select>`)}
    ${fld('Related deliverable', `<select name="deliverableId"${t.mirror ? ' disabled' : ''}>${optsKV(p.deliverables.map((d: any) => [d.id, `${d.id} ${d.name}`]), t.deliverableId || '', 'None')}</select>`)}${fld('Status', `<select name="status">${opts(STATUSES, s)}</select>`)}
    ${fld('Assigned person', `<input name="assignee" value="${esc(t.assignee)}">`)}${fld('Due date', `<input type="date" name="due" value="${esc(t.due)}">`)}
    ${fld('Priority', `<select name="priority">${opts(PRIORITIES, t.priority)}</select>`)}<label class="ck f"><input type="checkbox" name="critical"${t.critical ? ' checked' : ''}>Critical item</label><label class="ck f"><input type="checkbox" name="ownerProposed"${t.ownerProposed ? ' checked' : ''}>Owner is proposed, not confirmed</label>
    ${fld('Supporting file (link)', `<input name="file" value="${esc(t.file)}" placeholder="https://">`, 'w2')}${fld('Notes', `<textarea name="notes" rows="3">${esc(t.notes)}</textarea>`, 'w2')}</div>
    ${t.mirror ? `<p class="note">This row is the same record as ${esc(t.deliverableId)} — its status is the deliverable's status.</p>` : ''}
    <fieldset class="deps"><legend>Prerequisites</legend><input type="search" placeholder="Filter tasks" data-act-input="depFilter" aria-label="Filter prerequisites"><div class="depList">${others.map((o: any) => `<label class="ck" data-n="${esc((o.ref + ' ' + o.name).toLowerCase())}"><input type="checkbox" name="deps" data-multi="1" value="${o.id}"${t.deps.includes(o.id) ? ' checked' : ''}>${esc(o.ref)} ${esc(o.name)}</label>`).join('')}</div></fieldset>
    ${!isNew ? `<details><summary>Completion history (${t.history.length})</summary><ul class="hist">${t.history.slice().reverse().map((h: any) => `<li>${fmtDate(String(h.at).slice(0, 10))} · ${esc(h.from || '')} → ${esc(h.to)} · ${esc(h.by || '')}${h.note ? ' — ' + esc(h.note) : ''}</li>`).join('') || '<li class="muted">None</li>'}</ul></details>
    <p class="muted small">${esc(t.ref)} · origin: ${esc(t.origin)}${t.sourceRow ? ' · source row ' + esc(t.sourceRow) : ''}</p>` : ''}`;
  const r = await dialog(isNew ? 'Add custom task' : `Edit ${t.ref}`, body, isNew ? 'Add task' : 'Save', false, true);
  if (!r) return;
  const deps: string[] = r.deps || [];
  for (const d of deps) if (wouldCycle({ tasks: [...others, { ...t, deps }] }, t.id, d)) { toast('Not saved: that prerequisite would create a circular dependency.'); return editTask(id); }
  Object.assign(t, { name: r.name.trim(), section: r.section, dept: r.dept, spaceId: r.spaceId || null, milestoneId: r.milestoneId, assignee: r.assignee, due: r.due, priority: r.priority, critical: !!r.critical, ownerProposed: !!r.ownerProposed, file: r.file, notes: r.notes, deps });
  if (!t.mirror) t.deliverableId = r.deliverableId || null;
  if (isNew) { p.tasks.push(t); log(`Custom task added: ${t.ref} ${t.name}`); }
  save();
  if (r.status !== s) await changeStatus('t', t, r.status); else render();
}
async function bulk(k: string) {
  const p = P(); const ids = Array.from(UI.sel).filter((id: any) => p.tasks.some((t: any) => t.id === id)) as string[]; const list = ids.map(id => p.tasks.find((t: any) => t.id === id));
  if (k === 'clear') { UI.sel.clear(); return render(); }
  if (k === 'assign') { const r = await dialog(`Assign ${list.length} tasks`, fld('Assigned person', '<input name="v" required data-label="Name">'), 'Assign'); if (!r) return; list.forEach(t => t.assignee = r.v); log(`Bulk assigned ${list.length} tasks to ${r.v}`); }
  if (k === 'due') { const r = await dialog(`Set due date on ${list.length} tasks`, fld('Due date', '<input type="date" name="v" required data-label="Date">'), 'Apply'); if (!r) return; list.forEach(t => t.due = r.v); log(`Bulk due date ${r.v} on ${list.length} tasks`); }
  if (k === 'space') { const r = await dialog(`Set show space on ${list.length} tasks`, fld('Show space', `<select name="v">${spaceOpts(p, '')}</select>`), 'Apply'); if (!r) return; list.forEach(t => t.spaceId = r.v || null); }
  if (k === 'complete') {
    const blocked = list.filter(t => openPrereqs(p, t).length && t.critical);
    if (!(await confirmDlg('Bulk complete', `Mark ${list.length} task(s) complete?${blocked.length ? ` ${blocked.length} critical task(s) with incomplete prerequisites will be skipped.` : ''}`, 'Mark complete'))) return;
    list.filter(t => !blocked.includes(t)).forEach(t => { if (t.mirror) { const d = p.deliverables.find((x: any) => x.id === t.deliverableId); if (d && d.status !== 'Complete') { d.history.push({ at: nowISO(), from: d.status, to: 'Complete', by: 'Local user', note: 'Bulk' }); d.status = 'Complete'; d.applicable = true; } } else if (t.status !== 'Complete') { t.history.push({ at: nowISO(), from: t.status, to: 'Complete', by: 'Local user', note: 'Bulk' }); t.status = 'Complete'; } });
    log(`Bulk completed ${list.length - blocked.length} tasks`);
  }
  if (k === 'na') { const r = await reasonDlg('Bulk Not Applicable', `Mark ${list.length} task(s) Not Applicable.`); if (r === null) return; list.forEach(t => { if (!t.mirror) { t.history.push({ at: nowISO(), from: t.status, to: 'Not Applicable', by: 'Local user', note: r }); t.status = 'Not Applicable'; t.naReason = r; } }); log(`Bulk N/A on ${list.length} tasks: ${r}`); }
  UI.sel.clear(); save(); render();
}

// ---------- RACI ----------
function viewRaci() {
  const p = P(); const f = UI.raci; const cnt = (l: string) => p.raci.filter((r: any) => r.td === l).length;
  const list = p.raci.filter((r: any) => f === 'all' || r.td === f);
  const c = (v: string) => v ? `<span class="rc r${esc(v)}">${esc(v)}</span>` : '<span class="muted">—</span>';
  const noR = p.raci.filter((r: any) => ![r.producer, r.td, r.prodM, r.pm].includes('R'));
  let lastG = '';
  return pageHead('RACI', 'TD-specific responsibility matrix (Technical Director RACI workbook). Kept separate from the project-level execution RACI in the Production Process Guide.') +
    (p.raci.length === RACI_EXPECTED.total && cnt('R') === RACI_EXPECTED.R && cnt('C') === RACI_EXPECTED.C && cnt('I') === RACI_EXPECTED.I
      ? `<p class="note">Source RACI loaded: <b>${p.raci.length} of ${RACI_EXPECTED.total}</b> rows, TD column ${cnt('R')} R · ${cnt('C')} C · ${cnt('I')} I · ${cnt('A')} A — matches the source counts.${noR.length ? ` Rows with no Responsible role in the source: ${noR.map((r: any) => esc(r.item)).join(', ')}.` : ''}</p>`
      : `<p class="note">Loaded <b>${p.raci.length} of ${RACI_EXPECTED.total}</b> source assignments. The full TD RACI workbook can be loaded as a source template pack (Settings → Source template pack).</p>`) +
    `<div class="panel"><div class="tools"><b>My Responsibilities</b>${[['all', 'All'], ['R', 'Responsible'], ['C', 'Consulted'], ['I', 'Informed'], ['A', 'Accountable']].map(([k, l]) => `<button class="btn sm ${f === k ? 'gold' : 'ghost'}" data-act="raciF" data-k="${k}" aria-pressed="${f === k}">${l} ${k === 'all' ? p.raci.length : cnt(k)}</button>`).join('')}</div>
    <table class="stack"><thead><tr><th>Item</th><th>Producer</th><th>TD</th><th>ProdM</th><th>PM</th><th>Definition</th><th>Counts as TD deliverable</th></tr></thead><tbody>${list.map((r: any) => `${r.group && r.group !== lastG ? ((lastG = r.group), `<tr class="grp"><th colspan="7">${esc(r.group)}${r.groupNote ? ` <span class="muted small">— ${esc(r.groupNote)}</span>` : ''}</th></tr>`) : ''}<tr><td>${r.milestoneId ? `<span class="chip neu">${esc(r.milestoneId)}</span> ` : ''}${r.deliverableId ? `<a href="#${r.deliverableId.toLowerCase()}">${esc(r.item)}</a>` : esc(r.item)}</td><td>${c(r.producer)}</td><td>${c(r.td)}</td><td>${c(r.prodM)}</td><td>${c(r.pm)}</td><td class="small">${esc(r.definition) || (r.origin === 'source' ? '<i class="muted">No definition in source</i>' : '<i class="muted">Pending</i>')}</td><td>${r.td === 'R' ? 'Yes' : 'No — visible only'}${![r.producer, r.td, r.prodM, r.pm].includes('R') ? ' <span class="chip warn">no R in source</span>' : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No assignments of this type loaded.</td></tr>'}</tbody></table>
    <p class="muted small">R Responsible · A Accountable · C Consulted · I Informed</p></div>`;
}

// ---------- issues ----------
function viewIssues() {
  const p = P(); const f = UI.f.iss || 'open';
  const list = p.issues.filter((i: any) => inSpace(i) && (f === 'all' || (f === 'open' ? ['Open', 'In Progress'].includes(i.status) : !['Open', 'In Progress'].includes(i.status)))).sort((a: any, b: any) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || a.num - b.num);
  return pageHead('Issues & Decisions', 'Issue register. Separate risk, decision and scope-change registers arrive in Release 1.2.', '<button class="btn gold" data-act="addIssue">Add issue</button>') +
    `<div class="panel"><div class="tools"><select id="issF" aria-label="Show">${optsKV([['open', 'Open and in progress'], ['closed', 'Resolved and closed'], ['all', 'All']], f)}</select><span class="muted">${list.length} shown</span></div>
    <table class="stack"><thead><tr><th>#</th><th>Issue</th><th>Severity</th><th>Department</th><th>Space</th><th>Responsible</th><th>Due</th><th>Status</th></tr></thead><tbody>${list.map((i: any) => `<tr><td>${i.num}</td><td><button class="lnk" data-act="editIssue" data-id="${i.id}">${esc(i.desc)}</button>${i.action ? `<div class="small muted">Action: ${esc(i.action)}</div>` : ''}${i.related ? `<div class="small muted">Related: ${esc(i.related)}</div>` : ''}</td><td>${chip(i.severity)}</td><td>${esc(i.dept)}</td><td class="small">${esc(spaceName(p, i.spaceId))}</td><td>${esc(i.owner)}</td><td class="nw">${fmtDate(i.due)}</td><td>${chip(i.status)}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">No issues.</td></tr>'}</tbody></table></div>`;
}
async function editIssue(id: string | null) {
  const p = P(); const isNew = !id; const i = isNew ? { id: uid('i_'), num: Math.max(0, ...p.issues.map((x: any) => x.num)) + 1, date: todayIn(p.timeZone), dept: 'Production', spaceId: null, desc: '', severity: 'Medium', owner: '', action: '', due: '', related: '', resolution: '', status: 'Open', file: '' } : p.issues.find((x: any) => x.id === id);
  if (!i) return;
  const r = await dialog(isNew ? 'Add issue' : `Issue #${i.num}`, `<div class="fg">${fld('Description', `<textarea name="desc" rows="2" required data-label="Description">${esc(i.desc)}</textarea>`, 'w2')}${fld('Date identified', `<input type="date" name="date" value="${esc(i.date)}">`)}${fld('Severity', `<select name="severity">${opts(SEVERITIES, i.severity)}</select>`)}${fld('Department', `<select name="dept">${opts(DEPARTMENTS, i.dept)}</select>`)}${fld('Show space', `<select name="spaceId">${spaceOpts(p, i.spaceId)}</select>`)}${fld('Responsible person', `<input name="owner" value="${esc(i.owner)}">`)}${fld('Due date', `<input type="date" name="due" value="${esc(i.due)}">`)}${fld('Required action', `<input name="action" value="${esc(i.action)}">`, 'w2')}${fld('Related task or deliverable', `<input name="related" value="${esc(i.related)}" list="relList">`)}${fld('Status', `<select name="status">${opts(ISSUE_STATUS, i.status)}</select>`)}${fld('Resolution', `<input name="resolution" value="${esc(i.resolution)}">`, 'w2')}${fld('Supporting documentation (link)', `<input name="file" value="${esc(i.file || '')}">`, 'w2')}</div><datalist id="relList">${p.deliverables.map((d: any) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</datalist>`, isNew ? 'Add issue' : 'Save', false, true);
  if (!r) return;
  Object.assign(i, r, { spaceId: r.spaceId || null }); if (isNew) p.issues.push(i);
  log(`Issue #${i.num} ${isNew ? 'added' : 'updated'}: ${i.severity} · ${i.status}`); save(); render();
}

// ---------- reports ----------
function reportBody(p: any, k: string): [string, string] {
  const m = metrics(p); const today = m.today;
  const rows = (head: string[], body: string[][]) => `<table class="rt"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${head.length}">None</td></tr>`}</tbody></table>`;
  if (k === 'exec') return ['Executive Production Status Report', `<div class="rk"><div><b>${m.daysToLoadIn ?? '—'}</b>Days to load-in</div><div><b>${pctTxt(m.delDone, m.delApplicable)}</b>TD deliverables</div><div><b>${pctTxt(m.clDone, m.clApplicable)}</b>Checklist</div><div><b>${m.over.length}</b>Overdue</div><div><b>${m.critIssues.length}</b>Critical issues</div><div><b>${m.spacesReady.length}/${p.spaces.length}</b>Spaces ready</div></div>
    <h4>Event</h4>${rows(['Client', 'Venue', 'Load-in', 'Shows', 'Strike', 'Execution model', 'Navigator'], [[esc(p.client), esc(p.venue + (p.cityState ? ', ' + p.cityState : '')), fmtDate(p.loadIn), `${fmtDate(p.showStart)} – ${fmtDate(p.showEnd)}`, fmtDate(p.strike), esc(p.executionModel), /^https:\/\//i.test(p.navigatorUrl || '') ? `<a href="${esc(p.navigatorUrl)}">Order link</a>` : '—']])}
    <h4>Phases</h4>${rows(['Phase', 'Milestones complete'], m.phases.map(ph => [esc(ph.name), ph.total ? `${ph.done} / ${ph.total}` : 'Not Applicable']))}
    <h4>Critical issues</h4>${rows(['#', 'Issue', 'Responsible', 'Due', 'Status'], m.critIssues.map((i: any) => [String(i.num), esc(i.desc), esc(i.owner), fmtDate(i.due), esc(i.status)]))}
    <h4>Space readiness</h4>${rows(['Space', 'Type', 'Ready'], p.spaces.map((s: any) => [esc(s.name), esc(s.type), spaceReady(s) === null ? 'Not Applicable' : spaceReady(s) ? 'Ready' : 'Not ready']))}`];
  if (k === 'td') return ['TD Deliverables Report', rows(['ID', 'Deliverable', 'Dept', 'Status', 'Rev', 'Approved rev', 'Assigned', 'Due'], p.deliverables.filter((d: any) => UI.rInclDone || !isDone(delivStatus(d))).map((d: any) => { const dt = delivDates(d); return [esc(d.id), esc(d.name), esc(d.dept), esc(delivStatus(d)) + (overdue(d.due, delivStatus(d), today) ? ' · OVERDUE' : ''), esc(d.revision || '—'), esc(dt.approvedRev || '—'), esc(d.assignee), fmtDate(d.due)]; }))];
  if (k === 'asg') { ensureRegs(p); const st = peopleStats(p, assignmentRows(p)); const rowsA = assignmentRows(p).filter((t: any) => UI.rInclDone || !isDone(taskStatus(p, t)));
    return ['Assignments By Person', rows(['Person', 'Open', 'Complete', 'Blocked', 'Overdue'], st.map(([n, s]) => [esc(n), String(s.open), String(s.done), String(s.blocked), String(s.over)])) + `<h4>Assignments</h4>` + rows(['Assignment', 'Owner', 'Status', 'Due'], rowsA.map((t: any) => [esc(t.name), esc(t.assignee || 'Unassigned') + (t.ownerProposed ? ' (proposed)' : ''), esc(taskStatus(p, t)), fmtDate(t.due)]))]; }
  if (k === 'rider') { ensureRegs(p); return ['Rider Compliance And Approved Exceptions', rows(['Item', 'Rider requirement', 'Provided', 'Compliance', 'Accepted by', 'Venue', 'Safety', 'Engineering'], p.rider.map((r: any) => [esc(r.item), esc(r.requirement), esc(r.provided), esc(r.compliance), esc(r.acceptedBy), esc(r.venueApproval), esc(r.safetyApproval), esc(r.engineeringApproval)])) + '<p class="small">Artist acceptance of an exception does not replace venue, safety or engineering approval.</p>']; }
  if (k === 'scope') { ensureRegs(p); return ['Scope And Equipment Status', rows(['Dept', 'Item', 'Qty', 'Vendor', 'Status', 'Tech approval', 'Procurement', 'PO', 'Install'], p.elements.filter((e: any) => e.basis !== 'Historical').map((e: any) => [esc(e.dept), esc(e.name), esc(e.qty || '—'), esc(refName(p, 'vendors', e.vendorId) || '—'), esc(e.status), esc(e.techApproval), esc(e.procurement), esc(e.po || '—'), esc(e.installed)]))]; }
  const open = p.tasks.filter((t: any) => !t.mirror && !isDone(taskStatus(p, t)) && !isNA(taskStatus(p, t))).sort((a: any, b: any) => (b.critical - a.critical) || String(a.due || '9').localeCompare(String(b.due || '9')));
  return ['Outstanding Action Items', `<h4>Open issues</h4>${rows(['#', 'Severity', 'Issue', 'Responsible', 'Due'], p.issues.filter((i: any) => ['Open', 'In Progress'].includes(i.status)).map((i: any) => [String(i.num), esc(i.severity), esc(i.desc), esc(i.owner), fmtDate(i.due)]))}
    <h4>Open deliverables</h4>${rows(['ID', 'Deliverable', 'Status', 'Due'], m.delRemaining.map((x: any) => [esc(x.d.id), esc(x.d.name), esc(x.s), fmtDate(x.d.due)]))}
    <h4>Open checklist tasks (${open.length})</h4>${rows(['Ref', 'Task', 'Category', 'Status', 'Assigned', 'Due'], open.map((t: any) => [esc(t.ref), esc(t.name) + (t.critical ? ' · CRITICAL' : ''), esc(t.section), esc(taskStatus(p, t)) + (overdue(t.due, taskStatus(p, t), today) ? ' · OVERDUE' : ''), esc(t.assignee), fmtDate(t.due)]))}`];
}
function viewReports() {
  const p = P(); const [title, body] = reportBody(p, UI.report);
  const planned = ['Department checklist report', 'Upcoming deadlines report', 'Production contact list', 'Document revision register', 'Labor and equipment status report', 'Tie Down packet', 'Systems Verified report', 'Show Ready report', 'Post-show technical report', 'Complete Production Show Book'];
  return pageHead('Reports & Closeout', 'Reports are generated from current project data.') +
    `<div class="panel noprint"><div class="tools wrap"><select id="repK" aria-label="Report">${optsKV([['exec', 'Executive production status'], ['td', 'TD deliverables'], ['out', 'Outstanding action items'], ['asg', 'Assignments by person'], ['scope', 'Scope and equipment status'], ['rider', 'Rider compliance and exceptions']], UI.report)}</select>
    <select id="repT" aria-label="Style">${optsKV([['print', 'White print version'], ['dark', 'Dark presentation version']], UI.reportTheme)}</select>
    ${fld('Document revision', `<input data-b="p::reportRev" value="${esc(p.reportRev)}" class="sm">`)}${UI.report === 'td' || UI.report === 'asg' ? `<label class="ck"><input type="checkbox" id="repDone"${UI.rInclDone ? ' checked' : ''}>Include completed</label>` : ''}
    <button class="btn gold" data-act="print">Print / PDF</button><button class="btn ghost" data-act="copyReport">Copy as text</button></div>
    <p class="muted small">Planned in Release 1.3: ${planned.join(' · ')}.</p></div>
    <div class="report ${UI.reportTheme}" id="report"><table class="rpage"><thead><tr><td><div class="rh"><div class="rEv">${esc(p.name)}</div><div class="rMeta"><span><b>${esc(title)}</b></span><span>Show # ${esc(p.showNumber || '—')}</span><span>Generated ${fmtDate(todayIn(p.timeZone))}</span><span>Rev ${esc(p.reportRev || 'A')}</span></div></div></td></tr></thead>
    <tbody><tr><td>${body}<p class="rf">TD Production Planner v${APP_VERSION} · ${p.demo ? 'Demonstration data — fictional · ' : ''}Not official company software</p></td></tr></tbody></table></div>`;
}
function afterReport() { /* page numbers come from @page margin boxes in print CSS */ }

// ---------- settings ----------
function viewPrefs() {
  const p = P();
  const counts = Object.entries(EXPECTED_COUNTS).map(([s, n]) => { const have = CHECKLIST.find(c => c[0] === s)?.[3].length || 0; return `<tr><td>${esc(s)}</td><td class="r">${n}</td><td class="r">${have}</td><td>${have === n ? chip('Complete', '') : chip('Blocked')}</td></tr>`; }).join('');
  return pageHead('Settings', 'Templates, selection lists, storage and data transfer.') +
    `<div class="grid2"><section class="panel"><h3>Storage</h3><p>${Store.mode === 'memory' ? '<b class="warnTxt">Browser storage is unavailable in this view.</b> Changes last only until the page is closed. Use Export to keep your work.' : `Projects are saved in <b>this browser only</b> using ${Store.mode === 'indexeddb' ? 'IndexedDB' : 'localStorage'}. This is not a shared production database — other people and devices cannot see it. Export regularly as a backup.`}</p>
      <div class="row wrap"><button class="btn" data-act="exportAll">Export all projects (JSON backup)</button><button class="btn" data-act="import">Import project or backup</button>${p ? '<button class="btn ghost" data-act="exportProj" data-id="' + esc(p.id) + '">Export current project</button>' : ''}</div>
      <h3 class="mt">Selection lists</h3><p class="muted small">Business types and opportunity assessment categories should match the Production Process Guide. One per line.</p>
      ${fld('Business types', `<textarea id="lstBT" rows="4">${esc(S.lists.businessTypes.join('\n'))}</textarea>`)}${fld('Opportunity assessment', `<textarea id="lstOA" rows="4">${esc(S.lists.opportunity.join('\n'))}</textarea>`)}<button class="btn sm" data-act="saveLists">Save lists</button></section>
    <section class="panel"><h3>Source templates</h3><p>Template version <b>${TEMPLATE_VERSION}</b> · schema v${SCHEMA_VERSION} · app v${APP_VERSION}</p>
      <table class="small"><thead><tr><th>Checklist section</th><th class="r">Expected</th><th class="r">Loaded</th><th></th></tr></thead><tbody>${counts}<tr><td><b>Total</b></td><td class="r"><b>138</b></td><td class="r"><b>${CHECKLIST.reduce((a, c) => a + c[3].length, 0)}</b></td><td></td></tr></tbody></table>
      <p class="note">These are the interim template counts built into the app (proposed wording). ${activePack() ? 'A source template pack is loaded and is used for new projects.' : 'Load the source template pack to use your company checklist and RACI.'}</p>
      ${viewPackPanel()}
      ${p ? `<h3 class="mt">Source data import — ${esc(p.name)}</h3><p class="muted small">Paste CSV with a header row. Checklist: <code>section,task,row,department</code>. RACI: <code>item,producer,td,prodm,pm,definition</code>. Definitions: <code>id,definition</code> (TD-01… or P2-4…).</p>
      <select id="srcK" aria-label="Import type"><option value="checklist">Checklist (replaces proposed tasks)</option><option value="raci">RACI (replaces RACI rows)</option><option value="defs">Definitions (deliverables and milestones)</option></select><textarea id="srcCsv" rows="5" aria-label="CSV"></textarea><button class="btn sm gold" data-act="srcImport">Import source data</button>` : ''}</section></div>
    <section class="panel"><h3>Changelog</h3><ul><li><b>1.2.0</b> — Private source template packs (company checklist, RACI and definitions kept in the browser, not in application code); RACI groups and no-Responsible flags; milestone definitions and source-name differences shown on the workflow.</li><li><b>1.1.0</b> — Import Center change sets, production registers, year-over-year comparison, assignments by person, production dashboard.</li><li><b>1.0.0</b> — Release 1.0 Foundation: projects, event setup, show spaces, readiness matrix, production workflow with separate technical/approval tracking, 17 TD deliverables with revision workflow, master checklist (138 interim tasks, 18 sections), RACI view, issue register, three live reports, JSON import/export, browser persistence.</li></ul></section>`;
}

// ---------- planned modules ----------
const PLANNED: any = {
  documents: ['Drawings & Documents', '1.1', 'Central document register: document number, title, department, revision, author, reviewer, approval status, file location and distribution history. Superseded revisions stay accessible; a new revision never inherits approval.', 'Deliverable revisions and approvals are already tracked on each TD deliverable page.'],
  schedule_old: ['Schedule', '1.2', 'List, calendar and timeline views; deadlines relative to load-in with preview before recalculation; locked deadlines; ICS export in the venue time zone.', 'Key dates are entered in Event Setup and drive the dashboard countdowns. Due dates on tasks, deliverables and milestones feed Upcoming Deadlines.'],
  contacts_old: ['Contacts', '1.2', 'Production team, department heads, venue, vendors, client, labor, trucking and emergency contacts, linked to tasks, deliverables and issues; show-book export.', 'Production team roles are entered in Event Setup.'],
  resources_old: ['Labor', '1.2', 'Labor positions, requested versus confirmed crew, call times, crew leads and providers, with shortage flags.', 'Equipment is tracked now in Scope & Equipment. Labor items can be held there (department Labor) and their confirmation shows on the dashboard.'],
  verify: ['Systems & Show Ready', '1.2', 'Field verification per space for Audio, Video, Lighting, House/Staging, Platform and Visual Services, IT and Presenter Support; evidence, corrective actions; failed critical checks block readiness; 60-minute Show Ready countdown. The application records verification; it does not certify rigging, electrical or other safety-critical systems.', 'A department-level readiness matrix is already working on the Show Spaces page.'],
  integrations: ['TD Applications', '2.0', 'Validated JSON imports from TD LED, TD PROJ, TD AUDIO, TD LIGHT, TD POWER, TD RIG and TD PHOTO. Each imported record carries source application, source ID, source version and import date. Specialist calculations stay in each designer app.', 'No integrations are connected. The record schema below is reserved.'],
};
function viewPlanned(v: string) {
  const x = PLANNED[v]; if (!x) return `<section class="panel empty"><p>Page not found. <a href="#dashboard">Dashboard</a></p></section>`;
  return pageHead(x[0], `<span class="chip warn">Planned · Release ${x[1]}</span> Not functional in this release.`) +
    `<section class="panel"><h3>Planned scope</h3><p>${esc(x[2])}</p><h3 class="mt">Available now</h3><p>${esc(x[3])}</p>${v === 'integrations' ? `<pre class="code">{ "sourceApp": "TD LED", "sourceId": "wall-01", "sourceVersion": "1.4.2", "importedAt": "2027-01-10T18:00:00Z", "payload": { } }</pre><ul>${['TD LED — LED wall configurations, equipment lists, processing and wiring', 'TD PROJ — screens, projectors, lenses and projection calculations', 'TD AUDIO — arrays, cabinet quantities, subs and coverage', 'TD LIGHT — fixture lists, plots and control', 'TD POWER — electrical calculations and distribution', 'TD RIG — truss and motor schedules, rigging documentation', 'TD PHOTO — reference photography and install timelines'].map(s => `<li>${esc(s)} <span class="chip na">Not connected</span></li>`).join('')}</ul>` : ''}</section>`;
}
