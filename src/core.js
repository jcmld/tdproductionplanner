"use strict";
// TD PLAN — data model, persistence, project factory and calculations (no DOM here)
const APP_VERSION = '1.0.0';
const SCHEMA_VERSION = 1;
const uid = (p = '') => p + (crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const nowISO = () => new Date().toISOString();
const clone = (o) => JSON.parse(JSON.stringify(o));
// ---------- dates (event time zone) ----------
function todayIn(tz) {
    try {
        return new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    }
    catch {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
}
function dayNum(s) { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }
function daysBetween(from, to) { if (!from || !to)
    return null; return Math.round(dayNum(to) - dayNum(from)); }
function addDays(s, n) { const t = new Date((dayNum(s) + n) * 864e5); return t.toISOString().slice(0, 10); }
function fmtDate(s) { if (!s)
    return '—'; const [y, m, d] = s.slice(0, 10).split('-'); const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1]; return `${mo} ${+d}, ${y}` + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
// ---------- factories ----------
function newMilestones() {
    const out = [];
    PHASES.forEach((ph, pi) => ph.ms.forEach((name, i) => out.push({
        id: `${ph.id}-${i + 1}`, phase: ph.id, seq: i + 1, name, definition: '', defOrigin: 'pending',
        techStatus: 'Not Started', approval: null, owner: '', due: '', deps: [], notes: '', history: [],
    })));
    return out;
}
function newDeliverables() {
    return TD_DELIVERABLES.map(([id, name, dept, ms]) => ({
        id, name, definition: '', defOrigin: 'pending', dept, spaceId: null, applicable: true, naReason: '',
        assignee: '', accountable: '', priority: 'Normal', due: '', status: 'Not Started', revision: '', docLocation: '',
        deps: [], milestoneId: ms, approver: '', distribution: '', notes: '', events: [], history: [],
    }));
}
function newTasks() {
    const out = [];
    let n = 0;
    CHECKLIST.forEach(([section, dept, ms, list]) => list.forEach((raw, i) => {
        n++;
        let name = raw, mirror = null, link = null;
        if (raw.includes('|'))
            [name, mirror] = raw.split('|');
        else if (raw.includes('>'))
            [name, link] = raw.split('>');
        out.push({
            id: uid('t_'), ref: 'CL-' + String(n).padStart(3, '0'), sourceRow: null, origin: 'proposed', section, order: n,
            name, status: 'Not Started', assignee: '', due: '', priority: 'Normal', critical: false, dept, spaceId: null,
            milestoneId: ms, deliverableId: mirror || link, mirror: !!mirror, notes: '', file: '', deps: [], naReason: '', history: [],
        });
    }));
    return out;
}
function newRaci() {
    return TD_DELIVERABLES.map(([id, name]) => ({ id: 'RACI-' + id.slice(3), item: name, deliverableId: id, producer: '', td: 'R', prodM: '', pm: '', definition: '', origin: 'source-partial' }));
}
const DEPT_SET = (on) => Object.fromEntries(DEPARTMENTS.map(d => [d, on.includes(d)]));
function newSpace(name, type, depts) {
    return { id: uid('s_'), name, type, depts: DEPT_SET(depts), readiness: Object.fromEntries(DEPARTMENTS.map(d => [d, 'Not Tested'])), lead: '', notes: '' };
}
function blankProject(name = 'New Production') {
    return {
        id: uid('p_'), app: 'TD-PLAN', schemaVersion: SCHEMA_VERSION, templateVersion: TEMPLATE_VERSION,
        name, client: '', showNumber: '', venue: '', cityState: '', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Los_Angeles',
        td: '', producer: '', prodManager: '', projectManager: '', businessType: '', opportunity: '', executionModel: 'Producer-led',
        surveyStart: '', surveyEnd: '', loadIn: '', rehearsal: '', showStart: '', showEnd: '', strike: '',
        status: 'Planning', archived: false, repo: '', notes: '', reportRev: 'A', createdAt: nowISO(), updatedAt: nowISO(),
        spaces: [], tasks: newTasks(), deliverables: newDeliverables(), milestones: newMilestones(), raci: newRaci(),
        issues: [], activity: [], customSections: [], demo: false,
    };
}
// ---------- project duplication (clean template) ----------
function duplicateProject(src) {
    const p = clone(src);
    const map = {};
    p.id = uid('p_');
    p.name = src.name + ' (copy)';
    p.createdAt = p.updatedAt = nowISO();
    p.archived = false;
    p.status = 'Planning';
    p.demo = false;
    ['surveyStart', 'surveyEnd', 'loadIn', 'rehearsal', 'showStart', 'showEnd', 'strike', 'td', 'producer', 'prodManager', 'projectManager'].forEach(k => p[k] = '');
    p.spaces.forEach((s) => { const n = uid('s_'); map[s.id] = n; s.id = n; s.lead = ''; DEPARTMENTS.forEach(d => s.readiness[d] = 'Not Tested'); });
    p.tasks.forEach((t) => { const n = uid('t_'); map[t.id] = n; t.id = n; });
    p.tasks.forEach((t) => {
        t.spaceId = t.spaceId ? map[t.spaceId] || null : null;
        t.deps = t.deps.map((d) => map[d]).filter(Boolean);
        if (t.status !== 'Not Applicable')
            t.status = 'Not Started';
        t.assignee = '';
        t.due = '';
        t.history = [];
        t.file = '';
    });
    p.deliverables.forEach((d) => { d.spaceId = d.spaceId ? map[d.spaceId] || null : null; if (d.status !== 'Not Applicable')
        d.status = 'Not Started'; d.assignee = ''; d.due = ''; d.events = []; d.history = []; d.revision = ''; d.approver = ''; });
    p.milestones.forEach((m) => { m.techStatus = 'Not Started'; m.approval = null; m.owner = ''; m.due = ''; m.history = []; });
    p.issues = [];
    p.activity = [{ id: uid('a_'), at: nowISO(), text: `Duplicated from "${src.name}" as a clean template` }];
    return p;
}
// ---------- status helpers ----------
const isDone = (s) => s === 'Complete';
const isNA = (s) => s === 'Not Applicable';
function taskStatus(p, t) {
    if (t.mirror && t.deliverableId) {
        const d = p.deliverables.find((x) => x.id === t.deliverableId);
        if (d)
            return d.applicable ? d.status : 'Not Applicable';
    }
    return t.status;
}
function delivStatus(d) { return d.applicable ? d.status : 'Not Applicable'; }
function milestoneStatus(m) { if (m.approval)
    return 'Complete'; return m.techStatus === 'Complete' ? 'Awaiting Approval' : m.techStatus; }
function overdue(due, status, today) { return !!due && !isDone(status) && !isNA(status) && due.slice(0, 10) < today; }
function spaceReady(s) {
    const on = DEPARTMENTS.filter(d => s.depts[d]);
    if (!on.length)
        return null;
    if (on.some(d => s.readiness[d] === 'Fail'))
        return false;
    return on.every(d => s.readiness[d] === 'Pass' || s.readiness[d] === 'Not Applicable');
}
function pct(done, total) { return total ? Math.round(done / total * 100) : null; }
function currentPhase(p) {
    for (const ph of PHASES) {
        const ms = p.milestones.filter((m) => m.phase === ph.id && !isNA(milestoneStatus(m)));
        if (ms.some((m) => !isDone(milestoneStatus(m))))
            return ph.name;
    }
    return 'Closed';
}
// ---------- dashboard metrics (always live) ----------
function metrics(p) {
    const today = todayIn(p.timeZone);
    const tasks = p.tasks.map((t) => ({ t, s: taskStatus(p, t) })).filter((x) => !x.t.mirror); // mirrored rows count once, via deliverable
    const appT = tasks.filter((x) => !isNA(x.s));
    const dels = p.deliverables.map((d) => ({ d, s: delivStatus(d) }));
    const appD = dels.filter((x) => !isNA(x.s));
    const ms = p.milestones.map((m) => ({ m, s: milestoneStatus(m) }));
    const rec = [];
    tasks.forEach((x) => rec.push({ kind: 'task', id: x.t.id, name: x.t.name, status: x.s, due: x.t.due, critical: x.t.critical, dept: x.t.dept }));
    dels.forEach((x) => rec.push({ kind: 'deliverable', id: x.d.id, name: `${x.d.id} ${x.d.name}`, status: x.s, due: x.d.due, critical: x.d.priority === 'High', dept: x.d.dept }));
    ms.forEach((x) => rec.push({ kind: 'milestone', id: x.m.id, name: x.m.name, status: x.s, due: x.m.due, critical: false, dept: '' }));
    const over = rec.filter(r => overdue(r.due, r.status, today));
    const upcoming = rec.filter(r => r.due && !isDone(r.status) && !isNA(r.status) && r.due.slice(0, 10) >= today && r.due.slice(0, 10) <= addDays(today, 14)).sort((a, b) => a.due.localeCompare(b.due));
    const awaiting = rec.filter(r => r.status === 'Awaiting Approval');
    const blockedMs = ms.filter((x) => x.s === 'Blocked').map((x) => rec.find(r => r.kind === 'milestone' && r.id === x.m.id));
    const critIssues = p.issues.filter((i) => i.severity === 'Critical' && (i.status === 'Open' || i.status === 'In Progress'));
    const spaces = p.spaces.map((s) => ({ s, r: spaceReady(s) }));
    const phases = PHASES.map(ph => { const list = ms.filter((x) => x.m.phase === ph.id && !isNA(x.s)); return { id: ph.id, name: ph.name, done: list.filter((x) => isDone(x.s)).length, total: list.length }; });
    return {
        today,
        daysToLoadIn: daysBetween(today, p.loadIn), daysToShow: daysBetween(today, p.showStart),
        delDone: appD.filter((x) => isDone(x.s)).length, delApplicable: appD.length,
        delRemaining: appD.filter((x) => !isDone(x.s)),
        clDone: appT.filter((x) => isDone(x.s)).length, clApplicable: appT.length,
        over, upcoming, awaiting, blockedMs, critIssues,
        spacesReady: spaces.filter((x) => x.r === true).map((x) => x.s), spacesNotReady: spaces.filter((x) => x.r !== true).map((x) => x.s),
        phases,
    };
}
// ---------- dependencies ----------
function wouldCycle(p, taskId, depId) {
    const byId = Object.fromEntries(p.tasks.map((t) => [t.id, t]));
    const stack = [depId], seen = new Set();
    while (stack.length) {
        const c = stack.pop();
        if (c === taskId)
            return true;
        if (seen.has(c))
            continue;
        seen.add(c);
        (byId[c]?.deps || []).forEach((d) => stack.push(d));
    }
    return false;
}
function openPrereqs(p, t) { return t.deps.map((d) => p.tasks.find((x) => x.id === d)).filter((x) => x && !isDone(taskStatus(p, x)) && !isNA(taskStatus(p, x))); }
// ---------- import validation ----------
function validateProject(p) {
    const e = [];
    if (!p || typeof p !== 'object')
        return ['File is not a JSON object.'];
    if (p.app !== 'TD-PLAN')
        e.push('Missing app identifier "TD-PLAN" — this is not a TD Production Planner export.');
    if (typeof p.schemaVersion !== 'number')
        e.push('Missing schemaVersion.');
    else if (p.schemaVersion > SCHEMA_VERSION)
        e.push(`Schema version ${p.schemaVersion} is newer than this app supports (${SCHEMA_VERSION}).`);
    if (!p.id || typeof p.id !== 'string')
        e.push('Missing project id.');
    if (!p.name || typeof p.name !== 'string')
        e.push('Missing event name.');
    ['spaces', 'tasks', 'deliverables', 'milestones', 'raci', 'issues', 'activity'].forEach(k => { if (!Array.isArray(p[k]))
        e.push(`"${k}" must be a list.`); });
    if (e.length)
        return e;
    const spaces = new Set(p.spaces.map((s) => s.id)), tasks = new Set(p.tasks.map((t) => t.id)), dels = new Set(p.deliverables.map((d) => d.id)), ms = new Set(p.milestones.map((m) => m.id));
    p.tasks.forEach((t) => {
        if (!t.id || !t.name)
            e.push(`Task without id or name (${t.ref || '?'}).`);
        if (t.spaceId && !spaces.has(t.spaceId))
            e.push(`Task ${t.ref || t.id} references a missing show space.`);
        if (t.deliverableId && !dels.has(t.deliverableId))
            e.push(`Task ${t.ref || t.id} references missing deliverable ${t.deliverableId}.`);
        if (t.milestoneId && !ms.has(t.milestoneId))
            e.push(`Task ${t.ref || t.id} references missing milestone ${t.milestoneId}.`);
        (t.deps || []).forEach((d) => { if (!tasks.has(d))
            e.push(`Task ${t.ref || t.id} depends on a missing task.`); });
        if (!STATUSES.includes(t.status))
            e.push(`Task ${t.ref || t.id} has unknown status "${t.status}".`);
    });
    p.deliverables.forEach((d) => { if (d.spaceId && !spaces.has(d.spaceId))
        e.push(`Deliverable ${d.id} references a missing show space.`); });
    return e.slice(0, 12);
}
function migrate(p) { if (!p.schemaVersion)
    p.schemaVersion = 1; /* future: step migrations by version */ /* future: step migrations by version */ return p; }
// remap all IDs so an imported copy never collides with an existing project
function reidentify(p) {
    const map = {};
    const c = clone(p);
    c.id = uid('p_');
    c.spaces.forEach((s) => { map[s.id] = uid('s_'); s.id = map[s.id]; });
    c.tasks.forEach((t) => { map[t.id] = uid('t_'); t.id = map[t.id]; });
    c.tasks.forEach((t) => { if (t.spaceId)
        t.spaceId = map[t.spaceId]; t.deps = t.deps.map((d) => map[d]); });
    c.deliverables.forEach((d) => { if (d.spaceId)
        d.spaceId = map[d.spaceId]; });
    c.issues.forEach((i) => { if (i.spaceId)
        i.spaceId = map[i.spaceId]; if (i.relatedTask)
        i.relatedTask = map[i.relatedTask] || null; i.id = uid('i_'); });
    return c;
}
// ---------- persistence: IndexedDB, then localStorage, else memory ----------
const Store = {
    mode: 'memory', db: null,
    async open() {
        try {
            const db = await new Promise((res, rej) => { const r = indexedDB.open('td-plan', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej('timeout'), 2500); });
            this.db = db;
            this.mode = 'indexeddb';
            return await new Promise((res) => { const g = db.transaction('kv').objectStore('kv').get('state'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); });
        }
        catch { /* fall through */ }
        try {
            localStorage.setItem('td-plan-probe', '1');
            localStorage.removeItem('td-plan-probe');
            this.mode = 'localstorage';
            const s = localStorage.getItem('td-plan-state');
            return s ? JSON.parse(s) : null;
        }
        catch {
            this.mode = 'memory';
            return null;
        }
    },
    save(state) {
        try {
            if (this.mode === 'indexeddb' && this.db)
                this.db.transaction('kv', 'readwrite').objectStore('kv').put(clone(state), 'state');
            else if (this.mode === 'localstorage')
                localStorage.setItem('td-plan-state', JSON.stringify(state));
        }
        catch {
            this.mode = 'memory';
        }
    },
};
