// TD PLAN v1.2 — private source template packs. A pack carries company source data (checklist, RACI, definitions)
// and lives only in the user's browser; the public application code ships interim templates only.
function activePack(): any { try { return (typeof S !== 'undefined' && S.templatePack) || null; } catch { return null; } }
function validatePack(k: any): string[] {
  const e: string[] = [];
  if (!k || k.kind !== 'TD-PLAN-TEMPLATE-PACK') return ['Not a TD PLAN source template pack (kind must be "TD-PLAN-TEMPLATE-PACK").'];
  if (!k.version) e.push('Pack has no version.');
  if (!Array.isArray(k.checklist) || !k.checklist.length) e.push('Pack has no checklist tasks.');
  (k.checklist || []).forEach((t: any, i: number) => { if (!t.section || !t.task) e.push(`Checklist entry ${i + 1} needs section and task.`); });
  if (k.raci && !Array.isArray(k.raci)) e.push('RACI must be a list.');
  (k.raci || []).forEach((r: any, i: number) => { ['producer', 'td', 'prodM', 'pm'].forEach(c => { if (r[c] && !['R', 'A', 'C', 'I'].includes(r[c])) e.push(`RACI row ${i + 1} has "${r[c]}" in ${c}; expected R, A, C or I.`); }); });
  return e.slice(0, 10);
}
function packTasks(k: any) {
  return k.checklist.map((x: any, i: number) => ({
    id: uid('t_'), ref: x.ref || 'CL-' + String(i + 1).padStart(3, '0'), sourceRow: x.row ?? null, origin: 'source', section: x.section, order: i + 1,
    name: x.task, status: 'Not Started', assignee: '', due: '', priority: 'Normal', critical: false, dept: DEPARTMENTS.includes(x.dept) ? x.dept : 'Production', spaceId: null,
    milestoneId: x.milestoneId || '', deliverableId: x.deliverableId || null, mirror: false, notes: '', file: '', deps: [], naReason: '', history: [],
  }));
}
function packRaci(k: any) {
  return (k.raci || []).map((r: any, i: number) => ({ id: 'RACI-' + String(i + 1).padStart(2, '0'), item: r.item, group: r.group || '', groupNote: r.groupNote || '', deliverableId: r.deliverableId || null, milestoneId: r.milestoneId || null,
    producer: r.producer || '', td: r.td || '', prodM: r.prodM || '', pm: r.pm || '', definition: r.definition || '', sourceRow: r.row ?? null, origin: 'source' }));
}
function applyPackDefs(p: any, k: any) {
  const defs = k.definitions || {}; let n = 0;
  p.deliverables.forEach((d: any) => { if (defs[d.id]) { d.definition = defs[d.id]; d.defOrigin = 'source'; n++; } if (!d.accountable && k.accountable?.[d.id]) d.accountable = k.accountable[d.id]; });
  p.milestones.forEach((m: any) => { if (defs[m.id]) { m.definition = defs[m.id]; m.defOrigin = k.guide?.milestones?.[m.id] ? 'Process Guide ' + (k.guide.version || '') : 'RACI workbook'; if (k.guide?.milestones?.[m.id]) m.steps = k.guide.milestones[m.id].steps; n++; } const r = (k.raci || []).find((x: any) => x.milestoneId === m.id); if (r && norm2(r.item) !== norm2(m.name)) m.sourceName = r.item; });
  return n;
}
const norm2 = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function packPreview(p: any, k: any) {
  const replace = p.tasks.filter((t: any) => t.origin !== 'custom'); const keep = p.tasks.length - replace.length;
  const touched = replace.filter((t: any) => t.status !== 'Not Started' || t.assignee || t.due || t.notes).length;
  return { replace: replace.length, keep, touched, add: k.checklist.length, raciFrom: p.raci.length, raciTo: (k.raci || []).length };
}
function applyPack(p: any, k: any) {
  const custom = p.tasks.filter((t: any) => t.origin === 'custom'); const keepIds = new Set(custom.map((t: any) => t.id));
  custom.forEach((t: any) => t.deps = t.deps.filter((d: string) => keepIds.has(d)));
  p.tasks = packTasks(k).concat(custom);
  if (k.raci?.length) p.raci = packRaci(k);
  const n = applyPackDefs(p, k); p.templateVersion = k.version;
  p.activity.unshift({ id: uid('a_'), at: nowISO(), text: `Source template pack ${k.version} applied: ${k.checklist.length} source tasks, ${p.raci.length} RACI rows, ${n} definitions; ${custom.length} custom tasks kept` });
}
function viewPackPanel() {
  const k = activePack(); const p = P();
  if (!k) return `<h3 class="mt">Source template pack</h3><p class="muted small">Not loaded. New projects use the interim template (proposed wording). Load the private pack built from your company source documents; it stays in this browser and is never part of the application code.</p><button class="btn sm gold" data-act="packLoad">Load source template pack</button>`;
  const secs = Array.from(new Set(k.checklist.map((x: any) => x.section))) as string[]; const c = (l: string) => (k.raci || []).filter((r: any) => r.td === l).length;
  const pv = p ? packPreview(p, k) : null;
  return `<h3 class="mt">Source template pack</h3><p><b>${esc(k.version)}</b> · loaded ${fmtDate(String(S.templatePackAt || '').slice(0, 10))}</p><ul class="small">${(k.sources || []).map((s: any) => `<li>${esc(s.type)} — ${esc(s.file)}</li>`).join('')}</ul>
    <p class="small">${k.checklist.length} checklist tasks in ${secs.length} sections · ${(k.raci || []).length} RACI rows (TD: ${c('R')} R, ${c('A')} A, ${c('C')} C, ${c('I')} I) · ${Object.keys(k.definitions || {}).length} definitions</p>
    <p class="muted small">New projects are created from this pack. ${esc(k.mappingNote || '')}</p>
    ${p ? `<p class="small">Current project uses template <b>${esc(p.templateVersion)}</b>.${pv!.touched ? ` <span class="warnTxt">${pv!.touched} of its template tasks have status, owner, date or notes that would be replaced.</span>` : ''}</p>` : ''}
    <div class="row wrap">${p && p.templateVersion !== k.version ? `<button class="btn sm gold" data-act="packApply">Apply to ${esc(p.name)}</button>` : ''}<button class="btn sm" data-act="packLoad">Load a different pack</button><button class="btn sm ghost danger" data-act="packRemove">Remove pack</button></div>`;
}
async function packLoad() {
  const r = await dialog('Load source template pack', `<p class="muted small">Choose the <code>.json</code> pack or paste it. It is stored in this browser only.</p><input type="file" id="impFile" accept=".json,application/json" aria-label="Choose file"><textarea name="json" id="impTxt" rows="6" placeholder="…or paste the file contents here (or drag the file onto this box)"></textarea>`, 'Load', false, true);
  if (!r) return; const it = importText(r); if (it.err) { await dialog('Nothing loaded', `<p>${esc(it.err)}</p>`, ''); return; }
  let k: any; try { k = JSON.parse(it.text!); } catch (e: any) { await dialog('Pack rejected', `<p>Not valid JSON.</p><p class="small muted">${esc(e.message)}</p>`, ''); return; }
  const errs = validatePack(k); if (errs.length) { await dialog('Pack rejected', `<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`, ''); return; }
  S.templatePack = k; S.templatePackAt = nowISO();
  if (k.guide) { if (!S.lists.businessTypes.length) S.lists.businessTypes = k.guide.businessTypes.map((x: any) => x.term); if (!S.lists.opportunity.length) S.lists.opportunity = k.guide.opportunity.map((x: any) => x.term); }
  save(); render(); toast(`Template pack ${k.version} loaded`);
}
async function packApply() {
  const p = P(); const k = activePack(); const pv = packPreview(p, k);
  const ok = await confirmDlg(`Apply source template to ${esc(p.name)}`, `<ul><li>Replace <b>${pv.replace}</b> template checklist tasks with <b>${pv.add}</b> source tasks${pv.touched ? ` — <b class="warnTxt">${pv.touched} of the replaced tasks have work recorded on them</b>` : ''}</li><li>Keep <b>${pv.keep}</b> custom tasks and assignments unchanged</li><li>RACI: ${pv.raciFrom} → ${pv.raciTo} rows</li><li>Fill deliverable and milestone definitions from the source</li></ul><p class="small muted">Deliverables, milestones, registers, issues and spaces are not changed otherwise. Export the project first if you want a copy of the current state.</p>`, 'Apply source template', pv.touched > 0);
  if (!ok) return; applyPack(p, k); save(); render(); toast('Source template applied');
}
const PACK_ACTIONS: Record<string, (el: HTMLElement) => any> = {
  packLoad: () => packLoad(), packApply: () => packApply(),
  packRemove: async () => { if (!(await confirmDlg('Remove template pack', 'New projects will use the interim template again. Existing projects keep the source tasks they already have.', 'Remove', true))) return; S.templatePack = null; save(); render(); },
};

// ---------- Production Process Guide (from the pack) ----------
const guide = () => activePack()?.guide || null;
function guideRouting(p: any) {
  const g = guide(); if (!g || !p.businessType || !p.opportunity) return null;
  const i = g.routing.businessTypes.indexOf(p.businessType); const row = g.routing.rows[p.opportunity];
  return i >= 0 && row ? row[i] : null;
}
function setupGuideNotes(p: any) {
  const g = guide(); if (!g) return '';
  const bt = g.businessTypes.find((x: any) => x.term === p.businessType), op = g.opportunity.find((x: any) => x.term === p.opportunity);
  const r = guideRouting(p); const model = r ? (r.owner === 'Producer' ? 'Producer-led' : r.owner === 'Project Management' ? 'Project Management-led' : '') : '';
  return `<div class="small">${bt ? `<p><b>${esc(bt.term)}:</b> ${esc(bt.guideline)}</p>` : ''}${op ? `<p><b>${esc(op.term)}:</b> ${esc(op.definition)}</p>` : ''}
    ${r ? `<p class="note">Process Guide routing for ${esc(p.opportunity)} × ${esc(p.businessType)}: typical execution owner <b>${esc(r.owner)}</b>; opportunity ownership ${esc(r.ownership)}.${model && model !== p.executionModel ? ` <b class="warnTxt">This project is set to ${esc(p.executionModel)}.</b> The guide notes routing may be modified based on review.` : model ? ' Matches this project\'s execution model.' : ' This owner is not one of the two execution models in the guide.'}</p>` : ''}</div>`;
}
const raciLine = (x: any) => x ? ['R', 'A', 'C', 'I'].map(l => `<span class="rc r${l}">${l}</span> ${esc((x[l] || []).join(', ') || '—')}`).join(' &nbsp; ') : '';
function workflowGuideCell(p: any, m: any) {
  const g = guide(); if (!g) return '';
  const gm = g.milestones[m.id]; const er = g.executionRaci[p.executionModel]?.[m.id]; const grid = g.executionGrid[p.executionModel]?.rows[m.id];
  const disc = g.discrepancies.filter((d: any) => d.model === p.executionModel && d.milestone === m.id);
  const gridTxt = grid ? Object.entries(grid).map(([r, l]) => `${esc(r)} ${esc(l)}`).join(' · ') : '';
  const sr = m.id === 'P3-3' ? `<div class="small mt"><b>Show Ready variants in the guide</b><ul>${g.showReady.map((v: any) => `<li><b>${esc(v.name)}</b> — ${esc(v.definition)} <span class="muted">Steps: ${esc(v.steps.join(', '))}</span></li>`).join('')}</ul></div>` : '';
  return `<details class="small gd"><summary>Process Guide · ${esc(p.executionModel)}${disc.length ? ` <span class="chip warn">${disc.length} source difference${disc.length > 1 ? 's' : ''}</span>` : ''}</summary>
    ${gm?.steps?.length ? `<p><b>Steps:</b> ${esc(gm.steps.join(' · '))}</p>` : ''}${er ? `<p><b>Milestone page RACI:</b> ${raciLine(er)}</p>` : '<p class="muted">No milestone page in the guide for this phase.</p>'}
    ${gridTxt ? `<p><b>RACI chart:</b> ${gridTxt}</p>` : ''}${disc.length ? `<ul class="warnTxt">${disc.map((d: any) => `<li>${esc(d.note)}</li>`).join('')}</ul>` : ''}${sr}</details>`;
}
function viewGuide() {
  const g = guide(); const k = activePack();
  if (!g) return pageHead('Process Reference', 'Production Process Guide reference.') + `<section class="panel empty"><p>Load the source template pack (Settings) to see roles, definitions, routing and RACI from the Production Process Guide.</p></section>`;
  const tab = UI.gtab || 'roles';
  const T = (k: string, l: string) => `<button class="btn sm ${tab === k ? 'gold' : 'ghost'}" data-act="gTab" data-k="${k}" aria-pressed="${tab === k}">${l}</button>`;
  let body = '';
  if (tab === 'roles') { let last = ''; body = `<table class="stack"><thead><tr><th>Role</th><th>Definition</th></tr></thead><tbody>${g.roles.map((r: any) => `${r.group !== last ? ((last = r.group), `<tr class="grp"><th colspan="2">${esc(r.group)} roles</th></tr>`) : ''}<tr><td class="strong">${esc(r.role)}</td><td>${esc(r.definition)}</td></tr>`).join('')}</tbody></table>`; }
  if (tab === 'glossary') body = `<table class="stack"><thead><tr><th>Term</th><th>Definition</th></tr></thead><tbody>${g.glossary.map((r: any) => `<tr><td class="strong">${esc(r.term)}</td><td>${esc(r.definition)}</td></tr>`).join('')}</tbody></table><h3 class="mt">RACI</h3><table class="stack"><tbody>${g.raciLegend.map((r: any) => `<tr><td><span class="rc r${esc(r.letter)}">${esc(r.letter)}</span> <b>${esc(r.term)}</b></td><td>${esc(r.definition)}</td><td class="muted">${esc(r.note)}</td></tr>`).join('')}</tbody></table>`;
  if (tab === 'routing') body = `<h3>Event categorization</h3><div class="scroll"><table class="mx"><thead><tr><th>Opportunity</th>${g.routing.businessTypes.map((b: string) => `<th>${esc(b)}</th>`).join('')}</tr></thead><tbody>${['Complex', 'High', 'Enhanced', 'Standard'].map(o => `<tr><th scope="row">${o}</th>${g.routing.rows[o].map((c: any) => `<td><b>${esc(c.owner)}</b><div class="small muted">${esc(c.ownership)}</div></td>`).join('')}</tr>`).join('')}</tbody></table></div><ul class="small muted">${g.routing.notes.map((n: string) => `<li>${esc(n)}</li>`).join('')}</ul>
    <h3 class="mt">Business type</h3><table><tbody>${g.businessTypes.map((x: any) => `<tr><td class="strong">${esc(x.term)}</td><td>${esc(x.guideline)}</td></tr>`).join('')}</tbody></table><h3 class="mt">Opportunity assessment</h3><table><tbody>${g.opportunity.map((x: any) => `<tr><td class="strong">${esc(x.term)}</td><td>${esc(x.definition)}</td></tr>`).join('')}</tbody></table>`;
  if (tab === 'raci') { const model = UI.gModel || 'Producer-led'; const eg = g.executionGrid[model];
    body = `<div class="row">${['Producer-led', 'Project Management-led'].map(m => `<button class="btn sm ${model === m ? 'gold' : 'ghost'}" data-act="gModel" data-k="${m}">${m === 'Producer-led' ? 'Event Production led' : 'Project Management led'}</button>`).join('')}</div>
    <div class="scroll mt"><table class="mx small"><thead><tr><th>Milestone</th>${eg.roles.map((r: string) => `<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${PHASES.flatMap(ph => ph.ms.map((n, i) => { const id = `${ph.id}-${i + 1}`; const row = eg.rows[id] || {}; const d = g.discrepancies.filter((x: any) => x.model === model && x.milestone === id).length;
      return `<tr><th scope="row">${esc(n)}${d ? ` <span class="chip warn" title="Differs from the milestone page">${d}</span>` : ''}</th>${eg.roles.map((r: string) => `<td>${row[r] ? `<span class="rc r${esc(row[r][0])}">${esc(row[r])}</span>` : ''}</td>`).join('')}</tr>`; })).join('')}</tbody></table></div>
    <h3 class="mt">Differences between the RACI chart and the milestone pages (${g.discrepancies.filter((x: any) => x.model === model).length})</h3><ul class="small">${g.discrepancies.filter((x: any) => x.model === model).map((x: any) => `<li><b>${esc(x.milestone)}</b> ${esc(p_msName(x.milestone))}: ${esc(x.note)}</li>`).join('')}</ul>`; }
  return pageHead('Process Reference', `Encore Production Process Guide ${esc(g.version)} · from the source template pack ${esc(k.version)}. Reference only — it does not change project records.`) +
    `<div class="panel"><div class="tools">${T('roles', 'Team roles')}${T('glossary', 'Definitions & RACI')}${T('routing', 'Event categorization')}${T('raci', 'Execution RACI charts')}</div>${body}</div>`;
}
const p_msName = (id: string) => { const [ph, n] = id.split('-'); const P_ = PHASES.find(x => x.id === ph); return P_ ? P_.ms[+n - 1] : id; };
Object.assign(PACK_ACTIONS, { gTab: (el: HTMLElement) => { UI.gtab = el.dataset.k; render(); }, gModel: (el: HTMLElement) => { UI.gModel = el.dataset.k; render(); } });
