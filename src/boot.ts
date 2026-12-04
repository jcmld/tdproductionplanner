// TD PLAN — actions, import/export, routing and start-up
function exportJSON(obj: any) { return JSON.stringify(obj, null, 2); }
function fileSafe(s: string) { return s.replace(/[^A-Za-z0-9 _.-]/g, '').trim().replace(/\s+/g, '_') || 'project'; }
let DL: any = null; // Claude viewer download capability, when present
async function showExport(name: string, json: string, ext = '.tdplan.json') {
  const fname = fileSafe(name) + ext; const inViewer = !!(window as any).claude?.use;
  let url = ''; if (!DL && !inViewer) { try { url = URL.createObjectURL(new Blob([json], { type: ext.endsWith('csv') ? 'text/csv' : 'application/json' })); } catch { } }
  const p = dialog(`Export — ${name}`, `<p class="muted small">Copy the data or save it as a file.</p><textarea id="expTxt" rows="12" readonly>${esc(json)}</textarea>
    <div class="row"><button type="button" class="btn gold" data-act="copyExp">Copy</button>${DL ? `<button type="button" class="btn" id="dlBtn">Save file</button>` : url ? `<a class="btn" href="${url}" download="${esc(fname)}">Save file</a>` : ''}<span class="muted small">${esc(fname)} · ${(json.length / 1024).toFixed(1)} KB</span></div>`, '', false, true);
  const b = document.getElementById('dlBtn'); if (b) b.onclick = async () => { try { await DL.save({ filename: fname, data: json }); toast('File saved'); } catch { toast('Save was declined or blocked — use Copy instead'); } };
  await p;
}
async function copyText(t: string) { try { await navigator.clipboard.writeText(t); toast('Copied to clipboard'); } catch { toast('Copy blocked — select the text and copy manually'); } }

async function importFlow() {
  const r = await dialog('Import project', `<p class="muted small">Choose a <code>.tdplan.json</code> file or paste exported JSON. A full backup imports every project it contains.</p><input type="file" id="impFile" accept=".json,application/json" aria-label="Choose file"><textarea name="json" id="impTxt" rows="8" placeholder="…or paste the file contents here (or drag the file onto this box)"></textarea>`, 'Import', false, true);
  if (!r) return;
  const it = importText(r); if (it.err) { await dialog('Nothing imported', `<p>${esc(it.err)}</p>`, ''); return; } const txt = it.text!;
  let data: any; try { data = JSON.parse(txt); } catch (e: any) { await dialog('Import rejected', `<p>The text is not valid JSON.</p><p class="small muted">${esc(e.message)}</p>`, ''); return; }
  const list = data && data.kind === 'TD-PLAN-BACKUP' && Array.isArray(data.projects) ? data.projects : [data];
  const errs: string[] = []; const ok: any[] = [];
  list.forEach((p: any, i: number) => { const e = validateProject(p); if (e.length) errs.push(`${list.length > 1 ? `Project ${i + 1}: ` : ''}${e.join(' ')}`); else ok.push(migrate(p)); });
  if (errs.length) { await dialog('Import rejected', `<p>Nothing was imported.</p><ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`, ''); return; }
  let lastId: string | null = null;
  for (const p of ok) {
    const ex = S.projects.find((x: any) => x.id === p.id);
    if (ex) { const c = await dialog('Project already exists', `<p>“${esc(ex.name)}” already exists in this browser.</p><label class="ck"><input type="radio" name="how" value="copy" checked onclick="this.form.how2.value='copy'">Import as a separate copy (new identifiers)</label><label class="ck"><input type="radio" name="how" value="replace" onclick="this.form.how2.value='replace'">Replace the existing project</label><input type="hidden" name="how2" value="copy">`, 'Continue');
      if (!c) continue; if (c.how2 === 'replace') { S.projects[S.projects.indexOf(ex)] = p; lastId = p.id; } else { const cp = reidentify(p); S.projects.push(cp); lastId = cp.id; } }
    else { S.projects.push(p); lastId = p.id; }
  }
  if (lastId) { S.activeId = lastId; log('Project imported'); save(); location.hash = 'dashboard'; render(); toast(`Imported ${ok.length} project${ok.length > 1 ? 's' : ''}`); }
}

function parseCSV(t: string): string[][] {
  const out: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',' || c === '\t') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); out.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.filter(r => r.some(c => c.trim()));
}
async function sourceImport() {
  const p = P(); const k = ($('#srcK') as HTMLSelectElement).value; const rows = parseCSV(($('#srcCsv') as HTMLTextAreaElement).value);
  if (rows.length < 2) { toast('Paste CSV with a header row and at least one data row.'); return; }
  const head = rows[0].map(h => h.trim().toLowerCase()); const col = (r: string[], n: string) => (r[head.indexOf(n)] || '').trim(); const data = rows.slice(1);
  if (k === 'checklist') {
    if (head.indexOf('task') < 0 || head.indexOf('section') < 0) { toast('Checklist CSV needs "section" and "task" columns.'); return; }
    const seen = new Set<string>(); const valid = data.filter(r => { const t = col(r, 'task'); const key = col(r, 'section') + '|' + t; if (!t || seen.has(key)) return false; seen.add(key); return true; });
    const skipped = data.length - valid.length;
    if (!(await confirmDlg('Replace checklist', `Replace ${p.tasks.filter((t: any) => t.origin !== 'custom').length} proposed tasks with ${valid.length} source tasks? Custom tasks are kept. ${skipped} blank or repeated row(s) will be skipped. Statuses on replaced tasks are lost.`, 'Replace', true))) return;
    const keep = p.tasks.filter((t: any) => t.origin === 'custom');
    p.tasks = valid.map((r, i) => ({ id: uid('t_'), ref: 'CL-' + String(i + 1).padStart(3, '0'), sourceRow: col(r, 'row') || null, origin: 'source', section: col(r, 'section'), order: i + 1, name: col(r, 'task'), status: 'Not Started', assignee: '', due: '', priority: 'Normal', critical: false, dept: DEPARTMENTS.includes(col(r, 'department')) ? col(r, 'department') : 'Production', spaceId: null, milestoneId: '', deliverableId: null, mirror: false, notes: '', file: '', deps: [], naReason: '', history: [] })).concat(keep);
    log(`Source checklist imported: ${valid.length} tasks (${skipped} skipped)`);
  } else if (k === 'raci') {
    p.raci = data.filter(r => col(r, 'item')).map((r, i) => { const item = col(r, 'item'); const d = p.deliverables.find((x: any) => x.name.toLowerCase() === item.toLowerCase());
      return { id: 'RACI-' + (i + 1), item, deliverableId: d ? d.id : null, producer: col(r, 'producer').toUpperCase(), td: col(r, 'td').toUpperCase(), prodM: col(r, 'prodm').toUpperCase(), pm: col(r, 'pm').toUpperCase(), definition: col(r, 'definition'), origin: 'source' }; });
    p.raci.forEach((r: any) => { if (r.deliverableId && r.definition) { const d = p.deliverables.find((x: any) => x.id === r.deliverableId); if (d && !d.definition) { d.definition = r.definition; d.defOrigin = 'source'; } } });
    log(`Source RACI imported: ${p.raci.length} rows`);
  } else {
    let n = 0; data.forEach(r => { const id = col(r, 'id').toUpperCase(); const def = col(r, 'definition'); const rec = p.deliverables.find((x: any) => x.id === id) || p.milestones.find((x: any) => x.id === id); if (rec && def) { rec.definition = def; rec.defOrigin = 'source'; n++; } });
    log(`Source definitions imported: ${n}`);
  }
  save(); render(); toast('Source data imported');
}

function checklistCSV(p: any) {
  const q = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return ['Ref,Category,Task,Department,Space,Status,Assigned,Due,Priority,Critical,Milestone,Deliverable,Notes'].concat(p.tasks.map((t: any) => [t.ref, t.section, t.name, t.dept, spaceName(p, t.spaceId), taskStatus(p, t), t.assignee, t.due, t.priority, t.critical ? 'Yes' : '', t.milestoneId, t.deliverableId || '', t.notes].map(q).join(','))).join('\n');
}

// ---------- click actions ----------
const ACTIONS: Record<string, (el: HTMLElement) => any> = {
  nav: () => { UI.nav = !UI.nav; document.body.classList.toggle('navOpen', UI.nav); },
  newBlank: async () => { const r = await dialog('New blank project', `${fld('Event name', '<input name="name" required data-label="Event name">')}${fld('Event time zone', `<input name="tz" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Los_Angeles')}" required data-label="Time zone">`)}`, 'Create');
    if (!r) return; const p = blankProject(r.name.trim()); p.timeZone = r.tz.trim(); p.activity.push({ id: uid('a_'), at: nowISO(), text: 'Project created' }); S.projects.push(p); S.activeId = p.id; UI.sel.clear(); save(); location.hash = 'setup'; render(); },
  newDemo: () => { const p = demoProject(); S.projects.push(p); S.activeId = p.id; UI.sel.clear(); save(); location.hash = 'dashboard'; render(); toast('SUMMIT 2027 demo created'); },
  import: () => importFlow(),
  open: (el) => { S.activeId = el.dataset.id; UI.sel.clear(); UI.f = {}; save(); location.hash = 'dashboard'; render(); },
  dupProj: async (el) => { const src = S.projects.find((x: any) => x.id === el.dataset.id); if (!(await confirmDlg('Duplicate as clean template', `Create a copy of “${esc(src.name)}” that keeps show spaces, departments, applicability and custom tasks, and resets statuses, approvals, dates, personnel and issues?`, 'Duplicate'))) return; const p = duplicateProject(src); S.projects.push(p); save(); render(); toast('Project duplicated'); },
  archive: (el) => { const p = S.projects.find((x: any) => x.id === el.dataset.id); p.archived = true; save(); render(); toast('Archived'); },
  restore: (el) => { const p = S.projects.find((x: any) => x.id === el.dataset.id); p.archived = false; save(); render(); toast('Restored'); },
  delProj: async (el) => { const p = S.projects.find((x: any) => x.id === el.dataset.id); const r = await dialog('Delete project', `<p>Permanently delete <b>${esc(p.name)}</b> and all its records from this browser? This cannot be undone. Export first if you may need it.</p>${fld('Type the event name to confirm', '<input name="c" required data-label="Event name">')}`, 'Delete', true); if (!r) return; if (r.c.trim() !== p.name) { toast('Name did not match — not deleted.'); return; } S.projects = S.projects.filter((x: any) => x !== p); if (S.activeId === p.id) S.activeId = S.projects.find((x: any) => !x.archived)?.id || null; save(); render(); toast('Project deleted'); },
  exportProj: (el) => { const p = S.projects.find((x: any) => x.id === el.dataset.id); showExport(p.name, exportJSON(p)); },
  exportAll: () => showExport('TD-PLAN backup', exportJSON({ kind: 'TD-PLAN-BACKUP', app: 'TD-PLAN', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, exportedAt: nowISO(), projects: S.projects })),
  copyExp: () => copyText(($('#expTxt') as HTMLTextAreaElement).value),
  drill: (el) => { const [title, list] = drillList(el.dataset.k!); dialog(title, list.length ? `<ul class="att">${list.map((r: any) => `<li><button type="button" class="lnk" data-act="goRec" data-k="${r.kind}" data-id="${esc(r.id)}">${esc(r.name)}</button><span class="muted small">${esc(r.kind)}</span>${chip(r.status)}<span class="nw muted">${fmtDate(r.due)}</span></li>`).join('')}</ul>` : '<p class="muted">No records.</p>', '', false, true); },
  goRec: (el) => goRec(el.dataset.k!, el.dataset.id!),
  addSpace: async () => { const p = P(); const r = await dialog('Add show space', `${fld('Name', '<input name="name" required data-label="Name">')}${fld('Type', `<select name="type">${opts(SPACE_TYPES, 'Breakout Room')}</select>`)}`, 'Add'); if (!r) return; p.spaces.push(newSpace(r.name.trim(), r.type, r.type === 'General Session' ? ['Audio', 'Video', 'LED', 'Lighting', 'Staging', 'Rigging', 'Power', 'Communications'] : r.type === 'Breakout Room' ? ['Audio', 'Video', 'Projection', 'Power'] : ['Power'])); log(`Show space added: ${r.name}`); save(); render(); },
  dupSpace: async (el) => { const p = P(); const s = p.spaces.find((x: any) => x.id === el.dataset.id); const r = await dialog('Duplicate show space', `<p class="small muted">Copies the department configuration of “${esc(s.name)}”. Readiness resets to Not Tested. Space-specific tasks are copied as new, not-started tasks.</p>${fld('Names (one per line)', `<textarea name="names" rows="3" required data-label="Names">${esc(s.name)} copy</textarea>`)}`, 'Duplicate'); if (!r) return;
    r.names.split('\n').map((n: string) => n.trim()).filter(Boolean).forEach((n: string) => { const c = clone(s); c.id = uid('s_'); c.name = n; DEPARTMENTS.forEach(d => c.readiness[d] = 'Not Tested'); p.spaces.push(c);
      p.tasks.filter((t: any) => t.spaceId === s.id && !t.mirror).forEach((t: any) => { const nt = clone(t); nt.id = uid('t_'); nt.spaceId = c.id; nt.status = 'Not Started'; nt.history = []; nt.deps = []; nt.ref = t.ref + '-' + p.spaces.length; p.tasks.push(nt); }); });
    log(`Show space duplicated from ${s.name}`); save(); render(); },
  delSpace: async (el) => { const p = P(); const s = p.spaces.find((x: any) => x.id === el.dataset.id); const n = p.tasks.filter((t: any) => t.spaceId === s.id).length; if (!(await confirmDlg('Delete show space', `Delete “${esc(s.name)}”? ${n} task(s) assigned to it become event-wide.`, 'Delete', true))) return; p.tasks.forEach((t: any) => { if (t.spaceId === s.id) t.spaceId = null; }); p.deliverables.forEach((d: any) => { if (d.spaceId === s.id) d.spaceId = null; }); p.issues.forEach((i: any) => { if (i.spaceId === s.id) i.spaceId = null; }); p.spaces = p.spaces.filter((x: any) => x !== s); log(`Show space deleted: ${s.name}`); save(); render(); },
  approveMs: async (el) => { const p = P(); const m = p.milestones.find((x: any) => x.id === el.dataset.id); if (m.techStatus !== 'Complete' && !(await confirmDlg('Technical work not complete', `Technical status for ${esc(m.name)} is “${esc(m.techStatus)}”. Record production approval anyway?`, 'Continue'))) return;
    const r = await dialog(`Record approval — ${m.id} ${m.name}`, `${fld('Approved by (authorized or designated person)', `<input name="by" required data-label="Name" value="${esc(p.executionModel === 'Producer-led' ? p.producer : p.projectManager)}">`)}${fld('Date', `<input type="date" name="at" value="${todayIn(p.timeZone)}" required data-label="Date">`)}${fld('Evidence or note', '<input name="note">')}`, 'Record approval'); if (!r) return;
    m.approval = { by: r.by, at: r.at, note: r.note }; m.history.push({ at: nowISO(), to: 'Approved', by: r.by, note: r.note }); log(`Milestone ${m.id} ${m.name} approved by ${r.by}`); save(); render(); },
  revokeMs: async (el) => { const p = P(); const m = p.milestones.find((x: any) => x.id === el.dataset.id); const r = await reasonDlg('Revoke approval', `Revoke production approval for ${esc(m.name)}?`); if (r === null) return; m.history.push({ at: nowISO(), to: 'Approval revoked', by: 'Local user', note: r }); m.approval = null; log(`Milestone ${m.id} approval revoked: ${r}`); save(); render(); },
  msTasks: (el) => { UI.f = { ms: el.dataset.id }; location.hash = 'checklist'; render(); },
  clearMs: () => { delete UI.f.ms; render(); },
  dEvent: (el) => deliverableEvent(el.dataset.id!, el.dataset.k!),
  editTask: (el) => editTask(el.dataset.id!), addTask: () => editTask(null),
  addSection: async () => { const p = P(); const r = await dialog('Add custom category', fld('Category name', '<input name="n" required data-label="Category name">'), 'Add'); if (!r) return; if (!p.customSections.includes(r.n.trim())) p.customSections.push(r.n.trim()); UI.f.sec = r.n.trim(); save(); editTask(null); },
  csvTasks: () => showExport(P().name + ' checklist', checklistCSV(P()), '.csv'),
  bulk: (el) => bulk(el.dataset.k!),
  raciF: (el) => { UI.raci = el.dataset.k; render(); },
  addIssue: () => editIssue(null), editIssue: (el) => editIssue(el.dataset.id!),
  print: () => { try { window.print(); } catch { toast('Printing is blocked in this viewer — open the app standalone to print.'); } },
  copyReport: () => copyText(($('#report') as HTMLElement).innerText),
  saveLists: () => { S.lists.businessTypes = ($('#lstBT') as HTMLTextAreaElement).value.split('\n').map(s => s.trim()).filter(Boolean); S.lists.opportunity = ($('#lstOA') as HTMLTextAreaElement).value.split('\n').map(s => s.trim()).filter(Boolean); save(); toast('Lists saved'); },
  srcImport: () => sourceImport(),
};

Object.assign(ACTIONS, REG_ACTIONS, PACK_ACTIONS, {
  aPerson: (el: HTMLElement) => { (UI.af ||= {}).person = el.dataset.k; location.hash = 'assignments'; render(); },
  drillP: (el: HTMLElement) => { const k = el.dataset.k; if (k === 'asg') { UI.af = { open: true }; location.hash = 'assignments'; } else if (k === 'draw') location.hash = 'deliverables'; else if (k === 'road') { UI.af = { st: 'Blocked' }; location.hash = 'assignments'; } render(); },
});
// ---------- event wiring ----------
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement; if (!el) { if (UI.nav && !(e.target as HTMLElement).closest('#nav')) { UI.nav = false; document.body.classList.remove('navOpen'); } return; }
  if (el.tagName === 'A' && el.dataset.act !== 'goRec') { /* allow hash nav + action */ }
  const f = ACTIONS[el.dataset.act!]; if (f) { if (el.tagName === 'BUTTON' || el.dataset.act === 'open' || el.dataset.act === 'msTasks') e.preventDefault(); f(el); }
});
document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.b) return bindField(el);
  if (el.dataset.rf && el.tagName === 'SELECT') { const [k, f] = el.dataset.rf.split(':'); ((UI.rf ||= {})[k] ||= {})[f] = el.value; render(); return; }
  const dmap: any = { dfDept: 'dept', dfVendor: 'vendor', dfSt: 'st', aPersonSel: 'person', aDept: 'dept', aSt: 'st' };
  if (dmap[el.id]) { const o = el.id.startsWith('df') ? (UI.df ||= {}) : (UI.af ||= {}); o[dmap[el.id]] = el.value; render(); return; }
  if (el.id === 'aOpen') { (UI.af ||= {}).open = el.checked; render(); return; }
  if (el.id === 'csF') { UI.csF = el.value; render(); return; }
  if (el.id === 'lgYear') { UI.lgYear = el.value; render(); return; }
  if (el.id === 'lyYear') { UI.lyYear = el.value; render(); return; }
  if (el.id === 'yoyYear') { UI.yoyYear = el.value; render(); return; }
  const a = el.dataset.actChange; const p = P();
  if (a === 'done') { const t = p.tasks.find((x: any) => x.id === el.dataset.id); changeStatus('t', t, el.checked ? 'Complete' : 'In Progress'); return; }
  if (a === 'sel') { el.checked ? UI.sel.add(el.dataset.id) : UI.sel.delete(el.dataset.id); render(); return; }
  if (a === 'selAll') { checklistRows(p).forEach((t: any) => el.checked ? UI.sel.add(t.id) : UI.sel.delete(t.id)); render(); return; }
  if (a === 'applic') { const d = p.deliverables.find((x: any) => x.id === el.dataset.id); if (el.value === '0') changeStatus('d', d, 'Not Applicable'); else { d.applicable = true; if (d.status === 'Not Applicable') d.status = 'Not Started'; d.history.push({ at: nowISO(), from: 'Not Applicable', to: d.status, by: 'Local user' }); save(); render(); } return; }
  const id = el.id;
  if (id === 'projSel') { S.activeId = el.value; UI.sel.clear(); UI.f = {}; UI.space = 'all'; save(); render(); return; }
  if (id === 'spaceSel') { UI.space = el.value; render(); return; }
  if (id === 'impFile' && el.files?.[0]) { readImportFile(el.files[0]); return; }
  const map: any = { clgroup: 'group', clst: 'st', cldept: 'dept', clsec: 'sec', dst: 'dst', issF: 'iss' };
  if (map[id]) { UI.f[map[id]] = el.value; render(); return; }
  const cks: any = { clcrit: 'crit', clover: 'over', clna: 'hideNA', cldone: 'hideDone' };
  if (cks[id]) { UI.f[cks[id]] = el.checked; render(); return; }
  if (id === 'projShow') { UI.projShow = el.value; render(); return; }
  if (id === 'repK') { UI.report = el.value; render(); return; }
  if (id === 'repT') { UI.reportTheme = el.value; render(); return; }
  if (id === 'repDone') { UI.rInclDone = el.checked; render(); return; }
});
document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  const q: any = { clq: 'q', dq: 'dq' };
  if (q[el.id]) { UI.f[q[el.id]] = el.value; render(); return; }
  if (el.id === 'projQ') { UI.projQ = el.value; render(); return; }
  if (el.dataset.rf && el.tagName === 'INPUT') { const [k, f] = el.dataset.rf.split(':'); ((UI.rf ||= {})[k] ||= {})[f] = el.value; render(); return; }
  if (el.id === 'dfOwner') { (UI.df ||= {}).owner = el.value; render(); return; }
  if (el.dataset.actInput === 'depFilter') { const v = el.value.toLowerCase(); el.parentElement!.querySelectorAll<HTMLElement>('[data-n]').forEach(l => l.style.display = l.dataset.n!.includes(v) ? '' : 'none'); }
});
function route() { const h = (location.hash || '#dashboard').slice(1); UI.view = h || 'dashboard'; UI.nav = false; render(); window.scrollTo?.(0, 0); if (UI.view === 'workflow' && UI.hlMs) { document.getElementById('ms-' + UI.hlMs)?.scrollIntoView({ block: 'center' }); } }
window.addEventListener('hashchange', route);
// pasting or dropping a file onto an import box reads the file, not its name
document.addEventListener('paste', (e: ClipboardEvent) => { const t = e.target as HTMLElement; if (t?.id !== 'impTxt') return; const f = e.clipboardData?.files?.[0]; if (f) { e.preventDefault(); readImportFile(f); } });
document.addEventListener('dragover', (e: DragEvent) => { if ((e.target as HTMLElement)?.id === 'impTxt') e.preventDefault(); });
document.addEventListener('drop', (e: DragEvent) => { const t = e.target as HTMLElement; if (t?.id !== 'impTxt') return; const f = e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); readImportFile(f); } });

(async function boot() {
  try { const c = (window as any).claude; if (c?.use) c.use('downloads').then((d: any) => { DL = d; }).catch(() => { }); } catch { }
  const saved = await Store.open();
  if (saved && Array.isArray(saved.projects)) { S.projects = saved.projects.map(migrate); S.activeId = saved.activeId; S.lists = saved.lists || S.lists; S.prefs = saved.prefs || {}; S.changesets = saved.changesets || []; S.templatePack = saved.templatePack || null; S.templatePackAt = saved.templatePackAt || ''; }
  if (!S.projects.length) { const d = demoProject(); S.projects.push(d); S.activeId = d.id; save(); }
  if (!S.projects.some((p: any) => p.id === S.activeId)) S.activeId = S.projects[0]?.id || null;
  route();
})();
