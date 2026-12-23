# QA report — 2026-12-22

## Automated checks
Run `npm test`. Includes data validation, duplicate/invalid rows, combined multi-company filters, counts, coordinate boundaries, source-bearing CSV and spreadsheet formula protections. CLI tests launch Node subprocesses and check actual disk writes, BOM, errors, and overwrite refusal. UI tests mount the production app against DOM test doubles derived from actual HTML IDs: search, filter, compare, marker selection, source drilldown, export, reset and empty state.

## Acceptance not yet completed
Real browser (Chromium) startup fails: launcher exists, but executable /usr/lib/chromium/chromium is missing. No real-browser screenshot or browser click/keyboard/viewport E2E result claimed. Do not publish as verified.
A test-double does not validate rendering, layout, browser download permissions, mobile touch, keyboard or assistive technology behavior. Closely spaced geographic markers can overlap; regional view and accessible table provide alternate access. There is no basemap; grid is a coordinate visualization, not a geographic boundary map.

## Data provenance
Five primary source publications checked 2026-12-22; URLs are stored per source in catalog.js and exposed on each row and export. The data is a curated snapshot of selected manufacturer-listed locations. Source pages may change. No live operating status, factory count, production capacity or supply-chain relationships claimed. Regional and city coordinates are rounded manual approximations; not verified plant coordinates.

A repeatable real-browser script is included: `python tests/browser_acceptance.py` (requires Python Playwright and an installed Chromium; development-only, not a runtime dependency). It exercises desktop and mobile viewports, actual download, keyboard selection, source detail, filtering, reset and overflow. It must pass before web publication.

# Version 4 stock module QA
Production stock engine, CSV parsing, chart/event handlers against DOM doubles, comparison, workspace backups, mock API success/failure and CLI file-output are covered by the automated test suite. Synthetic fixtures are confined to tests, not served in dist/. Independently tested the CLI with 21 actual November 2026 TWSE 2330 closing observations (official monthly report https://www.twse.com.tw/exchangeReport/STOCK_DAY?response=html&date=20261101&stockNo=2330), checking return, MA20, sample annualized volatility and drawdown against Python statistics; all checks passed; 21 output rows. Source-derived historical test file is not bundled.
TWSE daily OpenAPI request timed out from this environment; no live request or browser CORS success claimed. Data access is explicitly experimental. Chromium is still missing its actual executable; real-browser acceptance remains pending, no public deployment.
Real-browser stock acceptance script: `python tests/stock_browser_acceptance.py`. It covers actual uploads, file downloads, chart data/metrics, comparison, persistence, backup, clear and mobile/desktop viewport overflow. It uses synthetic acceptance fixtures only. No claim that it has run successfully in this environment.
