"use strict";
// TD PLAN — source template layer. Version-controlled data, kept separate from UI and project data.
// origin: 'source' = taken verbatim from the spec's restatement of a source document
//         'proposed' = interim application content pending reconciliation with the source workbook
const TEMPLATE_VERSION = '0.1-interim';
const DEPARTMENTS = ['Audio', 'Video', 'LED', 'Projection', 'Lighting', 'Scenic', 'Staging', 'Rigging', 'Power', 'Communications', 'Network/IT', 'SFX', 'Labor', 'Logistics', 'Production'];
const SPACE_TYPES = ['General Session', 'Breakout Room', 'Executive Meeting', 'Exhibit Hall', 'Registration', 'Speaker Ready Room', 'Green Room', 'Video Village', 'Production Office', 'FOH', 'Rehearsal Room', 'Custom Space'];
const STATUSES = ['Not Started', 'In Progress', 'Awaiting Response', 'Awaiting Approval', 'Blocked', 'Complete', 'Not Applicable'];
const PRIORITIES = ['Low', 'Normal', 'High'];
const VERIFY = ['Not Tested', 'Pass', 'Fail', 'Not Applicable'];
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const ISSUE_STATUS = ['Open', 'In Progress', 'Resolved', 'Closed'];
const PROJECT_STATUS = ['Planning', 'Active', 'On Hold', 'Complete'];
const EXEC_MODELS = ['Producer-led', 'Project Management-led'];
const ROLES = ['Producer', 'Technical Director', 'Production Manager', 'Project Manager'];
const PHASES = [
    { id: 'P1', name: 'Win the Business', ms: ['OP Creation', 'OP Assignment', 'Response Team Alignment', 'Create Event Experience', 'Check Solution', 'Delivery/Pitch', 'Decision'] },
    { id: 'P2', name: 'Plan the Work', ms: ['Event Management Assignment', 'Internal Event Plan', 'Customer Kick Off', 'Documentation/Workbook Complete', 'Labor Secured', 'Equipment Secured', 'Internal Alignment Approval', 'Customer Scope & Collateral Approval', 'Tie Down'] },
    { id: 'P3', name: 'Work the Plan', ms: ['Load-In', 'Systems Verified', 'Show Ready', 'Monitor & Control', 'Strike/Load Out'] },
    { id: 'P4', name: 'Recap, Review, Retain', ms: ['Final Client Deliverables Made', 'Internal Reporting & Debrief Complete', 'Financials Complete'] },
];
// [id, name, department, linked milestone]
const TD_DELIVERABLES = [
    ['TD-01', 'Technical Floor Plan', 'Production', 'P2-4'],
    ['TD-02', 'Elevations', 'Scenic', 'P2-4'],
    ['TD-03', 'Final Renders Received', 'Scenic', 'P2-4'],
    ['TD-04', 'Media Technical Spec Sheet', 'Video', 'P2-4'],
    ['TD-05', 'Video Design / Video Wiring Diagram', 'Video', 'P2-4'],
    ['TD-06', 'Projection Lens / Blend Calculation', 'Projection', 'P2-4'],
    ['TD-07', 'LED Design / Wiring Diagram', 'LED', 'P2-4'],
    ['TD-08', 'Video Recording Specs', 'Video', 'P2-4'],
    ['TD-09', 'Audio Design / Acoustic Design', 'Audio', 'P2-4'],
    ['TD-10', 'Mic Preferences', 'Audio', 'P2-4'],
    ['TD-11', 'Teleprompter', 'Video', 'P2-6'],
    ['TD-12', 'Secure Translation / Captioning Service', 'Audio', 'P2-6'],
    ['TD-13', 'Lighting Plot', 'Lighting', 'P2-4'],
    ['TD-14', 'Power Calculations', 'Power', 'P2-4'],
    ['TD-15', 'Rigging Plot', 'Rigging', 'P2-4'],
    ['TD-16', 'Internal Event Plan', 'Production', 'P2-2'],
    ['TD-17', 'Systems Verified', 'Production', 'P3-2'],
];
// Checklist: section -> [department, milestone, tasks]. A task may be "Name|TD-xx" (mirrors a deliverable)
// or "Name>TD-xx" (separate action linked to a deliverable). Task wording is PROPOSED pending source workbook.
const CHECKLIST = [
    ['Event Details', 'Production', 'P2-2', ['Confirm event name, client and show number', 'Confirm event dates, load-in and strike windows', 'Confirm production team roster and roles']],
    ['Venue Details', 'Production', 'P2-2', ['Obtain venue CAD and floor plans', 'Confirm venue rigging capacities and point plot', 'Confirm venue power service locations and capacities', 'Confirm dock, freight path and marshalling', 'Confirm venue exclusives and labor jurisdiction']],
    ['Production Paperwork', 'Production', 'P2-4', ['Internal event plan|TD-16', 'Production schedule drafted', 'Crew list and contact sheet', 'Equipment pull sheets reviewed', 'Vendor certificates of insurance collected', 'Production book compiled']],
    ['Master Show Drawings', 'Production', 'P2-4', ['Master show CAD', 'Technical floor plan|TD-01', 'Stage and screen elevations|TD-02', 'Final renders received|TD-03', 'Media technical spec sheet|TD-04', 'Video design and wiring diagram|TD-05', 'Projection lens and blend calculation|TD-06', 'LED design and wiring diagram|TD-07', 'Video recording specs|TD-08', 'Audio and acoustic design|TD-09', 'Lighting plot|TD-13', 'Power calculations|TD-14', 'Rigging plot|TD-15', 'Section views', 'Communications and network diagram', 'Scenic construction drawings']],
    ['Drawing Distribution', 'Production', 'P2-4', ['Drawings distributed to venue>TD-01', 'Rigging plot distributed to rigging vendor>TD-15', 'Lighting plot distributed to lighting crew>TD-13', 'Audio drawings distributed to audio crew>TD-09', 'Video and LED drawings distributed>TD-07', 'Scenic drawings distributed to scenic shop>TD-02', 'Drawings distributed to client for approval>TD-01', 'Drawings distributed to labor provider', 'Drawings submitted to fire marshal / venue safety']],
    ['Venue and Vendor Orders', 'Logistics', 'P2-6', ['Venue electrical order', 'Internet / bandwidth order', 'Rigging points order', 'Staging and risers order', 'Pipe and drape order', 'Technical tables and chairs', 'Forklift order', 'Scissor / boom lift rental', 'Overnight security for equipment', 'Cleaning and trash removal', 'Crew catering', 'Hardline phone order', 'Water and ice', 'Production signage', 'Trucking order', 'Freight and dock scheduling', 'Crew hotel block', 'Ground transportation', 'Generator order (if required)', 'Power distribution rental', 'Cable ramps and bridges', 'Floor protection']],
    ['Rigging Orders', 'Rigging', 'P2-6', ['Motor and truss order', 'Rigging labor order', 'Rigging submittal for venue approval>TD-15']],
    ['Audio Orders', 'Audio', 'P2-6', ['Loudspeaker system order', 'Consoles and processing order', 'Wireless mics and IEM order', 'Playback and recording order', 'Audio cable and power order']],
    ['Show Communications', 'Communications', 'P2-6', ['Intercom system order', 'Two-way radio order']],
    ['Video Orders', 'Video', 'P2-6', ['LED wall order>TD-07', 'LED processing order>TD-07', 'Projector order>TD-06', 'Screens and surfaces order', 'Switcher order>TD-05', 'Media server order', 'Playback order', 'Camera order', 'Camera support and lens order', 'Confidence monitor order', 'Teleprompter order>TD-11', 'Recording and streaming order>TD-08', 'Video distribution and fiber order', 'Graphics operator workstation order']],
    ['Logistics and Labor', 'Labor', 'P2-5', ['Labor call submitted', 'Labor confirmations received', 'Crew heads assigned', 'Load-in schedule published', 'Truck pack confirmed', 'Truck arrival times confirmed', 'Dock schedule confirmed with venue', 'Strike plan published', 'Return logistics booked', 'Equipment return verified']],
    ['Crew Logistics', 'Logistics', 'P2-5', ['Crew travel booked', 'Crew hotel rooms assigned', 'Per diems issued', 'Crew ground transport', 'Crew credentials and badges', 'Crew meals scheduled', 'Crew parking', 'Safety briefing and PPE']],
    ['Scenic', 'Scenic', 'P3-2', ['Scenic design approved', 'Scenic build scheduled', 'Flame-retardant certificates', 'Scenic install plan', 'Scenic finishing and touch-up', 'Scenic strike plan']],
    ['Lighting', 'Lighting', 'P3-2', ['Lighting plot approved>TD-13', 'Fixture list confirmed', 'Lighting control and network', 'Programming time scheduled', 'Focus complete', 'Cue review with producer']],
    ['Audio', 'Audio', 'P3-2', ['System tuned', 'Wireless frequency coordination', 'Mic plan and presenter assignments>TD-10', 'Playback cues loaded', 'Recording feed tested', 'Audio check with presenters']],
    ['Video', 'Video', 'P3-2', ['LED wall built and calibrated', 'Projection aligned and blended', 'Signal flow verified', 'Content loaded and checked', 'Cameras shaded', 'Record / stream test']],
    ['SFX and Laser', 'SFX', 'P3-2', ['SFX design approved', 'SFX permits obtained', 'Fire marshal approval', 'Operator certifications on file', 'SFX safety briefing', 'SFX demonstration for client']],
    ['Rigging', 'Rigging', 'P3-2', ['Rigging plot approved by venue>TD-15', 'Rigging inspection', 'Motors set to trim', 'Load verification recorded', 'Rigging sign-off recorded']],
];
const EXPECTED_COUNTS = { 'Event Details': 3, 'Venue Details': 5, 'Production Paperwork': 6, 'Master Show Drawings': 16, 'Drawing Distribution': 9, 'Venue and Vendor Orders': 22, 'Rigging Orders': 3, 'Audio Orders': 5, 'Show Communications': 2, 'Video Orders': 14, 'Logistics and Labor': 10, 'Crew Logistics': 8, 'Scenic': 6, 'Lighting': 6, 'Audio': 6, 'Video': 6, 'SFX and Laser': 6, 'Rigging': 5 };
// Source-defined RACI counts (spec section 11). Only the 17 TD-Responsible rows are known from the spec.
const RACI_EXPECTED = { R: 17, C: 16, I: 1, A: 0, total: 34 };
