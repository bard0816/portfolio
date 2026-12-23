# Bookstore Inventory V2

Rebuild of Bard Lee's CS2205 Unit 7 Bookstore Inventory (the original was a JSON book list with title, author, publication year, publisher, page count and availability). This original implementation adds an actual single-user inventory workflow. It starts empty because the old example availability Boolean does not establish a real inventory quantity or cost. All original files are preserved separately.

## Run
Requires Node.js 20+ for CLI/testing, and Python 3 or another static HTTP server for the web frontend. No database, paid API, or dependencies to install.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```
Open http://localhost:8080. The web version uses ES modules and requires an HTTP static server, not file://. It can run offline after serving locally. For GitLab commit this whole folder, including CI tests. Do not enable Pages until browser acceptance passes.

## Workflow
1. Choose currency before the first event (default AUD; other currencies supported). Costs are stored exactly as integer hundredths of a currency unit. Zero means zero cost, not estimated cost; use actual known data.
2. Add a unique SKU, title, author, optional publisher/year/pages, unit cost, reorder level and opening quantity.
3. Record stock receipts/issues with quantity and reference. Insufficient stock is rejected. Inventory is reconstructed by replaying the event log; edits cannot change stock directly.
4. Edit metadata, filter low inventory, search, page through records. Archive only zero-stock SKUs; restore archived records without changing stock. Adjustments can be recorded as a receipt or issue with a reason.
5. Import new SKUs using the downloadable CSV template. Duplicate SKUs or bad rows reject the entire batch. Export catalog/ledger CSV (all matching rows, not just page). JSON backup preserves the full event history; restore replaces the workspace after confirmation.
6. Data persists via localStorage and is saved before the UI commits a mutation. If storage is unavailable/quota exceeded, writes fail visibly. Avoid multiple tabs; the app checks for another tab's changes but browser localStorage is not a multi-user transaction database.

## CLI
Create an empty workspace file with `node inventory-cli.mjs shop.json init AUD`. Run `node inventory-cli.mjs --help` to list commands. Example metadata JSON (synthetic structure only): 
```json
{"title":"A Book","author":"An Author","publisher":"","year":0,"pages":0,"costCents":1500,"reorder":2}
```
```sh
node inventory-cli.mjs shop.json add BK-001 metadata.json 10
node inventory-cli.mjs shop.json receive BK-001 5 PO-001
node inventory-cli.mjs shop.json issue BK-001 3 SALE-001
node inventory-cli.mjs shop.json list
node inventory-cli.mjs shop.json ledger BK-001
node inventory-cli.mjs shop.json export-catalog catalog.csv
node inventory-cli.mjs shop.json export-ledger movements.csv
```
CLI has an exclusive workspace lock for mutations and same-directory atomic replacement. After an abnormal crash, inspect active processes before manually removing an orphan lock. Outputs refuse overwrites. CLI JSON workspace can be restored into the web app and vice versa. Use JSON backup instead of copying browser storage. No XML import/export; new JSON event schema and CSV replace the original static XML schema workflow.

## Scope & limitations
Single-user, single-store offline tool; no payment, order management, authentication, cloud sync, network sharing, tax, supplier accounts or financial accounting. Value uses current cost times current quantity, not FIFO or weighted-average. Events are append-only within the app but JSON can be edited externally; not a tamper-proof compliance ledger. 20,000 events maximum, 1,000 rows per CSV import, 100 rows per page. A valid JSON backup is necessary before browser storage removal.
 
See QA.md and tests-output.log for verification. The actual Chromium executable is unavailable, so real browser desktop/mobile acceptance is not yet completed; do not label this web build as released.
