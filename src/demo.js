"use strict";
// Fictional demonstration project — SUMMIT 2027. Dates are set relative to the day it is created,
// so the demo always shows an event in its load-in window. All names and companies are fictional.
function demoProject() {
    const p = blankProject('SUMMIT 2027');
    const T = todayIn('America/Los_Angeles');
    const D = (n, t = '') => addDays(T, n) + (t ? 'T' + t : '');
    Object.assign(p, {
        demo: true, client: 'Meridian Labs (fictional)', showNumber: '27-0415', venue: 'Harborview Convention Center (fictional)', cityState: 'San Diego, CA',
        timeZone: 'America/Los_Angeles', td: 'Jordan Reyes', producer: 'Dana Whitfield', prodManager: 'Sam Okafor', projectManager: 'Priya Nandakumar',
        executionModel: 'Producer-led', surveyStart: D(-62), surveyEnd: D(-61), loadIn: D(-1, '06:00'), rehearsal: D(1, '13:00'), showStart: D(2), showEnd: D(3), strike: D(3, '17:00'),
        status: 'Active', repo: 'https://example.com/summit-2027-files', notes: 'Demonstration project with fictional data. Safe to edit or delete.',
    });
    const A = ['Audio', 'Video', 'LED', 'Projection', 'Lighting', 'Staging', 'Rigging', 'Power', 'Communications', 'Network/IT', 'Labor', 'Logistics'];
    const gs = newSpace('Grand Ballroom — General Session', 'General Session', ['Audio', 'Video', 'LED', 'Lighting', 'Scenic', 'Staging', 'Rigging', 'Power', 'Communications', 'Network/IT', 'Labor']);
    const bA = newSpace('Breakout A — Pacific 1', 'Breakout Room', ['Audio', 'Video', 'Projection', 'Lighting', 'Power']);
    const bB = newSpace('Breakout B — Pacific 2', 'Breakout Room', ['Audio', 'Video', 'Projection', 'Lighting', 'Power']);
    const bC = newSpace('Breakout C — Pacific 3', 'Breakout Room', ['Audio', 'Video', 'Projection', 'Power']);
    const po = newSpace('Production Office', 'Production Office', ['Network/IT', 'Power', 'Communications']);
    const sr = newSpace('Speaker Ready Room', 'Speaker Ready Room', ['Video', 'Network/IT', 'Power']);
    const vv = newSpace('Video Village', 'Video Village', ['Video', 'Audio', 'Communications', 'Network/IT', 'Power']);
    p.spaces = [gs, bA, bB, bC, po, sr, vv];
    // readiness: Breakout C and Speaker Ready complete; GS in progress with a failure; others partially tested
    const set = (s, v) => Object.assign(s.readiness, v);
    set(bC, { Audio: 'Pass', Video: 'Pass', Projection: 'Pass', Power: 'Pass' });
    set(sr, { Video: 'Pass', 'Network/IT': 'Pass', Power: 'Pass' });
    set(gs, { Audio: 'Pass', Video: 'Pass', LED: 'Fail', Lighting: 'Not Tested', Rigging: 'Not Tested', Power: 'Pass', Communications: 'Pass' });
    set(bA, { Audio: 'Pass', Video: 'Pass', Projection: 'Pass', Lighting: 'Not Tested', Power: 'Pass' });
    set(bB, { Audio: 'Pass', Projection: 'Fail', Power: 'Pass' });
    set(po, { 'Network/IT': 'Pass', Power: 'Pass' });
    // milestones: P1 and most of P2 approved; Tie Down blocked; load-in in progress
    const appr = (by, n) => ({ by, at: D(n) });
    p.milestones.forEach((m) => {
        if (m.phase === 'P1') {
            m.techStatus = 'Complete';
            m.approval = appr('Dana Whitfield', -120);
        }
        if (m.phase === 'P2' && m.seq <= 6) {
            m.techStatus = 'Complete';
            m.approval = appr(m.seq === 2 ? 'Sam Okafor' : 'Dana Whitfield', -40 + m.seq * 3);
        }
    });
    const M = (id) => p.milestones.find((m) => m.id === id);
    Object.assign(M('P2-7'), { techStatus: 'Complete', due: D(-7) });
    Object.assign(M('P2-8'), { techStatus: 'Awaiting Approval', due: D(-5), notes: 'Client collateral sign-off pending on GS LED content dimensions.' });
    Object.assign(M('P2-9'), { techStatus: 'Blocked', due: D(-3), notes: 'Tie Down cannot close until rigging approval is received from the venue.' });
    Object.assign(M('P3-1'), { techStatus: 'In Progress', due: D(0) });
    Object.assign(M('P3-2'), { techStatus: 'In Progress', due: D(1) });
    Object.assign(M('P3-3'), { due: D(2) });
    // deliverables
    const dl = (id) => p.deliverables.find((d) => d.id === id);
    const ev = (d, list) => list.forEach(([type, n, rev, by]) => d.events.push({ id: uid('e_'), type, at: D(n), rev, by, note: '' }));
    p.deliverables.forEach((d, i) => { d.assignee = 'Jordan Reyes'; d.accountable = 'Producer'; d.due = D(-30 + i); d.docLocation = `/SUMMIT27/Drawings/${d.id}`; });
    ['TD-01', 'TD-02', 'TD-03', 'TD-04', 'TD-05', 'TD-06', 'TD-08', 'TD-09', 'TD-10', 'TD-11', 'TD-13', 'TD-14', 'TD-16'].forEach((id, i) => {
        const d = dl(id);
        d.status = 'Complete';
        d.revision = 'B';
        d.approver = 'Dana Whitfield';
        d.distribution = 'Venue, client, department heads';
        ev(d, [['Drafted', -45 + i, 'A', 'Jordan Reyes'], ['Submitted', -40 + i, 'A', 'Jordan Reyes'], ['Revised', -36 + i, 'B', 'Jordan Reyes'], ['Submitted', -35 + i, 'B', 'Jordan Reyes'], ['Approved', -33 + i, 'B', 'Dana Whitfield'], ['Distributed', -32 + i, 'B', 'Jordan Reyes']]);
    });
    const led = dl('TD-07');
    Object.assign(led, { status: 'Awaiting Approval', revision: 'C', priority: 'High', due: D(-4), spaceId: gs.id, notes: 'Rev C adds redundant fiber loop for the center wall. Awaiting producer approval.' });
    ev(led, [['Drafted', -20, 'A', 'Jordan Reyes'], ['Submitted', -18, 'A', 'Jordan Reyes'], ['Approved', -15, 'A', 'Dana Whitfield'], ['Revised', -6, 'B', 'Jordan Reyes'], ['Revised', -3, 'C', 'Jordan Reyes'], ['Submitted', -3, 'C', 'Jordan Reyes']]);
    const rig = dl('TD-15');
    Object.assign(rig, { status: 'Awaiting Response', revision: 'B', priority: 'High', due: D(-8), spaceId: gs.id, notes: 'Venue structural engineer reviewing upstage motor points.' });
    ev(rig, [['Drafted', -25, 'A', 'Jordan Reyes'], ['Submitted', -21, 'A', 'Jordan Reyes'], ['Revised', -10, 'B', 'Jordan Reyes'], ['Submitted', -9, 'B', 'Jordan Reyes']]);
    const cap = dl('TD-12');
    Object.assign(cap, { applicable: false, status: 'Not Applicable', naReason: 'Client confirmed no translation or captioning in scope (fictional).' });
    const sv = dl('TD-17');
    Object.assign(sv, { status: 'In Progress', due: D(1), spaceId: null });
    // tasks
    const tByName = (n) => p.tasks.find((t) => t.name === n);
    p.tasks.forEach((t) => {
        if (['P2-2', 'P2-4', 'P2-5', 'P2-6'].includes(t.milestoneId)) {
            t.status = 'Complete';
            t.due = D(-20);
            t.assignee = t.dept === 'Logistics' || t.dept === 'Labor' ? 'Sam Okafor' : 'Jordan Reyes';
            t.history.push({ at: D(-21), to: 'Complete', by: t.assignee });
        }
        else {
            t.due = D(1);
        }
    });
    const upd = (n, o) => Object.assign(tByName(n), o);
    upd('Venue electrical order', { status: 'Awaiting Response', critical: true, due: D(-6), assignee: 'Sam Okafor', notes: 'Second 400A service for GS upstage not yet confirmed by venue electrician.' });
    upd('Rigging submittal for venue approval', { status: 'Awaiting Approval', critical: true, due: D(-8), assignee: 'Jordan Reyes' });
    upd('Rigging plot approved by venue', { status: 'Blocked', critical: true, due: D(0), assignee: 'Jordan Reyes', spaceId: gs.id });
    upd('Video and LED drawings distributed', { status: 'Not Started', due: D(-2), spaceId: gs.id });
    upd('Generator order (if required)', { status: 'Not Applicable', naReason: 'House power sufficient (fictional).' });
    upd('LED wall built and calibrated', { status: 'In Progress', critical: true, spaceId: gs.id, assignee: 'Jordan Reyes' });
    ['SFX design approved', 'SFX permits obtained', 'Fire marshal approval', 'Operator certifications on file', 'SFX safety briefing', 'SFX demonstration for client'].forEach(n => upd(n, { status: 'Not Applicable', naReason: 'No SFX in scope (fictional).' }));
    upd('Return logistics booked', { status: 'In Progress', due: D(2) });
    upd('Equipment return verified', { status: 'Not Started', due: D(6) });
    upd('Strike plan published', { status: 'In Progress', due: D(1) });
    const rp = tByName('Rigging plot approved by venue'), rs = tByName('Rigging submittal for venue approval');
    rp.deps = [rs.id];
    // issues
    p.issues = [
        { id: uid('i_'), num: 1, date: D(-9), dept: 'Rigging', spaceId: gs.id, desc: 'Upstage motor points exceed venue beam allowance on two picks.', severity: 'Critical', owner: 'Jordan Reyes', action: 'Revise bridle layout; resubmit to venue engineer.', due: D(0), related: 'TD-15', resolution: '', status: 'In Progress' },
        { id: uid('i_'), num: 2, date: D(-6), dept: 'Power', spaceId: gs.id, desc: 'Second 400A service for GS upstage not confirmed.', severity: 'Critical', owner: 'Sam Okafor', action: 'Escalate with venue electrical; confirm tie-in time.', due: D(0), related: 'Venue electrical order', resolution: '', status: 'Open' },
        { id: uid('i_'), num: 3, date: D(-1), dept: 'LED', spaceId: gs.id, desc: 'Center LED wall: two tiles failing color calibration.', severity: 'High', owner: 'Jordan Reyes', action: 'Swap tiles from spares, recalibrate.', due: D(0), related: 'TD-07', resolution: '', status: 'Open' },
        { id: uid('i_'), num: 4, date: D(0), dept: 'Projection', spaceId: bB.id, desc: 'Breakout B projector blend drift after warm-up.', severity: 'Medium', owner: 'Jordan Reyes', action: 'Re-run blend after 30-minute warm-up.', due: D(1), related: '', resolution: '', status: 'Open' },
        { id: uid('i_'), num: 5, date: D(-14), dept: 'Logistics', spaceId: null, desc: 'Dock time conflict with exhibit hall freight.', severity: 'Medium', owner: 'Sam Okafor', action: 'Moved to 05:00 dock window.', due: D(-10), related: '', resolution: 'Venue confirmed 05:00 window.', status: 'Closed' },
    ];
    p.activity = [{ id: uid('a_'), at: nowISO(), text: 'Demonstration project created (fictional data)' }];
    return p;
}
