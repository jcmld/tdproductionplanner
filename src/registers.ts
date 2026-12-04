// TD PLAN v1.1 — production registers (one generic engine), year-over-year comparison and the Import Center.
const ITEM_STATUS = ['Historical Reference','Preliminary','Pending Verification','In Progress','Awaiting Information','Submitted for Approval','Approved','Ordered','Complete','Blocked','Not Applicable'];
const APPROVAL = ['Not Assessed','Not Required','Required','Pending','Approved','Rejected'];
const PROCUREMENT = ['Not Started','Quote Requested','Quote Received','Procurement Approved','Ordered','Confirmed','Not Applicable'];
const AVAILABILITY = ['Unknown','Confirmed','Shortage','Not Applicable'];
const INSTALL = ['Not Started','In Progress','Installed','Verified','Not Applicable'];
const COMPLIANCE = ['Compliant','Accepted Exception','Pending Artist Review','Non-Compliant','Not Applicable'];
const DOC_CLASSES = ['Historical production information','Current production information','Vendor quotation','Equipment inventory','Labor inventory','Technical drawing','Artist rider','Production communication','Approved decision','Operating procedure','Pending requirement'];
const BASIS = ['Current','Historical'];
const QUOTE = ['None','Requested','Received','Accepted','Superseded'];
const PO = ['Not Required','Not Submitted','Submitted','Issued'];
const SCHED_TYPES = ['Load-in','Install','Rehearsal','Show','Strike','Meeting','Check','Crew call','Break','Security','Venue / hotel','Travel','Other'];
const LABOR_STATUS = ['Historical Reference','Preliminary','Requested','Confirmed','Short','Cancelled','Not Applicable'];
const PROTECTED: Record<string, (r: any) => boolean> = {
  elements: r => ['Approved','Ordered','Complete'].includes(r.status) || r.techApproval === 'Approved',
  rider: r => r.compliance === 'Accepted Exception' || r.compliance === 'Compliant',
  vendors: r => r.quoteStatus === 'Accepted' || r.poStatus === 'Issued',
  documents: r => r.classification === 'Approved decision',
  labor: r => r.status === 'Confirmed',
  schedule: r => r.locked === 'Locked',
  contacts: () => false,
};

type FieldDef = { k: string; l: string; t: 'text' | 'area' | 'sel' | 'date' | 'ref'; o?: string[]; ref?: string; w2?: boolean };
const REG: Record<string, { title: string; one: string; sub: string; fields: FieldDef[]; cols: string[]; status: string; search: string[] }> = {
  elements: { title: 'Scope & Equipment', one: 'item', sub: 'Production elements and equipment. Technical approval, procurement, availability, PO and installation are tracked as separate fields.', status: 'status',
    fields: [{ k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'name', l: 'Item', t: 'text' }, { k: 'qty', l: 'Quantity', t: 'text' }, { k: 'unit', l: 'Unit', t: 'text' }, { k: 'spec', l: 'Specification / dimensions', t: 'area', w2: true },
      { k: 'vendorId', l: 'Vendor', t: 'ref', ref: 'vendors' }, { k: 'owner', l: 'Owner', t: 'text' }, { k: 'basis', l: 'Basis', t: 'sel', o: BASIS }, { k: 'year', l: 'Production year', t: 'text' },
      { k: 'status', l: 'Status', t: 'sel', o: ITEM_STATUS }, { k: 'techApproval', l: 'Technical approval', t: 'sel', o: APPROVAL }, { k: 'procurement', l: 'Procurement', t: 'sel', o: PROCUREMENT },
      { k: 'availability', l: 'Equipment availability', t: 'sel', o: AVAILABILITY }, { k: 'po', l: 'PO number', t: 'text' }, { k: 'cost', l: 'Cost (extended price)', t: 'text' }, { k: 'installed', l: 'Installation', t: 'sel', o: INSTALL },
      { k: 'sourceDocId', l: 'Source document', t: 'ref', ref: 'documents' }, { k: 'sourceNote', l: 'Source reference', t: 'text' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['dept', 'name', 'qty', 'vendorId', 'status', 'techApproval', 'procurement', 'owner'], search: ['name', 'spec', 'notes', 'owner', 'sourceNote'] },
  vendors: { title: 'Vendors', one: 'vendor', sub: 'Suppliers, scope, quotations and purchase orders.', status: 'quoteStatus',
    fields: [{ k: 'name', l: 'Company', t: 'text' }, { k: 'contact', l: 'Contact', t: 'text' }, { k: 'dept', l: 'Primary department', t: 'sel', o: DEPARTMENTS }, { k: 'scope', l: 'Scope', t: 'area', w2: true },
      { k: 'phone', l: 'Phone', t: 'text' }, { k: 'email', l: 'Email', t: 'text' }, { k: 'quoteStatus', l: 'Quotation', t: 'sel', o: QUOTE }, { k: 'quoteRef', l: 'Quotation reference', t: 'text' },
      { k: 'poStatus', l: 'Purchase order', t: 'sel', o: PO }, { k: 'po', l: 'PO number', t: 'text' }, { k: 'owner', l: 'Internal owner', t: 'text' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['name', 'contact', 'dept', 'scope', 'quoteStatus', 'poStatus', 'owner'], search: ['name', 'contact', 'scope', 'notes', 'quoteRef'] },
  rider: { title: 'Rider & Exceptions', one: 'rider item', sub: 'Artist rider requirements, what is provided, and accepted exceptions. Venue, safety and engineering approvals stay separate from artist acceptance.', status: 'compliance',
    fields: [{ k: 'item', l: 'Rider item', t: 'text' }, { k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'requirement', l: 'Rider requirement', t: 'area' }, { k: 'provided', l: 'Provided / quoted', t: 'area' },
      { k: 'compliance', l: 'Compliance', t: 'sel', o: COMPLIANCE }, { k: 'acceptedBy', l: 'Accepted by', t: 'text' }, { k: 'acceptedDate', l: 'Acceptance date', t: 'date' },
      { k: 'venueApproval', l: 'Venue approval', t: 'sel', o: APPROVAL }, { k: 'safetyApproval', l: 'Safety approval', t: 'sel', o: APPROVAL }, { k: 'engineeringApproval', l: 'Engineering approval', t: 'sel', o: APPROVAL },
      { k: 'sourceDocId', l: 'Source document', t: 'ref', ref: 'documents' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['item', 'dept', 'requirement', 'provided', 'compliance', 'acceptedBy', 'venueApproval', 'engineeringApproval'], search: ['item', 'requirement', 'provided', 'notes', 'acceptedBy'] },
  labor: { title: 'Labor', one: 'labor call', sub: 'Labor by day and position: requested versus confirmed crew, hours, provider and call times. Historical calls stay as reference until copied to the current show.', status: 'status',
    fields: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'position', l: 'Position', t: 'text' }, { k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'qty', l: 'Requested qty', t: 'text' }, { k: 'confirmed', l: 'Confirmed qty', t: 'text' },
      { k: 'callTime', l: 'Call time', t: 'text' }, { k: 'reg', l: 'Reg hours', t: 'text' }, { k: 'ot', l: 'OT hours', t: 'text' }, { k: 'dt', l: 'DT hours', t: 'text' }, { k: 'rate', l: 'Rate', t: 'text' }, { k: 'cost', l: 'Cost (extended)', t: 'text' },
      { k: 'provider', l: 'Provider', t: 'text' }, { k: 'crewLead', l: 'Crew lead', t: 'text' }, { k: 'status', l: 'Status', t: 'sel', o: LABOR_STATUS }, { k: 'basis', l: 'Basis', t: 'sel', o: BASIS }, { k: 'year', l: 'Production year', t: 'text' },
      { k: 'owner', l: 'Owner', t: 'text' }, { k: 'sourceDocId', l: 'Source document', t: 'ref', ref: 'documents' }, { k: 'sourceNote', l: 'Source reference', t: 'text' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['date', 'position', 'dept', 'qty', 'confirmed', 'reg', 'ot', 'status'], search: ['position', 'provider', 'crewLead', 'notes', 'sourceNote'] },
  schedule: { title: 'Schedule', one: 'schedule item', sub: 'Production schedule in the venue time zone. Times stay as written in the source; blank times are shown as blank.', status: 'type',
    fields: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'start', l: 'Start', t: 'text' }, { k: 'end', l: 'End', t: 'text' }, { k: 'activity', l: 'Activity', t: 'text' }, { k: 'type', l: 'Type', t: 'sel', o: SCHED_TYPES },
      { k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'location', l: 'Location', t: 'text' }, { k: 'area', l: 'Area', t: 'text' }, { k: 'owner', l: 'Owner / by', t: 'text' }, { k: 'locked', l: 'Lock', t: 'sel', o: ['Movable', 'Locked'] },
      { k: 'basis', l: 'Basis', t: 'sel', o: BASIS }, { k: 'year', l: 'Production year', t: 'text' }, { k: 'sourceDocId', l: 'Source document', t: 'ref', ref: 'documents' }, { k: 'sourceNote', l: 'Source reference', t: 'text' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['date', 'start', 'end', 'activity', 'type', 'dept', 'owner'], search: ['activity', 'notes', 'owner', 'location'] },
  contacts: { title: 'Contacts', one: 'contact', sub: 'Production team, artist team, venue, vendors and client contacts in one place. Names are as written in the source; roles not stated are left blank.', status: 'group',
    fields: [{ k: 'name', l: 'Name', t: 'text' }, { k: 'company', l: 'Company', t: 'text' }, { k: 'role', l: 'Role', t: 'text' }, { k: 'group', l: 'Group', t: 'sel', o: ['Production team', 'Artist team', 'Client', 'Venue', 'Vendor', 'Labor', 'Emergency', 'Other'] },
      { k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'phone', l: 'Phone', t: 'text' }, { k: 'email', l: 'Email', t: 'text' }, { k: 'vendorId', l: 'Vendor record', t: 'ref', ref: 'vendors' }, { k: 'sourceDocId', l: 'Source document', t: 'ref', ref: 'documents' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['name', 'company', 'role', 'group', 'phone', 'email'], search: ['name', 'company', 'role', 'notes', 'email'] },
  documents: { title: 'Drawings & Documents', one: 'document', sub: 'Document register with classification and traceability. Original files stay where they are; the register links to them.', status: 'classification',
    fields: [{ k: 'title', l: 'Title', t: 'text' }, { k: 'docNo', l: 'Document number', t: 'text' }, { k: 'classification', l: 'Classification', t: 'sel', o: DOC_CLASSES }, { k: 'filename', l: 'Original filename', t: 'text' },
      { k: 'docDate', l: 'Document date', t: 'date' }, { k: 'revision', l: 'Revision', t: 'text' }, { k: 'year', l: 'Production year', t: 'text' }, { k: 'basis', l: 'Basis', t: 'sel', o: BASIS },
      { k: 'dept', l: 'Department', t: 'sel', o: DEPARTMENTS }, { k: 'source', l: 'Source', t: 'text' }, { k: 'received', l: 'File received', t: 'sel', o: ['Referenced — not received', 'Received'] }, { k: 'location', l: 'File location (link)', t: 'text' }, { k: 'notes', l: 'Notes', t: 'area', w2: true }],
    cols: ['docNo', 'title', 'classification', 'docDate', 'revision', 'dept', 'source', 'received'], search: ['title', 'docNo', 'filename', 'source', 'notes'] },
};
const LINKCOL: Record<string, string> = { elements: 'name', vendors: 'name', rider: 'item', documents: 'title', labor: 'position', schedule: 'activity', contacts: 'name' };
const REG_DEFAULTS: Record<string, any> = {
  elements: { dept: 'Production', name: '', qty: '', unit: '', spec: '', vendorId: '', owner: '', basis: 'Current', year: '', status: 'Preliminary', techApproval: 'Not Assessed', procurement: 'Not Started', availability: 'Unknown', po: '', cost: '', installed: 'Not Started', sourceDocId: '', sourceNote: '', notes: '' },
  vendors: { name: '', contact: '', dept: 'Production', scope: '', phone: '', email: '', quoteStatus: 'None', quoteRef: '', poStatus: 'Not Submitted', po: '', owner: '', notes: '' },
  rider: { item: '', dept: 'Production', requirement: '', provided: '', compliance: 'Pending Artist Review', acceptedBy: '', acceptedDate: '', venueApproval: 'Not Assessed', safetyApproval: 'Not Assessed', engineeringApproval: 'Not Assessed', sourceDocId: '', notes: '' },
  labor: { date: '', position: '', dept: 'Labor', qty: '', confirmed: '', callTime: '', reg: '', ot: '', dt: '', rate: '', cost: '', provider: '', crewLead: '', status: 'Preliminary', basis: 'Current', year: '', owner: '', sourceDocId: '', sourceNote: '', notes: '' },
  schedule: { date: '', start: '', end: '', activity: '', type: 'Other', dept: 'Production', location: '', area: '', owner: '', locked: 'Movable', basis: 'Current', year: '', sourceDocId: '', sourceNote: '', notes: '' },
  contacts: { name: '', company: '', role: '', group: 'Other', dept: 'Production', phone: '', email: '', vendorId: '', sourceDocId: '', notes: '' },
  documents: { title: '', docNo: '', classification: 'Current production information', filename: '', docDate: '', revision: '', year: '', basis: 'Current', dept: 'Production', source: '', received: 'Referenced — not received', location: '', notes: '' },
};
const regChip = (v: string) => { const c = ({ 'Approved': 'ok', 'Complete': 'ok', 'Compliant': 'ok', 'Accepted Exception': 'prog', 'Accepted': 'ok', 'Issued': 'ok', 'Confirmed': 'ok', 'Verified': 'ok', 'Installed': 'ok', 'Ordered': 'prog', 'Blocked': 'bad', 'Rejected': 'bad', 'Non-Compliant': 'bad', 'Shortage': 'bad', 'Required': 'warn', 'Pending': 'warn', 'Pending Verification': 'warn', 'Awaiting Information': 'warn', 'Submitted for Approval': 'warn', 'Pending Artist Review': 'warn', 'Requested': 'warn', 'Not Submitted': 'warn', 'Referenced — not received': 'warn', 'Short': 'bad', 'Cancelled': 'na', 'Historical Reference': 'na', 'Not Applicable': 'na', 'Not Required': 'na' } as any)[v] || 'neu'; return `<span class="chip ${c}">${esc(v || '—')}</span>`; };
function ensureRegs(p: any) { ['elements', 'vendors', 'rider', 'documents', 'labor', 'schedule', 'contacts'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; }); if (p.artist === undefined) p.artist = ''; if (p.phaseLabel === undefined) p.phaseLabel = ''; return p; }
const refName = (p: any, reg: string, id: string) => { if (!id) return ''; const r = (p[reg] || []).find((x: any) => x.id === id); return r ? (r.name || r.title || r.item) : '(missing)'; };
function cellVal(p: any, key: string, f: FieldDef | undefined, r: any) {
  const v = r[key]; if (!f) return esc(v);
  if (f.t === 'ref') return esc(refName(p, f.ref!, v) || '—');
  if (f.t === 'sel' && (f.o === ITEM_STATUS || f.o === APPROVAL || f.o === PROCUREMENT || f.o === COMPLIANCE || f.o === QUOTE || f.o === PO || f.k === 'received' || f.o === AVAILABILITY || f.o === INSTALL || f.o === LABOR_STATUS)) return regChip(v);
  if (f.o === SCHED_TYPES) return `<span class="chip ${({ Show: 'ok', Rehearsal: 'prog', 'Load-in': 'warn', Strike: 'warn' } as any)[v] || 'neu'}">${esc(v)}</span>`;
  if (f.t === 'date') return `<span class="nw">${fmtDate(v)}</span>`;
  if (f.t === 'area') return `<span class="small">${esc(String(v || '').slice(0, 140))}${String(v || '').length > 140 ? '…' : ''}</span>`;
  return esc(v || '—');
}

// ---------- generic register view ----------
function viewRegister(key: string) {
  const p = ensureRegs(P()); const d = REG[key]; const F = (UI.rf ||= {})[key] ||= {}; const q = (F.q || '').toLowerCase();
  const fd = (k: string) => d.fields.find(f => f.k === k);
  const has = (k: string) => !!fd(k);
  const list = p[key].filter((r: any) => (!q || d.search.some(k => String(r[k] || '').toLowerCase().includes(q))) && (!F.dept || r.dept === F.dept) && (!F.vendor || r.vendorId === F.vendor) && (!F.owner || String(r.owner || r.acceptedBy || '').toLowerCase().includes(F.owner.toLowerCase())) && (!F.status || r[d.status] === F.status) && (!F.basis || r.basis === F.basis));
  const statusOpts = fd(d.status)!.o!;
  if (key === 'labor') { const lt = UI.ltab || 'reg'; const T = (k: string, l: string) => `<button class="btn sm ${lt === k ? 'gold' : 'ghost'}" data-act="lTab" data-k="${k}">${l}</button>`;
    const tabsL = `<div class="row">${T('reg', 'Register')}${T('grid', 'Crew grid')}${T('yoy', 'Year-over-year')}</div>`;
    if (lt === 'grid') return pageHead(d.title, d.sub) + tabsL + viewCrewGrid(p);
    if (lt === 'yoy') return pageHead(d.title, d.sub) + tabsL + viewLaborYoY(p);
    UI._tabsL = tabsL; } else UI._tabsL = '';
  if (key === 'schedule') { const st = UI.stab || 'day'; const T = (k: string, l: string) => `<button class="btn sm ${st === k ? 'gold' : 'ghost'}" data-act="sTab" data-k="${k}">${l}</button>`;
    UI._tabsS = `<div class="row">${T('day', 'By day')}${T('reg', 'Register')}<button class="btn sm ghost" data-act="icsExport">Export calendar (.ics)</button></div>`;
    if (st === 'day') return pageHead(d.title, d.sub, `<button class="btn gold" data-act="regAdd" data-k="schedule">Add schedule item</button>`) + UI._tabsS + viewScheduleDays(p); }
  const tabs = key === 'schedule' ? UI._tabsS : key === 'labor' ? UI._tabsL : key === 'elements' ? `<div class="row"><button class="btn sm ${UI.yoy ? 'ghost' : 'gold'}" data-act="yoy" data-k="0">Register</button><button class="btn sm ${UI.yoy ? 'gold' : 'ghost'}" data-act="yoy" data-k="1">Year-over-year comparison</button></div>` : '';
  if (key === 'elements' && UI.yoy) return pageHead(d.title, d.sub) + tabs + viewYoY(p);
  return pageHead(d.title, d.sub, `<button class="btn gold" data-act="regAdd" data-k="${key}">Add ${esc(d.one)}</button><button class="btn ghost" data-act="regCsv" data-k="${key}">Export CSV</button>`) + tabs +
    `<div class="panel"><div class="tools wrap"><input type="search" id="rq-${key}" data-rf="${key}:q" placeholder="Search" value="${esc(F.q || '')}" aria-label="Search ${esc(d.title)}">
    ${has('dept') ? `<select data-rf="${key}:dept" aria-label="Department">${opts(DEPARTMENTS, F.dept || '', 'All departments')}</select>` : ''}
    ${has('vendorId') ? `<select data-rf="${key}:vendor" aria-label="Vendor">${optsKV(p.vendors.map((v: any) => [v.id, v.name]), F.vendor || '', 'All vendors')}</select>` : ''}
    ${has('basis') ? `<select data-rf="${key}:basis" aria-label="Basis">${opts(BASIS, F.basis || '', 'Current and historical')}</select>` : ''}
    <select data-rf="${key}:status" aria-label="Status">${opts(statusOpts, F.status || '', 'All ' + fd(d.status)!.l.toLowerCase())}</select>
    ${has('owner') || has('acceptedBy') ? `<input type="search" id="ro-${key}" data-rf="${key}:owner" placeholder="Owner" value="${esc(F.owner || '')}" aria-label="Owner" style="max-width:160px">` : ''}<span class="muted">${list.length} of ${p[key].length}</span></div>
    <table class="stack"><thead><tr>${d.cols.map(c => `<th>${esc(fd(c)!.l)}</th>`).join('')}<th></th></tr></thead><tbody>${list.map((r: any) => `<tr>${d.cols.map((c, i) => `<td>${c === LINKCOL[key] ? `<button class="lnk" data-act="regEdit" data-k="${key}" data-id="${esc(r.id)}">${cellVal(p, c, fd(c), r)}</button>` : cellVal(p, c, fd(c), r)}${c === LINKCOL[key] && PROTECTED[key](r) ? ' <span class="chip ok" title="Approved or accepted — changes require a reason">locked</span>' : ''}${c === LINKCOL[key] && r.basis === 'Historical' ? ' <span class="chip na">historical</span>' : ''}</td>`).join('')}
      <td class="acts">${r.basis === 'Historical' ? `<button class="btn sm ghost" data-act="promote" data-k="${key}" data-id="${esc(r.id)}">Copy to current</button>` : ''}<button class="btn sm ghost" data-act="regEdit" data-k="${key}" data-id="${esc(r.id)}">Edit</button></td></tr>`).join('') || `<tr><td colspan="${d.cols.length + 1}" class="muted">No records${p[key].length ? ' match these filters' : ' yet — add one, or bring records in through the Import Center'}.</td></tr>`}</tbody></table></div>`;
}
function regForm(p: any, key: string, r: any) {
  return `<div class="fg">${REG[key].fields.map(f => fld(f.l, f.t === 'sel' ? `<select name="${f.k}">${opts(f.o!, r[f.k])}</select>` : f.t === 'ref' ? `<select name="${f.k}">${optsKV(p[f.ref!].map((x: any) => [x.id, x.name || x.title || x.item]), r[f.k] || '', 'None')}</select>` : f.t === 'area' ? `<textarea name="${f.k}" rows="2">${esc(r[f.k])}</textarea>` : `<input name="${f.k}" type="${f.t === 'date' ? 'date' : 'text'}" value="${esc(r[f.k])}"${f.k === 'name' || f.k === 'title' || f.k === 'item' ? ' required data-label="' + esc(f.l) + '"' : ''}>`, f.w2 ? 'w2' : '')).join('')}</div>`;
}
async function regEdit(key: string, id: string | null) {
  const p = ensureRegs(P()); const d = REG[key]; const isNew = !id;
  const r = isNew ? { id: uid(key.slice(0, 2) + '_'), ...clone(REG_DEFAULTS[key]), year: key === 'elements' || key === 'documents' ? (p.showStart || '').slice(0, 4) : '', history: [] } : p[key].find((x: any) => x.id === id);
  if (!r) return;
  const locked = !isNew && PROTECTED[key](r);
  const hist = !isNew ? `<details><summary>Change history (${r.history.length})</summary><ul class="hist">${r.history.slice().reverse().map((h: any) => `<li>${fmtDate(String(h.at).slice(0, 10))} · ${esc(h.note)}</li>`).join('') || '<li>None</li>'}</ul></details>` : '';
  const res = await dialog(isNew ? `Add ${d.one}` : `Edit ${d.one}`, (locked ? '<p class="note">This record is approved or accepted. Any change requires a reason and is kept in its history.</p>' : '') + regForm(p, key, r) + hist +
    (!isNew ? `<p class="row"><button type="button" class="btn sm danger ghost" data-act="regDel" data-k="${key}" data-id="${esc(r.id)}">Delete ${esc(d.one)}</button></p>` : ''), isNew ? 'Add' : 'Save', false, true);
  if (!res) return;
  const changed = d.fields.filter(f => String(res[f.k] ?? '') !== String(r[f.k] ?? '')).map(f => `${f.l}: “${r[f.k] ?? ''}” → “${res[f.k]}”`);
  if (!isNew && !changed.length) return;
  let reason = '';
  if (locked) { const why = await reasonDlg('Change approved record', `Changes:<ul>${changed.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`); if (why === null) return; reason = ' — reason: ' + why; }
  d.fields.forEach(f => r[f.k] = res[f.k]);
  r.history.push({ at: nowISO(), note: isNew ? 'Created manually' : changed.join('; ') + reason });
  if (isNew) p[key].push(r);
  log(`${d.title}: ${isNew ? 'added' : 'updated'} ${r.name || r.title || r.item}${reason}`); save(); render();
}
function regCsv(p: any, key: string) {
  const d = REG[key]; const q = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [d.fields.map(f => q(f.l)).join(',')].concat(p[key].map((r: any) => d.fields.map(f => q(f.t === 'ref' ? refName(p, f.ref!, r[f.k]) : r[f.k])).join(','))).join('\n');
}

// ---------- labor: crew grid and year-over-year ----------
const num = (v: any) => { const n = parseFloat(String(v ?? '').replace(/[$,]/g, '')); return isNaN(n) ? 0 : n; };
const laborYears = (p: any) => Array.from(new Set(p.labor.map((l: any) => (l.basis === 'Historical' ? 'Historical ' : 'Current ') + (l.year || '')))).sort() as string[];
function viewCrewGrid(p: any) {
  const ys = laborYears(p); const sel = ys.includes(UI.lgYear) ? UI.lgYear : (ys.find(y => y.startsWith('Current')) || ys[0] || '');
  const rows = p.labor.filter((l: any) => ((l.basis === 'Historical' ? 'Historical ' : 'Current ') + (l.year || '')) === sel);
  if (!rows.length) return `<div class="panel"><p class="muted">No labor calls yet. Bring them in through the Import Center or add them on the Register tab.</p></div>`;
  const dates = Array.from(new Set(rows.map((r: any) => r.date))).sort() as string[];
  const key = (r: any) => r.dept + '|' + r.position;
  const pos = Array.from(new Set(rows.map(key))).sort() as string[];
  const cell: Record<string, number> = {}; rows.forEach((r: any) => { const k = key(r) + '|' + r.date; cell[k] = (cell[k] || 0) + num(r.qty); });
  const dayTot = (d: string) => rows.filter((r: any) => r.date === d).reduce((a: number, r: any) => a + num(r.qty), 0);
  const hrs = rows.reduce((a: number, r: any) => a + num(r.qty) * (num(r.reg) + num(r.ot) + num(r.dt)), 0); const cost = rows.reduce((a: number, r: any) => a + num(r.cost), 0);
  const peak = Math.max(...dates.map(dayTot)); const mmdd = (d: string) => d.slice(5).replace('-', '/');
  let lastD = '';
  return `<div class="panel"><div class="tools wrap"><select id="lgYear" aria-label="Year">${opts(ys, sel)}</select><span class="chip neu">${dates.length} days</span><span class="chip neu">${rows.reduce((a: number, r: any) => a + num(r.qty), 0)} crew-days</span><span class="chip neu">Peak ${peak} on ${dates.filter(d => dayTot(d) === peak).map(mmdd).join(', ')}</span><span class="chip neu">${Math.round(hrs).toLocaleString()} labor hours</span>${cost ? `<span class="chip neu">$${Math.round(cost).toLocaleString()}</span>` : ''}</div>
    <div class="scroll"><table class="mx small grid"><thead><tr><th>Position</th>${dates.map(d => `<th>${mmdd(d)}</th>`).join('')}<th>Crew-days</th></tr></thead><tbody>${pos.map(k => { const [dep, ps] = k.split('|'); const tot = dates.reduce((a, d) => a + (cell[k + '|' + d] || 0), 0);
      return `${dep !== lastD ? ((lastD = dep), `<tr class="grp"><th colspan="${dates.length + 2}">${esc(dep)}</th></tr>`) : ''}<tr><th scope="row">${esc(ps)}</th>${dates.map(d => `<td>${cell[k + '|' + d] || ''}</td>`).join('')}<td><b>${tot}</b></td></tr>`; }).join('')}
      <tr class="tot"><th>Total heads</th>${dates.map(d => `<td><b>${dayTot(d)}</b></td>`).join('')}<td><b>${rows.reduce((a: number, r: any) => a + num(r.qty), 0)}</b></td></tr></tbody></table></div>
    <p class="muted small">Requested heads per day. Departments for historical positions are application proposals from the position title.</p></div>`;
}
function viewLaborYoY(p: any) {
  const hy = Array.from(new Set(p.labor.filter((l: any) => l.basis === 'Historical').map((l: any) => l.year))).sort() as string[];
  const year = hy.includes(UI.lyYear) ? UI.lyYear : hy[hy.length - 1];
  const agg = (list: any[]) => { const m: Record<string, any> = {}; list.forEach(r => { const k = r.dept + '|' + r.position; const x = m[k] ||= { dept: r.dept, position: r.position, days: {}, crewDays: 0, hours: 0, cost: 0 }; x.days[r.date] = (x.days[r.date] || 0) + num(r.qty); x.crewDays += num(r.qty); x.hours += num(r.qty) * (num(r.reg) + num(r.ot) + num(r.dt)); x.cost += num(r.cost); }); Object.values(m).forEach((x: any) => x.peak = Math.max(...Object.values(x.days) as number[])); return m; };
  const H = agg(p.labor.filter((l: any) => l.basis === 'Historical' && l.year === year)), C = agg(p.labor.filter((l: any) => l.basis !== 'Historical'));
  const keys = Array.from(new Set([...Object.keys(H), ...Object.keys(C)])).sort();
  if (!keys.length) return `<div class="panel"><p class="muted">No labor to compare yet.</p></div>`;
  const tot = (m: any, f: string) => Object.values(m).reduce((a: number, x: any) => a + x[f], 0) as number;
  return `<div class="panel"><div class="tools wrap"><label class="ck">Historical year <select id="lyYear">${opts(hy, year)}</select></label><span class="muted">Compared with current labor calls (${tot(C, 'crewDays')} crew-days).</span></div>
    <table class="stack"><thead><tr><th>Department</th><th>Position</th><th>${esc(year)} peak</th><th>${esc(year)} crew-days</th><th>${esc(year)} hours</th><th>${esc(year)} cost</th><th>Current peak</th><th>Current crew-days</th><th>Result</th></tr></thead><tbody>${keys.map(k => { const h = H[k], c = C[k];
      const v = !h ? 'Added' : !c ? 'Not in current year' : h.peak !== c.peak ? 'Peak changed' : 'Unchanged';
      return `<tr><td>${esc((h || c).dept)}</td><td>${esc((h || c).position)}</td><td class="r">${h ? h.peak : '—'}</td><td class="r">${h ? h.crewDays : '—'}</td><td class="r">${h ? Math.round(h.hours) : '—'}</td><td class="r">${h && h.cost ? '$' + Math.round(h.cost).toLocaleString() : '—'}</td><td class="r">${c ? c.peak : '—'}</td><td class="r">${c ? c.crewDays : '—'}</td><td>${regChip(v)}</td></tr>`; }).join('')}
      <tr class="tot"><td colspan="3"><b>Total</b></td><td class="r"><b>${tot(H, 'crewDays')}</b></td><td class="r"><b>${Math.round(tot(H, 'hours')).toLocaleString()}</b></td><td class="r"><b>$${Math.round(tot(H, 'cost')).toLocaleString()}</b></td><td></td><td class="r"><b>${tot(C, 'crewDays')}</b></td><td></td></tr></tbody></table>
    <p class="muted small">To build this year's labor plan from last year, filter the Register tab by Basis = Historical and use Copy to current on the calls you want, or ask for a labor package in a change set.</p></div>`;
}

// ---------- schedule: by day and ICS ----------
const t24 = (s: string) => { const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i); if (!m) return ''; let h = +m[1]; if (m[3]) { const pm = m[3].toUpperCase() === 'PM'; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; } return String(h).padStart(2, '0') + ':' + m[2]; };
const srcRow = (r: any) => { const m = String(r.sourceNote || '').match(/Row (\d+)/); return m ? +m[1] : 1e9; };
function viewScheduleDays(p: any) {
  const rows = p.schedule.filter((s: any) => s.basis !== 'Historical').slice().sort((a: any, b: any) => a.date.localeCompare(b.date) || (srcRow(a) - srcRow(b)) || (t24(a.start) || '99').localeCompare(t24(b.start) || '99'));
  if (!rows.length) return `<div class="panel"><p class="muted">No schedule yet. Bring a schedule in through the Import Center or add items here.</p></div>`;
  const days = Array.from(new Set(rows.map((r: any) => r.date))) as string[]; const today = todayIn(p.timeZone);
  const span = days.length ? daysBetween(days[0], days[days.length - 1])! + 1 : 0; const gaps = [] as string[];
  for (let i = 1; i < days.length; i++) { const g = daysBetween(days[i - 1], days[i])!; if (g > 1) gaps.push(`${fmtDate(addDays(days[i - 1], 1))} – ${fmtDate(addDays(days[i], -1))}`); }
  const wd = (d: string) => new Date(dayNum(d) * 864e5).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return `<div class="panel"><div class="row wrap"><span class="chip neu">${days.length} scheduled days across ${span}</span>${gaps.map(g => `<span class="chip warn">No activity ${g}</span>`).join('')}<span class="chip neu">${rows.filter((r: any) => !r.start).length} items without a time</span></div><p class="muted small">Items keep the running order of the source schedule; untimed items sit where the source puts them.</p></div>` +
    days.map(d => { const list = rows.filter((r: any) => r.date === d);
      return `<section class="panel day${d === today ? ' hl' : ''}"><h3>${esc(wd(d))}, ${fmtDate(d)} ${d < today ? '<span class="chip na">past</span>' : d === today ? '<span class="chip ok">today</span>' : `<span class="muted small">in ${daysBetween(today, d)} days</span>`}</h3>
      <ul class="sched">${list.map((r: any) => `<li class="${['Break', 'Security'].includes(r.type) ? 'dim' : ''}"><span class="tm">${esc(t24(r.start) || r.start || '—')}${r.end ? '–' + esc(t24(r.end) || r.end) : ''}</span><span><button class="lnk" data-act="regEdit" data-k="schedule" data-id="${esc(r.id)}">${esc(r.activity)}</button>${r.owner ? ` <span class="muted small">· ${esc(r.owner)}</span>` : ''}${r.notes ? `<div class="small muted">${esc(r.notes)}</div>` : ''}</span><span>${cellVal(p, 'type', REG.schedule.fields.find(f => f.k === 'type'), r)}</span></li>`).join('')}</ul></section>`; }).join('');
}
function scheduleICS(p: any) {
  const esc2 = (s: string) => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const dt = (d: string, t: string) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TD PLAN//Production Schedule//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc2(p.name)}`, `X-WR-TIMEZONE:${p.timeZone}`];
  p.schedule.filter((s: any) => s.basis !== 'Historical' && s.date && !['Break', 'Security'].includes(s.type)).forEach((s: any) => {
    const st = t24(s.start), en = t24(s.end);
    L.push('BEGIN:VEVENT', `UID:${s.id}@tdplan`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`);
    if (st) { L.push(`DTSTART;TZID=${p.timeZone}:${dt(s.date, st)}`); L.push(`DTEND;TZID=${p.timeZone}:${dt(s.date, en && en > st ? en : st)}`); }
    else { L.push(`DTSTART;VALUE=DATE:${s.date.replace(/-/g, '')}`); }
    L.push(`SUMMARY:${esc2(s.activity)}`, `LOCATION:${esc2(s.location)}`, `DESCRIPTION:${esc2([s.type, s.owner, s.notes].filter(Boolean).join(' · '))}`, 'END:VEVENT');
  });
  L.push('END:VCALENDAR'); return L.join('\r\n');
}

// ---------- year-over-year ----------
function viewYoY(p: any) {
  const norm = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const hyears = Array.from(new Set(p.elements.filter((e: any) => e.basis === 'Historical').map((e: any) => e.year || '?'))).sort() as string[]; const yy = hyears.includes(UI.yoyYear) ? UI.yoyYear : hyears[hyears.length - 1];
  const hist = p.elements.filter((e: any) => e.basis === 'Historical' && (e.year || '?') === yy), cur = p.elements.filter((e: any) => e.basis !== 'Historical');
  const rows: any[] = []; const used = new Set<string>();
  const dupes = new Set<string>(); const seen = new Map<string, number>();
  cur.forEach((e: any) => { const k = e.dept + '|' + norm(e.name); seen.set(k, (seen.get(k) || 0) + 1); if (seen.get(k)! > 1) dupes.add(k); });
  cur.forEach((c: any) => { const h = hist.find((x: any) => !used.has(x.id) && x.dept === c.dept && norm(x.name) === norm(c.name)); if (h) used.add(h.id);
    const v = !h ? 'Added' : String(h.qty) !== String(c.qty) ? 'Quantity changed' : (h.vendorId !== c.vendorId ? 'Vendor changed' : 'Unchanged');
    rows.push({ dept: c.dept, name: c.name, h, c, v: dupes.has(c.dept + '|' + norm(c.name)) ? v + ' · duplicate' : v }); });
  hist.filter((h: any) => !used.has(h.id)).forEach((h: any) => rows.push({ dept: h.dept, name: h.name, h, c: null, v: 'Not in current year' }));
  rows.sort((a, b) => a.dept.localeCompare(b.dept) || a.name.localeCompare(b.name));
  const unverified = cur.filter((c: any) => ['Preliminary', 'Pending Verification', 'Awaiting Information'].includes(c.status)).length;
  const cnt = (v: string) => rows.filter(r => r.v.startsWith(v)).length;
  const hc = hist.reduce((a: number, e: any) => a + num(e.cost), 0);
  return `<div class="panel">${hyears.length ? `<div class="tools"><label class="ck">Historical year <select id="yoyYear">${opts(hyears, yy)}</select></label>${hc ? `<span class="chip neu">Historical cost recorded: $${Math.round(hc).toLocaleString()}</span>` : ''}</div>` : ''}<p class="sub">Matches current and historical items by department and item name. Possible substitutions show as one removal plus one addition in the same department — review them together. Costs are compared once the cost fields arrive with vendor quotations.</p>
    <div class="row wrap"><span class="chip prog">Added ${cnt('Added')}</span><span class="chip warn">Not in current year ${cnt('Not in current')}</span><span class="chip warn">Quantity changed ${cnt('Quantity')}</span><span class="chip neu">Vendor changed ${cnt('Vendor')}</span><span class="chip bad">Duplicates ${rows.filter(r => r.v.includes('duplicate')).length}</span><span class="chip warn">Unverified current items ${unverified}</span></div>
    ${!hist.length ? '<p class="note">No historical items yet. Last year\'s documents come in through the Import Center as Historical; they never become current until you copy them.</p>' : ''}
    <table class="stack mt"><thead><tr><th>Department</th><th>Item</th><th>Historical qty</th><th>Current qty</th><th>Vendor (hist → current)</th><th>Result</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.dept)}</td><td>${esc(r.name)}</td><td>${esc(r.h ? r.h.qty || '—' : '—')}</td><td>${esc(r.c ? r.c.qty || '—' : '—')}</td><td class="small">${esc(r.h ? refName(p, 'vendors', r.h.vendorId) || '—' : '—')} → ${esc(r.c ? refName(p, 'vendors', r.c.vendorId) || '—' : '—')}</td><td>${regChip(r.v)}</td><td>${r.h && !r.c ? `<button class="btn sm ghost" data-act="promote" data-k="elements" data-id="${esc(r.h.id)}">Copy to current</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No items to compare.</td></tr>'}</tbody></table>
    <p class="muted small">Department-level copy: filter the register by department and Basis = Historical, then use Copy to current on each item, or ask for a department package in a change set.</p></div>`;
}
async function promote(key: string, id: string) {
  const p = P(); const h = p[key].find((x: any) => x.id === id);
  if (!(await confirmDlg('Copy to current year', `Copy “${esc(h.name || h.title || h.item)}” into the current production as <b>Preliminary</b> (unverified, not approved, not ordered)? The historical record stays unchanged.`, 'Copy'))) return;
  const c = clone(h); c.id = uid(key.slice(0, 2) + '_'); c.basis = 'Current'; c.year = (p.showStart || '').slice(0, 4); c.promotedFrom = h.id;
  if (key === 'labor') Object.assign(c, { status: 'Preliminary', confirmed: '', date: '', cost: '', notes: (c.notes ? c.notes + ' ' : '') + `[From ${h.year || 'prior'} call on ${h.date}; set this year's date]` });
  if (key === 'elements') Object.assign(c, { status: 'Preliminary', techApproval: 'Not Assessed', procurement: 'Not Started', availability: 'Unknown', po: '', installed: 'Not Started' });
  c.history = [{ at: nowISO(), note: `Copied from historical record (${h.year || 'prior year'}) as preliminary planning information` }];
  p[key].push(c); log(`Promoted historical ${key} item to current: ${c.name || c.title}`); save(); render(); toast('Copied as Preliminary');
}

// ---------- Import Center: change-set staging and review ----------
// A change set is {kind:'TD-PLAN-CHANGESET', id, title, target:{projectId?|newProject:true}, source:{...}, proposals:[{pid, entity, op, key?, match?, data, summary, source}]}
const ENTITY_LABEL: any = { contact: 'Contact', milestone: 'Milestone', schedule: 'Schedule item', labor: 'Labor call', project: 'Project', space: 'Show space', vendor: 'Vendor', element: 'Scope & equipment', rider: 'Rider item', document: 'Document', task: 'Assignment / task', deliverable: 'TD deliverable', issue: 'Issue / risk' };
const ENTITY_REG: any = { vendor: 'vendors', element: 'elements', rider: 'rider', document: 'documents', labor: 'labor', schedule: 'schedule', contact: 'contacts' };
function validateChangeset(cs: any): string[] {
  const e: string[] = [];
  if (!cs || cs.kind !== 'TD-PLAN-CHANGESET') return ['Not a TD PLAN change set (kind must be "TD-PLAN-CHANGESET").'];
  if (!cs.id || !cs.title) e.push('Change set needs an id and a title.');
  if (!Array.isArray(cs.proposals) || !cs.proposals.length) e.push('Change set has no proposals.');
  (cs.proposals || []).forEach((x: any, i: number) => { if (!ENTITY_LABEL[x.entity]) e.push(`Proposal ${i + 1}: unknown entity "${x.entity}".`); if (!['create', 'update'].includes(x.op)) e.push(`Proposal ${i + 1}: op must be create or update.`); if (!x.data || typeof x.data !== 'object') e.push(`Proposal ${i + 1}: missing data.`); });
  return e.slice(0, 10);
}
function csProject(cs: any) { return S.projects.find((p: any) => p.id === cs.projectId) || null; }
function findTarget(p: any, x: any) {
  if (!p || x.op !== 'update') return null;
  if (x.entity === 'deliverable') return p.deliverables.find((d: any) => d.id === x.match);
  if (x.entity === 'project') return p;
  if (x.entity === 'milestone') return p.milestones.find((m: any) => m.id === x.match);
  if (x.entity === 'issue') return p.issues.find((i: any) => i.id === x.match || String(i.desc).toLowerCase().startsWith(String(x.match).toLowerCase()));
  if (x.entity === 'space') return p.spaces.find((sp: any) => sp.id === x.match || sp.name.toLowerCase() === String(x.match).toLowerCase());
  if (x.entity === 'task') return p.tasks.find((t: any) => t.id === x.match || t.name.toLowerCase() === String(x.match).toLowerCase());
  const reg = ENTITY_REG[x.entity]; if (reg) return p[reg].find((r: any) => r.id === x.match || (r.name || r.title || r.item || '').toLowerCase() === String(x.match).toLowerCase());
  return null;
}
function isProtectedTarget(x: any, t: any) {
  if (!t) return false;
  if (x.entity === 'deliverable') return delivStatus(t) === 'Complete' || t.events.some((e: any) => e.type === 'Approved' && e.rev === t.revision);
  if (x.entity === 'task') return t.status === 'Complete';
  const reg = ENTITY_REG[x.entity]; return reg ? PROTECTED[reg](t) : false;
}
function viewImport() {
  S.changesets ||= [];
  const cs = S.changesets.find((c: any) => c.id === UI.cs) || null;
  const list = `<div class="panel"><h3>Change sets</h3>${S.changesets.length ? `<table class="stack"><thead><tr><th>Change set</th><th>Project</th><th>Proposals</th><th>Pending</th><th>Imported</th><th></th></tr></thead><tbody>${S.changesets.map((c: any) => { const pend = c.proposals.filter((x: any) => x.state === 'pending').length; const def = c.proposals.filter((x: any) => x.state === 'deferred').length;
      return `<tr class="${c.id === UI.cs ? 'cur' : ''}"><td><button class="lnk" data-act="csOpen" data-id="${esc(c.id)}">${esc(c.title)}</button><div class="small muted">${esc(c.source?.description || '')}</div></td><td>${esc(csProject(c)?.name || (c.target?.newProject ? 'New project (not yet created)' : 'Project not in this browser'))}</td><td>${c.proposals.length}</td><td>${pend}${def ? ` · ${def} deferred` : ''}</td><td class="nw">${fmtDate(String(c.importedAt).slice(0, 10))}</td><td><button class="btn sm ghost" data-act="csRemove" data-id="${esc(c.id)}">Remove</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">No change sets staged.</p>'}</div>`;
  let review = '';
  if (cs) {
    const p = csProject(cs); const F = UI.csF || 'pending';
    const items = cs.proposals.filter((x: any) => F === 'all' || x.state === F);
    review = `<div class="panel"><div class="row sb"><h3>${esc(cs.title)}</h3><div class="row"><select id="csF" aria-label="Show">${optsKV([['pending', 'Pending'], ['deferred', 'Deferred'], ['accepted', 'Accepted'], ['rejected', 'Rejected'], ['all', 'All']], F)}</select><button class="btn sm gold" data-act="csAcceptAll">Accept all pending without conflicts</button></div></div>
      <p class="muted small">${esc(cs.source?.description || '')}${cs.source?.documents ? ' · Sources: ' + esc(cs.source.documents.join('; ')) : ''}. Nothing changes in the production record until you accept a proposal.</p>
      ${!p && cs.target?.newProject ? '<p class="note">Accept the “Create project” proposal first; the others apply to that project.</p>' : ''}
      <table class="stack"><thead><tr><th>#</th><th>Type</th><th>Proposed change</th><th>Source</th><th>State</th><th></th></tr></thead><tbody>${items.map((x: any) => { const t = findTarget(p, x); const conflict = isProtectedTarget(x, t); const blocked = !p && x.entity !== 'project';
        return `<tr><td>${x.n}</td><td class="small">${esc(ENTITY_LABEL[x.entity])}<div class="muted">${esc(x.op)}</div></td><td>${esc(x.summary)}${x.op === 'update' && !t && p ? ' <span class="chip bad">target not found</span>' : ''}${conflict ? ' <span class="chip bad">Changes an approved record</span>' : ''}${x.flag ? `<div class="small warnTxt">${esc(x.flag)}</div>` : ''}<details class="small"><summary>Details</summary><pre class="code">${esc(JSON.stringify(x.data, null, 1))}</pre></details></td><td class="small">${esc(x.source || '')}</td><td>${(([l, c]) => `<span class="chip ${c}">${l}</span>`)(({ pending: ['Pending review', 'warn'], accepted: ['Accepted', 'ok'], rejected: ['Rejected', 'bad'], deferred: ['Deferred', 'na'] } as any)[x.state])}</td>
          <td class="acts">${x.state === 'pending' || x.state === 'deferred' ? `<button class="btn sm gold" data-act="csDo" data-k="accept" data-id="${x.pid}"${blocked ? ' disabled title="Create the project first"' : ''}>Accept</button><button class="btn sm" data-act="csDo" data-k="edit" data-id="${x.pid}">Edit</button>${x.state === 'pending' ? `<button class="btn sm ghost" data-act="csDo" data-k="defer" data-id="${x.pid}">Defer</button>` : ''}<button class="btn sm ghost danger" data-act="csDo" data-k="reject" data-id="${x.pid}">Reject</button>` : `<span class="small muted">${esc(x.decidedAt ? fmtDate(x.decidedAt.slice(0, 10)) : '')}</span>`}</td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">Nothing in this view.</td></tr>'}</tbody></table></div>`;
  }
  return pageHead('Import Center', 'Stage production information as proposed changes, review each one, then apply. Claude extracts documents you upload in chat into a change set; you can also stage your own CSV.', `<button class="btn gold" data-act="csImport">Stage change set (JSON)</button><button class="btn" data-act="csCsv">Stage CSV</button>`) + list + review;
}
async function csImport() {
  const r = await dialog('Stage change set', `<p class="muted small">Choose a <code>.changeset.json</code> file or paste it.</p><input type="file" id="impFile" accept=".json,application/json" aria-label="Choose file"><textarea name="json" id="impTxt" rows="8" placeholder="…or paste the file contents here (or drag the file onto this box)"></textarea>`, 'Stage', false, true);
  if (!r) return; const it = importText(r); if (it.err) { await dialog('Nothing staged', `<p>${esc(it.err)}</p>`, ''); return; }
  let cs: any; try { cs = JSON.parse(it.text!); } catch (e: any) { await dialog('Change set rejected', `<p>Not valid JSON.</p><p class="small muted">${esc(e.message)}</p>`, ''); return; }
  const errs = validateChangeset(cs); if (errs.length) { await dialog('Change set rejected', `<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`, ''); return; }
  S.changesets ||= [];
  if (S.changesets.some((c: any) => c.id === cs.id)) { toast('That change set is already staged.'); UI.cs = cs.id; render(); return; }
  cs.importedAt = nowISO(); cs.keyMap = {};
  const byName = cs.target?.projectName ? S.projects.filter((p: any) => p.name === cs.target.projectName && !p.archived) : [];
  if (cs.target?.projectName && byName.length !== 1) { await dialog('Change set needs its project', `<p>This change set is for <b>${esc(cs.target.projectName)}</b>, ${byName.length ? 'but more than one project has that name' : 'which is not in this browser'}. ${byName.length ? 'Archive or rename the duplicate, then stage it again.' : 'Create or import that project first, then stage it again.'}</p>`, ''); return; }
  cs.projectId = byName.length ? byName[0].id : cs.target?.projectId && S.projects.some((p: any) => p.id === cs.target.projectId) ? cs.target.projectId : (cs.target?.newProject ? null : S.activeId);
  cs.proposals.forEach((x: any, i: number) => { x.pid = uid('x_'); x.n = i + 1; x.state = 'pending'; });
  S.changesets.push(cs); UI.cs = cs.id; UI.csF = 'pending'; save(); render(); toast(`Staged ${cs.proposals.length} proposals for review`);
}
async function csCsv() {
  const r = await dialog('Stage CSV', `<p class="muted small">Each row becomes a proposal to review. Header row required.</p><select name="ent">${optsKV([['element', 'Scope & equipment: dept,name,qty,unit,spec,vendor,basis,year,status,owner,notes'], ['vendor', 'Vendors: name,contact,dept,scope,phone,email,notes'], ['task', 'Assignments: task,owner,due,dept,notes'], ['rider', 'Rider: item,dept,requirement,provided,compliance,acceptedby,notes']], 'element')}</select>${fld('Source (document or message)', '<input name="src" required data-label="Source">')}<textarea name="csv" rows="8" required data-label="CSV" placeholder="Paste CSV"></textarea>`, 'Stage', false, true);
  if (!r) return; const p = P(); if (!p) { toast('Open a project first.'); return; }
  const rows = parseCSV(r.csv); if (rows.length < 2) { toast('Need a header row and data.'); return; }
  const head = rows[0].map(h => h.trim().toLowerCase()); const col = (row: string[], n: string) => (row[head.indexOf(n)] || '').trim();
  const proposals = rows.slice(1).map(row => {
    if (r.ent === 'task') return { entity: 'task', op: 'create', data: { name: col(row, 'task'), assignee: col(row, 'owner'), due: col(row, 'due'), dept: DEPARTMENTS.includes(col(row, 'dept')) ? col(row, 'dept') : 'Production', notes: col(row, 'notes'), section: 'Production Assignments' }, summary: `Add assignment: ${col(row, 'task')} — ${col(row, 'owner') || 'unassigned'}` };
    if (r.ent === 'vendor') return { entity: 'vendor', op: 'create', data: { name: col(row, 'name'), contact: col(row, 'contact'), dept: DEPARTMENTS.includes(col(row, 'dept')) ? col(row, 'dept') : 'Production', scope: col(row, 'scope'), phone: col(row, 'phone'), email: col(row, 'email'), notes: col(row, 'notes') }, summary: `Add vendor: ${col(row, 'name')}` };
    if (r.ent === 'rider') return { entity: 'rider', op: 'create', data: { item: col(row, 'item'), dept: DEPARTMENTS.includes(col(row, 'dept')) ? col(row, 'dept') : 'Production', requirement: col(row, 'requirement'), provided: col(row, 'provided'), compliance: COMPLIANCE.includes(col(row, 'compliance')) ? col(row, 'compliance') : 'Pending Artist Review', acceptedBy: col(row, 'acceptedby'), notes: col(row, 'notes') }, summary: `Add rider item: ${col(row, 'item')}` };
    const vend = p.vendors.find((v: any) => v.name.toLowerCase() === col(row, 'vendor').toLowerCase());
    return { entity: 'element', op: 'create', data: { dept: DEPARTMENTS.includes(col(row, 'dept')) ? col(row, 'dept') : 'Production', name: col(row, 'name'), qty: col(row, 'qty'), unit: col(row, 'unit'), spec: col(row, 'spec'), vendorId: vend ? vend.id : '', basis: col(row, 'basis') === 'Historical' ? 'Historical' : 'Current', year: col(row, 'year'), status: ITEM_STATUS.includes(col(row, 'status')) ? col(row, 'status') : (col(row, 'basis') === 'Historical' ? 'Historical Reference' : 'Preliminary'), owner: col(row, 'owner'), notes: col(row, 'notes') + (col(row, 'vendor') && !vend ? ` [Vendor "${col(row, 'vendor')}" not in vendor list]` : '') }, summary: `Add ${col(row, 'basis') === 'Historical' ? 'historical' : 'current'} item: ${col(row, 'dept')} · ${col(row, 'name')} × ${col(row, 'qty') || '?'}` };
  }).filter((x: any) => (x.data.name || x.data.item));
  const cs = { kind: 'TD-PLAN-CHANGESET', id: uid('cs_'), title: `CSV staging — ${r.src}`, source: { description: r.src }, target: { projectId: p.id }, proposals: proposals.map((x: any) => ({ ...x, source: r.src })) };
  S.changesets ||= []; cs['importedAt'] = nowISO(); cs['keyMap'] = {}; cs['projectId'] = p.id; cs.proposals.forEach((x: any, i: number) => { x.pid = uid('x_'); x.n = i + 1; x.state = 'pending'; });
  S.changesets.push(cs); UI.cs = cs.id; save(); render(); toast(`Staged ${proposals.length} proposals`);
}
function resolveKeys(cs: any, data: any) {
  const out = clone(data); const pp = csProject(cs);
  if (out.vendorName) { const v = pp?.vendors?.find((x: any) => x.name.toLowerCase() === String(out.vendorName).toLowerCase()); out.vendorId = v ? v.id : ''; if (!v) out.notes = (out.notes ? out.notes + ' ' : '') + `[Vendor "${out.vendorName}" not found]`; delete out.vendorName; }
  ['vendorKey', 'sourceDocKey', 'spaceKey'].forEach(k => { if (out[k]) { const id = cs.keyMap[out[k]]; const tgt = k === 'vendorKey' ? 'vendorId' : k === 'sourceDocKey' ? 'sourceDocId' : 'spaceId'; out[tgt] = id || ''; if (!id) out.notes = (out.notes ? out.notes + ' ' : '') + `[Unresolved link: ${out[k]} — accept that proposal, then edit]`; delete out[k]; } });
  return out;
}
function applyProposal(cs: any, x: any, reason: string) {
  let p = csProject(cs); const tag = `Change set “${cs.title}” #${x.n}${reason ? ' — override: ' + reason : ''}`;
  if (x.entity === 'project' && x.op === 'create') {
    const np = ensureRegs(blankProject(x.data.name)); const { name, ...rest } = x.data; Object.assign(np, rest); np.activity.push({ id: uid('a_'), at: nowISO(), text: 'Project created from ' + tag });
    S.projects.push(np); cs.projectId = np.id; S.activeId = np.id; return;
  }
  p = ensureRegs(p); const prevActive = S.activeId; S.activeId = p.id;
  const d = resolveKeys(cs, x.data);
  if (x.op === 'update') {
    const t = findTarget(p, x); if (!t) throw new Error('Target record not found');
    const before = Object.keys(d).map(k => `${k}: “${t[k] ?? ''}” → “${d[k]}”`).join('; ');
    if (x.entity === 'deliverable' && d.status) { const s = d.status; delete d.status; if (delivStatus(t) !== s) { t.history.push({ at: nowISO(), from: delivStatus(t), to: s, by: 'Import', note: tag }); t.status = s; t.applicable = s !== 'Not Applicable'; } }
    Object.assign(t, d); if (Array.isArray(t.history)) t.history.push({ at: nowISO(), note: before + ' · ' + tag, to: t.status || '', by: 'Import' });
  } else if (x.entity === 'space') { const s = newSpace(d.name, d.type || 'Custom Space', d.departments || []); if (d.notes) s.notes = d.notes; p.spaces.push(s); if (x.key) cs.keyMap[x.key] = s.id; }
  else if (x.entity === 'task') { const t = { id: uid('t_'), ref: 'CU-' + String(p.tasks.filter((t: any) => t.origin === 'custom').length + 1).padStart(3, '0'), sourceRow: null, origin: 'custom', section: d.section || 'Production Assignments', order: 9999, name: d.name, status: STATUSES.includes(d.status) ? d.status : 'Not Started', assignee: d.assignee || '', due: d.due || '', priority: d.priority || 'Normal', critical: !!d.critical, dept: d.dept || 'Production', spaceId: d.spaceId || null, milestoneId: d.milestoneId || '', deliverableId: d.deliverableId || null, mirror: false, notes: d.notes || '', file: '', deps: [], naReason: '', ownerProposed: !!d.ownerProposed, history: [{ at: nowISO(), to: 'Created', by: 'Import', note: tag }] };
    if (!p.customSections.includes(t.section)) p.customSections.push(t.section); p.tasks.push(t); if (x.key) cs.keyMap[x.key] = t.id; }
  else if (x.entity === 'issue') { p.issues.push({ id: uid('i_'), num: Math.max(0, ...p.issues.map((i: any) => i.num)) + 1, date: todayIn(p.timeZone), dept: 'Production', spaceId: null, desc: '', severity: 'Medium', owner: '', action: '', due: '', related: '', resolution: '', status: 'Open', file: '', ...d }); }
  else { const reg = ENTITY_REG[x.entity]; const r = { id: uid(reg.slice(0, 2) + '_'), ...clone(REG_DEFAULTS[reg]), ...d, history: [{ at: nowISO(), note: 'Created from ' + tag }] }; p[reg].push(r); if (x.key) cs.keyMap[x.key] = r.id; }
  log(`${ENTITY_LABEL[x.entity]} ${x.op}: ${x.summary} (${tag})`); S.activeId = prevActive && x.entity !== 'project' ? prevActive : S.activeId;
}
async function csDo(kind: string, pid: string) {
  const cs = S.changesets.find((c: any) => c.id === UI.cs); const x = cs.proposals.find((y: any) => y.pid === pid);
  if (kind === 'reject') { const r = await dialog('Reject proposal', `<p>${esc(x.summary)}</p>${fld('Reason (optional)', '<input name="why">')}`, 'Reject', true); if (!r) return; x.state = 'rejected'; x.decidedAt = nowISO(); x.note = r.why; save(); render(); return; }
  if (kind === 'defer') { x.state = 'deferred'; x.decidedAt = nowISO(); save(); render(); return; }
  if (kind === 'edit') {
    const keys = Object.keys(x.data);
    const r = await dialog(`Edit proposal #${x.n}`, `<p class="muted small">${esc(x.summary)}</p><div class="fg">${keys.map(k => fld(k, `<input name="${esc(k)}" value="${esc(typeof x.data[k] === 'object' ? JSON.stringify(x.data[k]) : x.data[k])}">`, String(x.data[k]).length > 40 ? 'w2' : '')).join('')}</div>${fld('Summary', `<input name="__summary" value="${esc(x.summary)}">`, 'w2')}`, 'Save edits', false, true);
    if (!r) return; keys.forEach(k => { const o = x.data[k]; const v = r[k]; x.data[k] = typeof o === 'object' ? (() => { try { return JSON.parse(v); } catch { return o; } })() : typeof o === 'boolean' ? v === 'true' : typeof o === 'number' ? Number(v) : v; }); x.summary = r.__summary; x.edited = true; save(); render(); toast('Proposal edited — still pending'); return;
  }
  const p = csProject(cs); const t = findTarget(p, x); let reason = '';
  if (isProtectedTarget(x, t)) { const why = await reasonDlg('Proposal changes an approved record', `${esc(x.summary)}<br>Record a reason to apply it.`); if (why === null) return; reason = why; }
  try { applyProposal(cs, x, reason); x.state = 'accepted'; x.decidedAt = nowISO(); save(); render(); }
  catch (e: any) { toast('Could not apply: ' + e.message); }
}
async function csAcceptAll() {
  const cs = S.changesets.find((c: any) => c.id === UI.cs); let p = csProject(cs);
  const list = cs.proposals.filter((x: any) => x.state === 'pending');
  if (!(await confirmDlg('Accept all pending', `Apply ${list.length} pending proposal(s)? Proposals that would change an approved record, or whose target is missing, are skipped and stay pending.`, 'Accept all'))) return;
  let n = 0, skip = 0;
  for (const x of list) { p = csProject(cs); if (!p && x.entity !== 'project') { skip++; continue; } const t = findTarget(p, x); if (isProtectedTarget(x, t) || (x.op === 'update' && !t)) { skip++; continue; } try { applyProposal(cs, x, ''); x.state = 'accepted'; x.decidedAt = nowISO(); n++; } catch { skip++; } }
  save(); render(); toast(`Applied ${n}; ${skip} left for individual review`);
}

const REG_ACTIONS: Record<string, (el: HTMLElement) => any> = {
  regAdd: (el) => regEdit(el.dataset.k!, null), regEdit: (el) => regEdit(el.dataset.k!, el.dataset.id!),
  regDel: async (el) => { const p = P(); const key = el.dataset.k!; const r = p[key].find((x: any) => x.id === el.dataset.id); $('#modal').classList.remove('on'); $('#modal').innerHTML = '';
    if (PROTECTED[key](r)) { const why = await reasonDlg('Delete approved record', 'This record is approved or accepted. Record a reason to delete it.'); if (why === null) return; log(`Deleted approved ${key} record ${r.name || r.title || r.item}: ${why}`); }
    else if (!(await confirmDlg('Delete', `Delete “${esc(r.name || r.title || r.item)}”?`, 'Delete', true))) return;
    p[key] = p[key].filter((x: any) => x !== r); ['elements', 'rider'].forEach(k => p[k].forEach((x: any) => { if (x.vendorId === r.id) x.vendorId = ''; if (x.sourceDocId === r.id) x.sourceDocId = ''; })); save(); render(); },
  regCsv: (el) => showExport(P().name + ' ' + REG[el.dataset.k!].title, regCsv(P(), el.dataset.k!), '.csv'),
  sTab: (el) => { UI.stab = el.dataset.k; render(); }, icsExport: () => showExport(P().name + ' schedule', scheduleICS(P()), '.ics'),
  promote: (el) => promote(el.dataset.k!, el.dataset.id!), lTab: (el) => { UI.ltab = el.dataset.k; render(); },
  yoy: (el) => { UI.yoy = el.dataset.k === '1'; render(); },
  csImport: () => csImport(), csCsv: () => csCsv(), csOpen: (el) => { UI.cs = el.dataset.id; render(); },
  csRemove: async (el) => { const c = S.changesets.find((x: any) => x.id === el.dataset.id); if (!(await confirmDlg('Remove change set', `Remove “${esc(c.title)}” from staging? Accepted changes stay in the production record; pending and deferred proposals are discarded.`, 'Remove', true))) return; S.changesets = S.changesets.filter((x: any) => x !== c); if (UI.cs === c.id) UI.cs = null; save(); render(); },
  csDo: (el) => csDo(el.dataset.k!, el.dataset.id!), csAcceptAll: () => csAcceptAll(),
  goReg: (el) => { const [key, field, val] = el.dataset.k!.split(':'); (UI.rf ||= {})[key] = { [field]: val }; UI.yoy = false; $('#modal').classList.remove('on'); location.hash = ({ elements: 'scope', vendors: 'vendors', rider: 'rider', documents: 'documents', labor: 'labor', schedule: 'schedule', contacts: 'contacts' } as any)[key]; if (key === 'labor') UI.ltab = 'reg'; render(); },
};
