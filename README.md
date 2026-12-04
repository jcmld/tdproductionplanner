# TD Production Planner (TD PLAN)

Production planning workspace for Technical Directors — part of the TD application family.

**Live app:** https://jcmld.github.io/tdproductionplanner/

- `index.html` — the complete app in one file (served by GitHub Pages; also works opened directly, offline)
- `src/` — TypeScript source (templates, core logic, demo data, UI, views, actions)
- `shell.html` — styles and page shell
- `build.sh` — compiles with `tsc` and inlines everything into `index.html`
- `test/acceptance.py` — Playwright acceptance tests (run `bash build.sh` first)
- `docs/RELEASE-1.0-REPORT.md` — architecture, schema, source reconciliation, test report, roadmap

Project data stays in each user's browser (IndexedDB) and is never sent anywhere. Use Export for backups.
Keep confidential source workbooks and real project exports out of this repository — it contains only fictional demonstration data.
