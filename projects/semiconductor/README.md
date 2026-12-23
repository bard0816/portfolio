# Semiconductor Footprint Explorer v4

A source-backed, static research tool for comparing manufacturer-listed production locations. This is not a trading dashboard or an exhaustive supply-chain database.

## Run

Requires Node.js 20+ for the CLI/tests and Python 3 (or any static HTTP server) for web hosting. No package installation, API keys, databases, or runtime third-party scripts.

```sh
npm test
node footprint-cli.mjs --help
node footprint-cli.mjs --company TSMC --company Micron --country Taiwan --out taiwan.csv
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Then open http://localhost:8080 in a browser. Use a static HTTP server rather than file:// because the frontend uses native ES modules. The data stays in the browser and does not call an API. Official source links require internet access.

## Functionality

- Search across company, city/region, country/market and stage (case/diacritic insensitive).
- Combine country and stage filters with any selection of companies.
- Compare filtered counts by company, geography and manufacturing stage.
- Plot approximate coordinates with world and regional views; select points or table entries for evidence.
- Export exactly the filtered subset to CSV with source URL, scope, coordinate precision and date. Empty results disable export.
- CLI supports identical filters, summaries, CSV export, and refuses to overwrite an existing file.

## Data boundaries and maintenance

41 company-location records from five manufacturer sources, checked 2026-12-22. Location names are extracted or normalized from published company lists. Coordinate values are manually estimated city/region reference points, rounded to 0.1 degree; they are not geocoded factory addresses or separately verified coordinates. Stage is only as listed in the source. Micron's profile does not assign process stages to each location; all Micron rows use unspecified. Intel's dated list may not reflect current operations; Rio Rancho omitted because of ambiguous fab/packaging classification in different company publications. TSMC listings include subsidiary fab locations, not necessarily current production. Omitted locations and companies are not evidence of absence. No risk score, live status, market share, capacity, or dependency relationships inferred.

`dist/catalog.js`: editable source ledger and location records. Each row refers to a manufacturer source. The UMC Japanese fab list includes individual city names. The GF January 2026 fact sheet lists four manufacturing cities. Add or update records only after checking source evidence; change that row's checked date (the add helper currently defaults to snapshot date). Update source scope if necessary; rerun all tests.

`dist/engine.js`: pure search, statistics, coordinate projection and CSV logic.

`dist/app.js`: DOM rendering and interactions. `footprint-cli.mjs`: real CLI with file export.

## GitLab

Commit this entire folder to a new project repository. The included CI configuration runs Node tests. It intentionally does not publish pages yet. After browser acceptance, serve `dist/` through GitLab Pages or another static host, subject to the provider's current quotas and terms. All application assets use relative paths, compatible with a project subdirectory. Do not publish as verified until real-browser acceptance is successful.

## QA

See QA.md and tests-output.log. Automated logic, CLI and DOM test-double tests passed. Real-browser visual/interaction acceptance remains pending because no functioning browser executable was available in the execution environment.

# Version 4: Stock analysis

Open `stocks.html` from the manufacturing page or click a company's stock analysis link. Seven instrument listings across five companies: TSMC (2330.TW, TSM ADR), UMC (2303.TW, UMC ADR), Intel (INTC), Micron (MU) and GlobalFoundries (GFS). ADRs and Taiwan listings are different instruments. Each uses its own currency.

## Get price history
- TWSE historical reports: https://accessibility.twse.com.tw/zh/trading/historical/stock-day.html — select 2330 or 2303, select a month and download CSV for your own authorized use. Repeat for months and import together under that instrument.
- US data: use a provider you have permission to use. The app links to Nasdaq historical pages for US instruments (download availability varies; not verified in this environment). The app supports ordinary Date,Close and Date,Adj Close CSV, plus Date,Close/Last with US dates and dollar-prefixed prices.
- TWSE open daily dataset: https://data.gov.tw/dataset/11549 — daily open data, not an entire historical series. The government's response at https://data.gov.tw/suggests/136936 distinguishes today's open dataset from sold historical files. TWSE terms: https://www.twse.com.tw/zh/terms/use.html. Historical prices are NOT bundled or automatically published with this repository.
- Experimental latest-close button fetches the documented TWSE endpoint https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL for 2330 and 2303 only, validates response dates and merges without overwriting conflicting prices. On a network/CORS error, use the CSV import instead. Live connection not verified; the execution environment request timed out. It returns one exchange-reported date, not live quotes or historical series; each new successful day can accumulate in your local workspace.
- User imports stay in local browser storage if available. JSON backup/restore and analysis CSV export are included. Do not upload private/licensed data to a public repository. No API key or paid hosting dependency.

## Use
1. Choose instrument and raw/adjusted basis. Choose one or several CSVs for that exact instrument. Optional source note.
2. Import; dates and positive closes are validated. Conflicts reject the entire import; identical dates/prices deduplicate. Adjusted close must exist explicitly.
3. Select date range, view returns, trailing 5/21 observation returns, moving averages 20/50/200, annualized volatility, max drawdown and price data.
4. Compare two or more instruments in the same basis and intersecting dates. Each series starts from 0%; local currency returns are not FX-adjusted. For all calculations, missing sessions are not inferred; observed close-to-close returns may span gaps. Moving averages use only selected range. Insufficient history yields no value, not zero.
5. Export a CSV or save workspace JSON.

CLI:
```sh
node stock-cli.mjs --symbol 2330.TW --basis close --file month1.csv --file month2.csv --out analysis.csv
node stock-cli.mjs --twse-daily --out daily.json
```
The second command is experimental and needs network access. Import its JSON via Restore workspace. Neither command overwrites existing output.

No claims of investment recommendation, total return independent of provider methodology, intraday quotes, automatic historical feed or FX conversion.
