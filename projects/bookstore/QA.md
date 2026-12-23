# Quality assurance — 2026-12-22

14/14 automated tests passed (Node.js 24). Tests exercise actual file-based CLI, event replay, CRUD, exact integer/BigInt valuation, oversell/negative balance rejection, duplicate SKU prevention, batch rollback, archive/restore, malformed backups, export formulas, persistent storage, import/export/backup/restore UI handlers against DOM test doubles, storage quota and cross-tab change failures. CLI launches separate Node processes with actual temporary filesystem data and checks lock and output-overwrite rejection.
 
The application starts empty; synthetic input is confined to tests. No real stock or values were invented.
 
Real browser executable is missing: Chromium launcher points to a non-installed executable. Browser acceptance script is included (requires Python Playwright + installed Chromium); run `python tests/browser_acceptance.py` when available. Visual layout, native input validation, browser downloads and mobile viewport are not claimed to have passed actual-browser acceptance. CLI tests pass; web UI behavior was exercised using test doubles. No deployment or GitLab push.
