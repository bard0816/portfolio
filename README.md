# Bard Lee — consolidated software portfolio (release candidate)

One static website containing nine usable application candidates from ten retained original projects. Five earlier rebuilt originals and five newly rebuilt originals in one release package (clock + temperature share an app). The other twelve were deliberately excluded/held; see PORTFOLIO_STATUS.md. All original work directories/files remain untouched.

## Start locally
Requires Node.js 20+ for tests/build and Python 3 (or any static HTTP server) to serve. No npm dependencies or API keys required for core operation.
```sh
npm run test:all
npm run build
python3 serve_local.py
```
Open `http://localhost:8080`. The ready-made `site/` folder contains all nine linked application entry points. Browser ES modules need HTTP; do not double click individual HTML as file://. The portfolio is a directly runnable website, not just screenshots or descriptions.
 
## Included apps
- `projects/data-tools/`: document search and customer clustering, with CLI and tests.
- `projects/semiconductor/`: V4 manufacturing and historical stock analysis (import authorized CSVs; current open data probe experimental). 
- `projects/bookstore/`: inventory with transaction ledger and CLI.
- `projects/text-analysis/`: multilingual text and CLI.
- `apps/planner/`: empty local workspace, create/delete empty projects, task add/edit/delete/move, due dates, priority, search, overdue filter, completion stats, CSV export, backup/restore.
- `apps/library/`: empty local catalog, Book/DVD/Magazine, copy-level unique codes, checkout/renew/return, overdue filters, archive/restore, transaction CSV and backups. Renewal updates the current due date; this is not a full audit log of each renewal. Use anonymous borrower IDs.
- `apps/glyph/`: choose two PNG/JPEG/WebP images of one glyph, threshold/invert, crop dark (or light) foreground bounds, aspect-preserving nearest-neighbor resize to centered 128×128 masks, Dice and IoU and colored overlay, metrics JSON. No artist recognition or quality assessment, no reference data bundled. Threshold and scan quality affect results.
- `apps/utilities/`: exact Celsius/Fahrenheit/Kelvin conversion, seven time zones, stopwatch, laps, countdown. Device clock/Intl rules, countdown display only while tab is running; no background alarm or guarantee after closing.

Web data is local per browser origin; no accounts, shared DB, analytics, tracking or sync. Planner/library persistence is single-user single-tab; checks for storage changes and reports write failures, backups are essential. No commercial compliance promise. Static Pages hosting launches app code; user-imported data stays local and not in source repository. Semiconductor CSV historical data is not distributed.
 
## GitLab
Create a private GitLab project and commit this source tree, not raw user data. Use its project UI/upload or git CLI. `.gitlab-ci.yml` runs all five test groups and builds `site/` as an artifact; public Pages is intentionally disabled. Only enable Pages after headless browser and deployment acceptance and permissions review. All internal paths are relative, supporting project-subdirectory serving. Hosting limits/availability depend on GitLab's current plan; no paid runtime infrastructure is required by these apps. Do not commit personal loan records, imported price history, API keys, University team source, or employer code.

## Test status
`npm run test:all` runs 111 automated tests across new and previous code and checks static link/module references. `verification.log` records the last run. See `PORTFOLIO_STATUS.md` for the full 22-item scope and known limitations. No successful real Chromium E2E run yet; do not mark public release passed. New integrated browser acceptance script under `tests/browser_acceptance.py` needs Python Playwright and installed Chromium. Previous app-specific scripts remain under their source folders. 

## Security-hardened v1.1
See SECURITY_REVIEW.md. Run the browser acceptance on an installed Chromium through `python tests/run_browser_suite.py` inside the QA venv; network requests except local test server are blocked by the tests. Do not use personal data for testing.
