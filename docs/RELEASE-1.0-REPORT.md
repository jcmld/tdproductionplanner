# TD Production Planner (TD PLAN): Release 1.0 Report

App version 1.0.0 · Schema v1 · Template 0.1-interim · Built 2026-12-03

## 1. Summary

Release 1.0 (Foundation) is a working single-file web app in the TD application family. It covers:

- Projects
- Event Setup
- Show Spaces and the readiness matrix
- Production Workflow
- TD Deliverables
- Master Checklist
- RACI
- The issue register
- Three live reports
- Settings, import, export and persistence

All 27 automated acceptance checks pass (section 6).

**Main limitation:** only the master specification was supplied. Four documents were missing:

- TD Production Planner Prototype Book V0.4
- Encore Production Process Guide V2.2
- Technical Director RACI workbook
- Extensive Production Checklist

Every item that depends on them is listed in section 4. Each is either marked *proposed* in the app or left empty with a "pending import" note. The app also has a CSV source-data import, so the real workbooks can replace the interim content.

## 2. Application architecture

| Layer | File | Contents |
|---|---|---|
| Source templates | `src/template.ts` | Versioned data: departments, space types, statuses, 4 phases / 24 milestones, 17 TD deliverables, 18 checklist sections / 138 tasks, expected source counts |
| Domain logic | `src/core.ts` | Entity factories, live metrics, status rules, dependency and cycle checks, clean-template duplication, import validation, migration, ID re-mapping, storage (IndexedDB → localStorage → memory) |
| Demo data | `src/demo.ts` | Fictional SUMMIT 2027, with dates set relative to the day it is created |
| UI shell | `src/ui.ts` | App state, header, navigation, dialogs, one status-change path for every view, field binding, Projects page, Dashboard |
| Views | `src/views.ts` | Setup, Spaces, Workflow, Deliverables (list and detail), Checklist, RACI, Issues, Reports, Settings, planned-module pages |
| Actions | `src/boot.ts` | Click and change actions, import/export, CSV source import, routing, start-up |
| Styles | `shell.html` | TD black-and-gold tokens, responsive layout, print CSS |

**Build.** `build.sh` joins the TypeScript sources, compiles them with `tsc`, and inlines the result into `dist/index.html`. That one file has no runtime dependencies. Inter loads from Google Fonts when online and falls back to the system font offline. This matches the other TD apps, which are single-file and work offline.

**Deviation from spec section 22.** The app uses TypeScript without React. A React build needs npm packages, and package installs were unavailable in this environment. The domain layer (`core.ts`, `template.ts`) has no DOM code, so it can move unchanged into a React front end later.

**Shared records.** Thirteen checklist rows are flagged *mirror*: they are the same record as a TD deliverable (⇄). They have no status of their own. Updating Rigging Plot anywhere updates it everywhere. Separate actions are linked but tracked independently, for example "Rigging plot distributed to rigging vendor".

**Routing.** Routing uses hash names (`#dashboard`, `#checklist`, `#td-07`). `settings` is a reserved hash in the Claude viewer, so the Settings route is `#prefs`.

## 3. Data schema (v1)

All IDs are stable generated identifiers, never names. Template-defined records use fixed IDs: `TD-01…TD-17` and `P1-1…P4-3`.

- **Project**: `id, app:"TD-PLAN", schemaVersion, templateVersion`, plus:
  - Event fields from spec section 6, including a required time zone
  - `executionModel` (default Producer-led), `status`, `archived`, `reportRev`
  - Collections: `spaces[] tasks[] deliverables[] milestones[] raci[] issues[] activity[] customSections[]`
- **ShowSpace**: `id, name, type, depts{dept:bool}, readiness{dept:NotTested|Pass|Fail|NA}, lead, notes`
- **Task**:
  - `id, ref (CL-nnn / CU-nnn), sourceRow, origin (source|proposed|custom), section, order, name`
  - `status, assignee, due, priority, critical, dept, spaceId, milestoneId, deliverableId, mirror`
  - `notes, file, deps[], naReason, history[]`
- **Deliverable**:
  - `id, name, definition, defOrigin, dept, spaceId, applicable, naReason, assignee, accountable`
  - `priority, due, status, revision, docLocation, deps, milestoneId, approver, distribution, notes`
  - `events[] {type: Drafted|Submitted|Approved|Distributed|Revised, at, rev, by, note}`, `history[]`
  - Submission, approval, distribution and completion dates are derived from `events`. An approval applies only to the revision it was recorded against.
- **Milestone**: `id, phase, seq, name, definition, techStatus, approval {by, at, note} | null, owner, due, deps, notes, history[]`
  - Effective status = Complete only when approval is recorded. Technical work marked Complete shows as Awaiting Approval.
- **RACIAssignment**: `id, item, deliverableId, producer, td, prodM, pm, definition, origin`
- **Issue**: `id, num, date, dept, spaceId, desc, severity, owner, action, due, related, resolution, status, file`
- **ActivityLog**: `id, at, text`
- **Backup file**: `{kind:"TD-PLAN-BACKUP", appVersion, schemaVersion, exportedAt, projects[]}`

**Reserved for later releases (not yet stored):** Person, Role, Document, DocumentRevision, ScheduleItem, EquipmentOrder, LaborRequest, Verification, Decision, ChangeRequest, ProjectTemplate. Integration records will carry `sourceApp, sourceId, sourceVersion, importedAt`.

**Migration.** `migrate()` runs on load and on import, stepping records up by `schemaVersion`. Imports with a schema newer than the app supports are rejected.

## 4. Source reconciliation report

| Item | Spec says | Loaded | Status |
|---|---|---|---|
| Production phases / milestones | 4 / 24 | 4 / 24 | Names match the spec. **Definitions pending** (Process Guide not supplied) |
| TD deliverables | 17 | 17 | IDs and names match the spec. **Definitions pending** (RACI col. C text not supplied) |
| RACI assignments | 34 (17 R, 16 C, 1 I, 0 A) | 17 (all R) | **16 Consulted and 1 Informed missing**; Producer / ProdM / PM columns empty |
| Checklist sections | 18 | 18 | Names and order match |
| Checklist tasks | 138 | 138 | Counts per section match. **Task wording is proposed, not source**; spreadsheet row refs are null |
| Business types / opportunity assessment | From Process Guide | None | Empty, configurable lists (Settings) |
| Project-level RACI by execution model | From Process Guide | None | Placeholder note on the Workflow page |
| Prototype Book V0.4 | Design baseline | Not supplied | Visual identity built from spec section 3 tokens only |

**Proposed relationships (application rules, not source requirements):**

- **Mirrors.** The 13 Master Show Drawings / Production Paperwork rows mirror TD-01–TD-09, TD-13–TD-16.
- **Separate linked actions.** Distribution rows, rigging submittal / approval, video order rows, and the "Lighting plot approved" / "Mic plan" rows link to deliverables but keep their own status.
- **Milestone mapping by section.**
  - Event and Venue Details → P2-2
  - Drawings and Paperwork → P2-4
  - Orders → P2-6
  - Labor / Crew → P2-5
  - Department install sections → P3-2
- **Deliverable-to-milestone links.** TD-16 → Internal Event Plan; TD-17 → Systems Verified; TD-11 and TD-12 → Equipment Secured; the rest → Documentation/Workbook Complete.
- **Readiness.** A space is ready when every enabled department is Pass or N/A. Any Fail blocks readiness.

**Possible duplicates and ambiguities to resolve against the real workbooks:**

- **Internal Event Plan** appears as both a milestone (P2-2) and a deliverable (TD-16), and so does **Systems Verified** (P3-2 and TD-17). They are kept as separate records and linked. The deliverable is the TD's part of the work; the milestone is the production-level approval.
- **Lighting / Audio / Video / Rigging** each appear as both an order section and an install section with the same department name. They are kept as separate sections, in the spec's order.

**How to finish reconciliation:** go to Settings → Source data import and paste CSV.

| Import | Columns | Effect |
|---|---|---|
| Checklist | `section,task,row,department` | Replaces the proposed tasks. Blank and repeated rows are skipped. |
| RACI | `item,producer,td,prodm,pm,definition` | Replaces the RACI rows and fills deliverable definitions. |
| Definitions | `id,definition` | Fills deliverable and milestone definitions. |

Or send me the four documents and I'll load them into the template layer directly.

## 5. Demonstration project: SUMMIT 2027 (fictional)

The demo includes:

- **Seven spaces:** General Session, Breakouts A, B and C, Production Office, Speaker Ready Room, Video Village.
- **Dates set relative to the day it is created:** load-in yesterday, rehearsals tomorrow, shows on days +2 to +3.
- **Required scenarios:**
  - Incomplete rigging approval: TD-15 Awaiting Response; venue approval task Blocked; critical issue #1
  - Pending LED wiring diagram: TD-07 Rev C submitted; Rev A was the last approved revision
  - Outstanding electrical order: critical and overdue; critical issue #2
  - Completed spaces: Breakout C and Speaker Ready Room are fully Pass
- **One blocked milestone:** Tie Down.

Every dashboard total is calculated from these records.

## 6. Release testing report

Tests were run with Playwright in headless Chromium against the built app (`test/acceptance.py`, run 2026-12-03). **27 of 27 passed.**

| Test | Result | Evidence |
|---|---|---|
| Initial load, demo created | Pass | Header "SUMMIT 2027" |
| Template counts | Pass | 138 tasks / 18 sections / 17 deliverables / 24 milestones |
| Dashboard tiles equal live calculation | Pass | Overdue 8, critical issues 2, deliverables 13 / 16 |
| Dashboard tile opens filtered records | Pass | Overdue drill-down listed 8 rows |
| Create project | Pass | New independent project and ID |
| Switch projects | Pass | Header and records change (5 issues vs 0) |
| Complete task updates dashboard | Pass | 1 of 125 applicable |
| Mark Not Applicable (reason required) | Pass | Denominator 125 → 124 |
| No applicable records shows "Not Applicable" | Pass | No false 100% |
| Add show space | Pass | Independent space with its own ID |
| Update deliverable keeps views consistent | Pass | Detail, checklist and workflow all show Awaiting Approval |
| New revision does not inherit approval | Pass | Complete → In Progress at Rev B |
| Technical completion ≠ milestone completion | Pass | P2-2 shows Awaiting Approval |
| Circular dependency detected | Pass | |
| Duplicate project | Pass | All-new IDs; 0 complete, 0 events, 0 approvals; spaces and N/A scope kept |
| Search tasks | Pass | "electrical" → Venue electrical order; focus kept while typing |
| Filter R / C / I | Pass | R = 17; C and I show an empty state (rows not in the spec) |
| Export project | Pass | 150 KB JSON, validates |
| Import project (as copy) | Pass | New ID, 138 tasks, space and dependency references intact |
| Invalid import | Pass | Rejected with field-level messages; malformed JSON rejected |
| Delete project | Pass | Wrong name refused; typed name confirmed |
| Reload | Pass | Restored from IndexedDB |
| Print report | Pass | 4-page PDF; event name and "Page n of N" on every page |
| Mobile 375 px | Pass | No page-level horizontal overflow on 13 pages |
| Every navigation item opens a page | Pass | 17 / 17 |
| No script errors | Pass | |

**Defect found and fixed during testing:** importing a copy of an existing project switched to the original instead of the copy. This is fixed and the test re-passed.

**Not tested here:**

- Persistence inside the Claude artifact viewer. The viewer may limit browser storage; the app says so in the sidebar and offers export.
- Printing from the Claude viewer. Printing is blocked there, so open the app standalone or from GitHub Pages to print.
- Real touch devices.
- Safari and Firefox.

## 7. Known limitations

- Storage is per browser, not a shared database. Back up with Export.
- There is no authentication and no multi-user access. Every change is recorded as "Local user".
- Prototype Book V0.5 has not been produced. It must be based on V0.4, which was not supplied. The app screens can serve as its working pages once V0.4 arrives.
- These are planned pages that say so, not working pages: Drawings & Documents, Schedule, Contacts, Labor & Equipment (R1.1); Systems & Show Ready (R1.2); TD Applications (R2.0).

## 8. Roadmap

- **1.0.x:** load the source workbooks; produce Prototype Book V0.5; add department and space task scoping rules.
- **1.1 Pre-Production:**
  - Schedule (list, calendar, timeline), with relative deadlines, a preview before recalculating, locked deadlines and ICS export
  - Document register with revisions
  - Contacts
  - Labor and equipment, requested vs confirmed, with shortage flags
  - Milestone approval roles per execution model
- **1.2 Field Execution:**
  - Systems Verified checks with evidence
  - Show Ready countdown (60-minute target)
  - Risk, decision and change-request registers
  - Mobile field checklists
  - Strike
- **1.3 Reporting:** the full Production Show Book builder, department reports, Tie Down packet and post-show report.
- **2.0 Shared Platform:** authentication, server storage, permissions, sync, audit log, and TD LED / PROJ / AUDIO / LIGHT / POWER / RIG / PHOTO JSON imports.

## 9. Changelog

**1.0.0 (2026-12-03)**

- First release: Foundation scope as listed in section 1.
- In-viewer file saves for JSON and CSV exports.
- Fixed: importing a copy now opens the copy.

## Release 1.1.0 (2026-12-04): Live Production Pilot

Built for the first live production pilot. The production data itself is kept outside this repository.

**Added:**

- **Import Center.** Change sets in JSON, or CSV staging, are held for review. Each proposal can be accepted, edited, deferred or rejected. A proposal that would change an approved or accepted record is held for individual review and needs a reason.
- **Production registers,** all built on one shared register engine:
  - Scope & Equipment, with separate technical approval, procurement, availability, PO and installation fields
  - Vendors, with quotation and PO status
  - Rider & Exceptions, with artist acceptance kept separate from venue, safety and engineering approval
  - Drawings & Documents, classified into 11 document types with traceability
- **Year-over-year comparison.** Flags additions, items missing from the current year, quantity changes, vendor changes, duplicates and unverified items. Historical items can be copied to the current year as Preliminary.
- **Assignments view,** with shared owners split by person and proposed owners flagged.
- **Dashboard section for production records,** with department, vendor, status and owner filters. It shows:
  - Open assignments and assignments by person
  - Equipment to verify, pending quotations and outstanding purchase orders
  - Labor confirmation and drawing status
  - Rider compliance and approved exceptions
  - Critical roadblocks and department readiness
- **New project fields:** featured artist, and the current phase as stated.
- **Three new reports:** Assignments by Person; Scope and Equipment Status; Rider Compliance and Exceptions.
- **Schema v2,** with migration from v1 on load and import.

**Tests:**

- `test/v11.py`: 18 of 18 pass
- `test/acceptance.py` (regression): 27 of 27 pass
