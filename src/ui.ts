// TD PLAN — application state, shell, shared UI helpers, dialogs and record updates
const S: any = { projects: [], activeId: null, lists: { businessTypes: [], opportunity: [] }, prefs: {} };
const UI: any = { view: 'dashboard', f: {}, sel: new Set<string>(), space: 'all', nav: false, projQ: '', projShow: 'active', raci: 'all', report: 'exec', reportTheme: 'print' };
const $ = (sel: string, el: ParentNode = document) => el.querySelector(sel) as HTMLElement;
const esc = (v: any) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
const P = (): any => S.projects.find((p: any) => p.id === S.activeId) || null;
const opts = (list: string[], val: any, blank = '') => (blank !== '' ? `<option value="">${esc(blank)}</option>` : '') + list.map(v => `<option${v === val ? ' selected' : ''}>${esc(v)}</option>`).join('');
const optsKV = (list: [string, string][], val: any, blank = '') => (blank !== '' ? `<option value="">${esc(blank)}</option>` : '') + list.map(([k, v]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(v)}</option>`).join('');
const stCls = (s: string) => ({ 'Complete': 'ok', 'Pass': 'ok', 'Not Applicable': 'na', 'Blocked': 'bad', 'Fail': 'bad', 'Awaiting Approval': 'warn', 'Awaiting Response': 'warn', 'In Progress': 'prog', 'Critical': 'bad', 'High': 'warn', 'Open': 'warn', 'Closed': 'ok', 'Resolved': 'ok' } as any)[s] || 'neu';
const chip = (s: string, extra = '') => `<span class="chip ${stCls(s)}">${esc(s)}${extra}</span>`;
const spaceName = (p: any, id: string | null) => id ? (p.spaces.find((s: any) => s.id === id)?.name || '(removed space)') : 'Event-wide';
const msName = (p: any, id: string) => { const m = p.milestones.find((x: any) => x.id === id); return m ? `${m.id} ${m.name}` : '—'; };
const pctTxt = (d: number, t: number) => t ? `${Math.round(d / t * 100)}%` : 'Not Applicable';
const bar = (d: number, t: number) => `<div class="bar" role="progressbar" aria-valuenow="${t ? Math.round(d / t * 100) : 0}"><i style="width:${t ? d / t * 100 : 0}%"></i></div>`;

let saveTimer: any = null;
function save() { const p = P(); if (p) p.updatedAt = nowISO(); clearTimeout(saveTimer); saveTimer = setTimeout(() => Store.save({ projects: S.projects, activeId: S.activeId, lists: S.lists, prefs: S.prefs, changesets: S.changesets || [], templatePack: S.templatePack || null, templatePackAt: S.templatePackAt || '' }), 250); }
function log(text: string) { const p = P(); if (p) { p.activity.unshift({ id: uid('a_'), at: nowISO(), text }); if (p.activity.length > 400) p.activity.length = 400; } }
function toast(msg: string) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout((t as any)._h); (t as any)._h = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- file import helpers (shared by pack, change set and project import) ----------
let IMPORT_FILE: { name: string; text: string } | null = null;
const looksLikeName = (t: string) => !/^[\[{]/.test(t) && /\.[a-z0-9]{2,12}$/i.test(t) && t.length < 400;
async function readImportFile(file: File) {
  try { const t = await file.text(); IMPORT_FILE = { name: file.name, text: t };
    const ta = document.getElementById('impTxt') as HTMLTextAreaElement | null; if (ta) ta.value = t;
    let lab = document.getElementById('impName'); const fi = document.getElementById('impFile');
    if (!lab && fi) { lab = document.createElement('p'); lab.id = 'impName'; lab.className = 'small ok-txt'; fi.insertAdjacentElement('afterend', lab); }
    if (lab) lab.textContent = `Loaded ${file.name} (${Math.max(1, Math.round(t.length / 1024))} KB) — ready.`;
  } catch { toast('Could not read that file.'); }
}
function importText(r: any): { text?: string; err?: string } {
  let t = String(r?.json || '').trim();
  if (IMPORT_FILE && (!t || looksLikeName(t) || t === IMPORT_FILE.name)) t = IMPORT_FILE.text.trim();
  if (!t) return { err: 'Nothing to import. Use Choose file to pick the file.' };
  if (looksLikeName(t)) return { err: `The box contains the file name (“${t}”), not the file's contents. Click Choose file and pick the file instead — or drag the file onto the box.` };
  return { text: t };
}

// ---------- dialogs (alert/confirm/prompt are blocked in the artifact frame) ----------
function dialog(title: string, body: string, ok = 'OK', danger = false, wide = false): Promise<Record<string, any> | null> {
  return new Promise(res => {
    const m = $('#modal'); if (/<input type="file" id="impFile"/.test(body)) IMPORT_FILE = null;
    m.innerHTML = `<div class="dlg${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="dlgT"><form id="dlgF"><h2 id="dlgT">${esc(title)}</h2><div class="dlgB">${body}</div><p class="err" id="dlgE"></p>
      <div class="row end"><button type="button" class="btn ghost" data-x>Cancel</button>${ok ? `<button class="btn ${danger ? 'danger' : 'gold'}" id="dlgOk">${esc(ok)}</button>` : ''}</div></form></div>`;
    m.classList.add('on');
    const f = $('#dlgF') as HTMLFormElement;
    const close = (v: any) => { m.classList.remove('on'); m.innerHTML = ''; res(v); };
    f.querySelector('[data-x]')!.addEventListener('click', () => close(null));
    m.onclick = (e) => { if (e.target === m) close(null); };
    f.onkeydown = (e) => { if (e.key === 'Escape') close(null); };
    f.onsubmit = (e) => {
      e.preventDefault(); const out: any = {};
      f.querySelectorAll<HTMLInputElement>('[name]').forEach(el => { if (el.type === 'checkbox') { if (el.dataset.multi) { (out[el.name] ||= []); if (el.checked) out[el.name].push(el.value); } else out[el.name] = el.checked; } else if ((el as any).multiple) out[el.name] = Array.from((el as any).selectedOptions).map((o: any) => o.value); else out[el.name] = el.value; });
      const req = Array.from(f.querySelectorAll<HTMLInputElement>('[required]')).find(el => !el.value.trim());
      if (req) { $('#dlgE').textContent = 'Please fill in: ' + (req.dataset.label || req.name); req.focus(); return; }
      close(out);
    };
    setTimeout(() => (f.querySelector('input,select,textarea,button#dlgOk') as HTMLElement)?.focus(), 30);
  });
}
const confirmDlg = (title: string, msg: string, ok = 'Confirm', danger = false) => dialog(title, `<p>${msg}</p>`, ok, danger).then(r => !!r);
const reasonDlg = async (title: string, msg: string) => { const r = await dialog(title, `<p>${msg}</p><label>Reason<textarea name="reason" required data-label="Reason" rows="3"></textarea></label>`, 'Record'); return r ? r.reason.trim() : null; };

// ---------- status changes (one code path for every view) ----------
async function changeStatus(kind: 't' | 'd', rec: any, to: string): Promise<boolean> {
  const p = P();
  if (kind === 't' && rec.mirror && rec.deliverableId) { const d = p.deliverables.find((x: any) => x.id === rec.deliverableId); if (d) return changeStatus('d', d, to); }
  const from = kind === 'd' ? delivStatus(rec) : rec.status;
  if (from === to) return true;
  let note = '';
  if (to === 'Not Applicable') {
    const r = await reasonDlg('Mark Not Applicable', `“${esc(rec.name)}” will be excluded from applicable completion totals.`);
    if (r === null) { render(); return false; } rec.naReason = r; note = r;
  }
  if (to === 'Complete' && kind === 't') {
    const open = openPrereqs(p, rec);
    if (open.length) {
      const list = open.map((x: any) => `<li>${esc(x.ref)} ${esc(x.name)} — ${esc(taskStatus(p, x))}</li>`).join('');
      if (rec.critical) { const r = await reasonDlg('Critical override', `This critical task has incomplete prerequisites:<ul>${list}</ul>Record a reason to override.`); if (r === null) { render(); return false; } note = 'Override: ' + r; }
      else if (!(await confirmDlg('Prerequisites incomplete', `These prerequisites are not complete:<ul>${list}</ul>Mark complete anyway?`, 'Mark complete'))) { render(); return false; }
    }
  }
  if (kind === 'd') { rec.applicable = to !== 'Not Applicable'; }
  rec.status = to; if (to !== 'Not Applicable' && kind === 't') rec.naReason = '';
  rec.history.push({ at: nowISO(), from, to, by: 'Local user', note });
  log(`${kind === 'd' ? rec.id : rec.ref} ${rec.name}: ${from} → ${to}${note ? ' (' + note + ')' : ''}`);
  save(); render(); return true;
}

// generic field binding: data-b="kind:id:key"
function findRec(kind: string, id: string): any {
  const p = P(); if (!p) return null;
  return ({ p: () => p, t: () => p.tasks.find((x: any) => x.id === id), d: () => p.deliverables.find((x: any) => x.id === id), m: () => p.milestones.find((x: any) => x.id === id), s: () => p.spaces.find((x: any) => x.id === id), i: () => p.issues.find((x: any) => x.id === id), r: () => p.raci.find((x: any) => x.id === id) } as any)[kind]?.();
}
const RERENDER_KEYS = new Set(['navigatorUrl', 'businessType', 'opportunity', 'name', 'due', 'critical', 'priority', 'techStatus', 'executionModel', 'loadIn', 'showStart', 'timeZone', 'type', 'spaceId', 'severity', 'status', 'archived', 'applicable']);
function bindField(el: HTMLInputElement) {
  const [kind, id, key] = (el.dataset.b || '').split(':'); const rec = findRec(kind, id); if (!rec) return;
  const val: any = el.type === 'checkbox' ? el.checked : el.value;
  if (key === 'status' && (kind === 't' || kind === 'd')) { changeStatus(kind as any, rec, val); return; }
  if (key === 'name' && kind === 'p' && !String(val).trim()) { toast('Event name is required.'); el.value = rec.name; return; }
  if (kind === 's' && key.startsWith('dept.')) rec.depts[key.slice(5)] = val;
  else if (kind === 's' && key.startsWith('ready.')) rec.readiness[key.slice(6)] = val;
  else rec[key] = val;
  if (kind === 'm' && key === 'techStatus') { rec.history.push({ at: nowISO(), to: val, by: 'Local user' }); log(`Milestone ${rec.id} ${rec.name}: technical status ${val}`); }
  save();
  if (RERENDER_KEYS.has(key) || key.startsWith('ready.') || key.startsWith('dept.')) render(); else renderHeader();
}

// ---------- shell ----------
const NAV: [string, string, string][] = [
  ['projects', 'Projects', ''], ['dashboard', 'Dashboard', ''], ['import', 'Import Center', ''], ['setup', 'Event Setup', ''], ['spaces', 'Show Spaces', ''], ['workflow', 'Production Workflow', ''],
  ['assignments', 'Assignments', ''], ['deliverables', 'TD Deliverables', ''], ['checklist', 'Master Checklist', ''], ['scope', 'Scope & Equipment', ''], ['vendors', 'Vendors', ''], ['rider', 'Rider & Exceptions', ''],
  ['raci', 'RACI', ''], ['guide', 'Process Reference', ''], ['documents', 'Drawings & Documents', ''], ['schedule', 'Schedule', ''],
  ['labor', 'Labor', ''], ['contacts', 'Contacts', ''], ['verify', 'Systems & Show Ready', '1.2'], ['issues', 'Issues & Decisions', ''], ['reports', 'Reports & Closeout', ''],
  ['integrations', 'TD Applications', '2.0'], ['prefs', 'Settings', ''],
];
function renderNav() {
  const v = UI.view.startsWith('td-') ? 'deliverables' : UI.view;
  $('#nav').innerHTML = `<div class="brand"><img src="icons/icon-192.png" alt="" width="40" height="40"><div><b>TD PLAN</b><span>Production Planner v${APP_VERSION}</span></div></div><nav aria-label="Main">` +
    NAV.map(([k, l, r]) => `<a href="#${k}" class="${v === k ? 'on' : ''}"${v === k ? ' aria-current="page"' : ''}>${esc(l)}${r ? `<small class="tag">R${r}</small>` : ''}</a>`).join('') +
    `</nav><p class="store">${Store.mode === 'memory' ? '<b class="warnTxt">Not saved</b> — browser storage unavailable here. Export your projects to keep them.' : 'Saved in this browser only (' + (Store.mode === 'indexeddb' ? 'IndexedDB' : 'localStorage') + '). Not a shared database.'}</p>`;
}
function renderHeader() {
  const p = P(); const h = $('#hdr');
  const sel = `<select id="projSel" aria-label="Active project">${S.projects.filter((x: any) => !x.archived || x.id === S.activeId).map((x: any) => `<option value="${esc(x.id)}"${x.id === S.activeId ? ' selected' : ''}>${esc(x.name)}${x.archived ? ' (archived)' : ''}</option>`).join('')}${S.projects.length ? '' : '<option>No projects</option>'}</select>`;
  if (!p) { h.innerHTML = `<button class="navT" data-act="nav" aria-label="Menu">☰</button><div class="ev"><h1 class="evName">No project selected</h1><div class="meta">Create or open a project to begin</div></div><div class="hdrR">${sel}</div>`; return; }
  const m = metrics(p); const d = m.daysToLoadIn;
  const ds = m.daysToShow; const dTxt = (d === null && ds !== null) ? (ds > 0 ? `${ds} day${ds === 1 ? '' : 's'} to show` : ds === 0 ? 'Show day' : `Show +${-ds}`) : d === null ? 'Load-in not set' : d > 0 ? `${d} day${d === 1 ? '' : 's'} to load-in` : d === 0 ? 'Load-in today' : `Load-in +${-d} day${d === -1 ? '' : 's'}`;
  h.innerHTML = `<button class="navT" data-act="nav" aria-label="Menu">☰</button>
    <div class="ev"><h1 class="evName">${esc(p.name)}${p.demo ? ' <span class="demo">Demo · fictional</span>' : ''}</h1>
    <div class="meta"><span>Show # <b>${esc(p.showNumber || '—')}</b></span><span>${esc(p.venue || 'Venue not set')}</span>
    <label class="sp">Space <select id="spaceSel" aria-label="Selected show space"><option value="all">All spaces</option><option value="event"${UI.space === 'event' ? ' selected' : ''}>Event-wide only</option>${p.spaces.map((s: any) => `<option value="${esc(s.id)}"${UI.space === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    ${p.artist ? `<span>Artist <b>${esc(p.artist)}</b></span>` : ''}<span>Phase <b>${esc(p.phaseLabel || currentPhase(p))}</b></span><span class="${d !== null && d <= 3 ? 'gold' : ''}"><b>${esc(dTxt)}</b></span></div></div>
    <div class="hdrR"><span class="app">TD PLAN</span>${sel}</div>`;
}
function render() {
  const a = document.activeElement as HTMLInputElement; const fid = a?.id; const pos = (a && 'selectionStart' in a) ? a.selectionStart : null;
  if (UI.space !== 'all' && UI.space !== 'event' && !P()?.spaces.some((s: any) => s.id === UI.space)) UI.space = 'all';
  renderNav(); renderHeader();
  const v = UI.view; const p = P();
  const views: any = { projects: viewProjects, dashboard: viewDashboard, setup: viewSetup, spaces: viewSpaces, workflow: viewWorkflow, deliverables: viewDeliverables, checklist: viewChecklist, raci: viewRaci, issues: viewIssues, reports: viewReports, prefs: viewPrefs, import: viewImport, assignments: viewAssignments, scope: () => viewRegister('elements'), vendors: () => viewRegister('vendors'), rider: () => viewRegister('rider'), documents: () => viewRegister('documents'), guide: viewGuide, schedule: () => viewRegister('schedule'), contacts: () => viewRegister('contacts'), labor: () => viewRegister('labor'), resources: () => viewRegister('labor') };
  let html: string;
  if (v.startsWith('td-')) html = p ? viewDeliverable(v.toUpperCase()) : noProject();
  else if (views[v]) html = (p || v === 'projects' || v === 'prefs' || v === 'import' || v === 'guide') ? views[v]() : noProject();
  else html = viewPlanned(v);
  $('#main').innerHTML = html;
  document.body.classList.toggle('navOpen', UI.nav);
  document.title = (p ? p.name + ' · ' : '') + 'TD Production Planner';
  if (fid) { const el = document.getElementById(fid) as HTMLInputElement; if (el) { el.focus(); try { if (pos !== null) el.setSelectionRange(pos, pos); } catch { } } }
  if (v === 'reports') afterReport();
}
const noProject = () => `<section class="panel empty"><h2>No project selected</h2><p>Open a project from the Projects page, or create one.</p><div class="row"><button class="btn gold" data-act="newBlank">New blank project</button><button class="btn" data-act="newDemo">Load SUMMIT 2027 demo</button><a class="btn ghost" href="#projects">Projects</a></div></section>`;
const pageHead = (title: string, sub: string, actions = '') => `<div class="ph"><div><h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="row">${actions}</div></div>`;

// ---------- projects ----------
function viewProjects() {
  const q = UI.projQ.toLowerCase();
  const list = S.projects.filter((p: any) => (UI.projShow === 'all' || (UI.projShow === 'archived') === !!p.archived) && (!q || [p.name, p.client, p.venue, p.showNumber, p.cityState].join(' ').toLowerCase().includes(q)));
  return pageHead('Projects', 'All active and archived events. Each project is fully independent.', `<button class="btn gold" data-act="newBlank">New blank project</button><button class="btn" data-act="newDemo">New demo project</button><button class="btn" data-act="import">Import project</button>`) +
    `<div class="panel"><div class="tools"><input id="projQ" type="search" placeholder="Search name, client, venue, show #" value="${esc(UI.projQ)}" aria-label="Search projects"><select id="projShow" aria-label="Show">${optsKV([['active', 'Active'], ['archived', 'Archived'], ['all', 'All']], UI.projShow)}</select><span class="muted">${list.length} project${list.length === 1 ? '' : 's'}</span></div>
    <table class="stack"><thead><tr><th>Event</th><th>Show #</th><th>Venue</th><th>Load-in</th><th>Status</th><th>Checklist</th><th></th></tr></thead><tbody>` +
    (list.map((p: any) => { const m = metrics(p); return `<tr class="${p.id === S.activeId ? 'cur' : ''}"><td><a href="#dashboard" data-act="open" data-id="${esc(p.id)}" class="strong">${esc(p.name)}</a>${p.demo ? ' <span class="chip neu">demo</span>' : ''}<div class="muted small">${esc(p.client)}</div></td><td>${esc(p.showNumber || '—')}</td><td>${esc(p.venue || '—')}</td><td class="nw">${fmtDate(p.loadIn)}</td><td>${chip(p.archived ? 'Archived' : p.status)}</td><td class="nw">${pctTxt(m.clDone, m.clApplicable)}</td>
      <td class="acts"><button class="btn sm" data-act="open" data-id="${esc(p.id)}">Open</button><button class="btn sm ghost" data-act="dupProj" data-id="${esc(p.id)}">Duplicate</button><button class="btn sm ghost" data-act="exportProj" data-id="${esc(p.id)}">Export</button>${p.archived ? `<button class="btn sm ghost" data-act="restore" data-id="${esc(p.id)}">Restore</button>` : `<button class="btn sm ghost" data-act="archive" data-id="${esc(p.id)}">Archive</button>`}<button class="btn sm danger ghost" data-act="delProj" data-id="${esc(p.id)}">Delete</button></td></tr>`; }).join('') || `<tr><td colspan="7" class="muted">No projects match.</td></tr>`) +
    `</tbody></table></div>`;
}

// ---------- dashboard ----------
function viewDashboard() {
  const p = P(); const m = metrics(p);
  const tile = (k: string, label: string, val: string, sub = '', cls = '') => `<button class="kpi ${cls}" data-act="drill" data-k="${k}"><span class="kl">${esc(label)}</span><span class="kv">${esc(val)}</span><span class="ks">${esc(sub)}</span></button>`;
  const dd = (n: number | null, what: string) => n === null ? '—' : n >= 0 ? `${n}` : `+${-n}`;
  const att: any[] = [];
  m.critIssues.forEach((i: any) => att.push({ lvl: 0, k: 'issue', id: i.id, t: `Issue #${i.num} — ${i.desc}`, s: 'Critical', d: i.due }));
  m.blockedMs.forEach((r: any) => att.push({ lvl: 1, k: 'milestone', id: r.id, t: `Milestone ${r.id} ${r.name}`, s: 'Blocked', d: r.due }));
  m.over.filter((r: any) => r.critical).forEach((r: any) => att.push({ lvl: 2, k: r.kind, id: r.id, t: r.name, s: 'Overdue · critical', d: r.due }));
  p.tasks.filter((t: any) => !t.mirror && taskStatus(p, t) === 'Blocked').forEach((t: any) => att.push({ lvl: 2, k: 'task', id: t.id, t: t.name, s: 'Blocked', d: t.due }));
  m.over.filter((r: any) => !r.critical).forEach((r: any) => att.push({ lvl: 3, k: r.kind, id: r.id, t: r.name, s: 'Overdue', d: r.due }));
  m.awaiting.forEach((r: any) => att.push({ lvl: 4, k: r.kind, id: r.id, t: r.name, s: 'Awaiting approval', d: r.due }));
  const seen = new Set(); const attU = att.sort((a, b) => a.lvl - b.lvl).filter(a => { const k = a.k + a.id; if (seen.has(k)) return false; seen.add(k); return true; });
  return pageHead('Dashboard', `Live status calculated from project records · today in event time zone: ${fmtDate(m.today)}`) +
    `<div class="kpis">${tile('loadin', 'Days until load-in', dd(m.daysToLoadIn, 'Load-in'), m.daysToLoadIn === null ? 'Load-in date not set' : m.daysToLoadIn < 0 ? 'Load-in under way' : fmtDate(p.loadIn))}
    ${tile('show', 'Days until first show', dd(m.daysToShow, 'Show'), fmtDate(p.showStart))}
    ${tile('delDone', 'TD deliverables complete', m.delApplicable ? `${m.delDone} / ${m.delApplicable}` : 'Not Applicable', pctTxt(m.delDone, m.delApplicable))}
    ${tile('delRem', 'TD deliverables remaining', String(m.delRemaining.length), 'applicable only')}
    ${tile('checklist', 'Checklist completion', pctTxt(m.clDone, m.clApplicable), `${m.clDone} of ${m.clApplicable} applicable`)}
    ${tile('over', 'Overdue items', String(m.over.length), 'tasks, deliverables, milestones', m.over.length ? 'bad' : '')}
    ${tile('crit', 'Critical open issues', String(m.critIssues.length), '', m.critIssues.length ? 'bad' : '')}
    ${tile('await', 'Awaiting approval', String(m.awaiting.length), '', m.awaiting.length ? 'warn' : '')}
    ${tile('upcoming', 'Upcoming deadlines', String(m.upcoming.length), 'next 14 days')}
    ${tile('blocked', 'Blocked milestones', String(m.blockedMs.length), '', m.blockedMs.length ? 'bad' : '')}
    ${tile('ready', 'Show spaces ready', p.spaces.length ? `${m.spacesReady.length} / ${p.spaces.length}` : 'Not Applicable', '', '')}
    ${tile('notready', 'Show spaces not ready', String(m.spacesNotReady.length), '', m.spacesNotReady.length ? 'warn' : '')}</div>
    <div class="grid2"><section class="panel"><h3>Needs Attention <span class="muted">(${attU.length})</span></h3>${attU.length ? `<ul class="att">${attU.slice(0, 14).map(a => `<li class="lv${a.lvl}"><button class="lnk" data-act="goRec" data-k="${a.k}" data-id="${esc(a.id)}">${esc(a.t)}</button><span><span class="chip ${a.lvl <= 3 ? 'bad' : 'warn'}">${esc(a.s)}</span></span><span class="nw muted">${fmtDate(a.d)}</span></li>`).join('')}</ul>${attU.length > 14 ? `<p class="muted small">${attU.length - 14} more — use the tiles above to see full lists.</p>` : ''}` : '<p class="muted">Nothing needs attention.</p>'}</section>
    <section class="panel"><h3>Production phases</h3>${m.phases.map(ph => `<div class="phase"><div class="row sb"><span>${esc(ph.name)}</span><span class="muted">${ph.total ? `${ph.done} / ${ph.total} milestones` : 'Not Applicable'}</span></div>${bar(ph.done, ph.total)}</div>`).join('')}
    <h3 class="mt">Upcoming deadlines</h3>${m.upcoming.length ? `<ul class="att">${m.upcoming.slice(0, 8).map((r: any) => `<li><button class="lnk" data-act="goRec" data-k="${r.kind}" data-id="${esc(r.id)}">${esc(r.name)}</button><span class="muted">${esc(r.kind)}</span><span class="nw">${fmtDate(r.due)}</span></li>`).join('')}</ul>` : '<p class="muted">No deadlines in the next 14 days.</p>'}</section></div>
    ${dashboardProduction(p)}
    <section class="panel"><h3>Show space readiness</h3>${readinessMatrix(p, false)}</section>`;
}

function drillList(k: string): [string, any[]] {
  const p = P(); const m = metrics(p);
  const T = (pred: (s: string, t: any) => boolean) => p.tasks.filter((t: any) => !t.mirror && pred(taskStatus(p, t), t)).map((t: any) => ({ kind: 'task', id: t.id, name: t.name, status: taskStatus(p, t), due: t.due }));
  const Dl = (pred: (s: string) => boolean) => p.deliverables.filter((d: any) => pred(delivStatus(d))).map((d: any) => ({ kind: 'deliverable', id: d.id, name: `${d.id} ${d.name}`, status: delivStatus(d), due: d.due }));
  const Ms = (list: any[]) => list.map((x: any) => ({ kind: 'milestone', id: x.id, name: `${x.id} ${x.name}`, status: milestoneStatus(x), due: x.due }));
  switch (k) {
    case 'loadin': case 'show': return ['Key dates', Ms(p.milestones.filter((x: any) => x.phase === 'P3'))];
    case 'delDone': return ['Completed TD deliverables', Dl(s => isDone(s))];
    case 'delRem': return ['Remaining applicable TD deliverables', Dl(s => !isDone(s) && !isNA(s))];
    case 'checklist': return ['Open applicable checklist tasks', T(s => !isDone(s) && !isNA(s))];
    case 'over': return ['Overdue items', m.over];
    case 'crit': return ['Critical open issues', m.critIssues.map((i: any) => ({ kind: 'issue', id: i.id, name: `#${i.num} ${i.desc}`, status: i.status, due: i.due }))];
    case 'await': return ['Awaiting approval', m.awaiting];
    case 'upcoming': return ['Upcoming deadlines (14 days)', m.upcoming];
    case 'blocked': return ['Blocked milestones', m.blockedMs];
    case 'ready': return ['Show spaces ready', m.spacesReady.map((s: any) => ({ kind: 'space', id: s.id, name: s.name, status: 'Pass', due: '' }))];
    case 'notready': return ['Show spaces not ready', m.spacesNotReady.map((s: any) => ({ kind: 'space', id: s.id, name: s.name, status: spaceReady(s) === false ? 'Fail' : 'Not Tested', due: '' }))];
  }
  return ['Records', []];
}
function goRec(kind: string, id: string) {
  const m = $('#modal'); m.classList.remove('on'); m.innerHTML = '';
  if (kind === 'task') { UI.view = 'checklist'; location.hash = 'checklist'; render(); editTask(id); }
  else if (kind === 'deliverable') location.hash = id.toLowerCase();
  else if (kind === 'milestone') { UI.hlMs = id; location.hash = 'workflow'; render(); }
  else if (kind === 'issue') { location.hash = 'issues'; setTimeout(() => editIssue(id), 50); }
  else if (kind === 'space') location.hash = 'spaces';
}
