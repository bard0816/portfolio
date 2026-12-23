# First release gate — 2026-12-22
Actual scope: rebuild Document Search and Customer Segmentation into locally usable products with static web versions, not add demo pages to a portfolio.

## Verified
- Node.js v24: 28/28 automated tests passed (see test output).
- Real command-line end-to-end: temporary UTF-8 documents → BM25 results → CSV; CSV input → clustering → CSV labels; overwrite refused; invalid input rejected.
- UI event flow with DOM test double: document import from file objects, query, view, CSV download, workspace export/restore, removal, invalid format and empty results; CSV import, feature selection, clustering, scatterplot drawing calls, downloadable labeled CSV, invalid k, clearing.
- Independently supplied documents tested in English, Chinese, Japanese, and normalized full-width text.
- Representative benchmark in this runtime: ~1.1 MB/10 documents index 100 ms; search 15 ms; 1,000 rows/three features/four clusters 45 ms. Not a general performance SLA.
- Both tools accept real user data with no example data required and no network calls in application source.
- ZIP should be validated after extraction using npm test.

## Not verified / not promoted
- Browser visual QA, real file picker, actual browser download, canvas appearance, mobile viewport and browser-specific behavior. Test double is not a real browser. Primary browser preview infrastructure failed. Therefore web versions remain candidates until proper browser E2E passes.
- No public deployment, no GitLab push, no paid API or third-party data, no claims of AI inference.
- Ancient Script GeoMap: 15/20 glyph entries were only source links, and fabricated source-link coordinates were displayed as geography; hold until record-level provenance and image rights are verified.
- Other prior prototypes: hold; do not recreate fake interfaces. Semiconductor v2: historical coordinates only; do not present as live supply-chain information. AI calligraphy generation: no free validated model yet. Do not invent assets or substitute a restricted API. All other historical files retained as-is, not deleted.
