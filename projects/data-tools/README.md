# Bard Data Tools v3

Two local-first, separately usable tools, rebuilt rather than copied from the earlier academic/demo versions. No external services, paid API, accounts, third-party dependencies, or network processing. The included examples are explicitly fictional and optional; actual user documents and CSV files are supported.

## Document Search
Indexes your own UTF-8 TXT, Markdown, CSV, JSON, and LOG files. BM25 relevance ranking, all/any/phrase matching, CJK word segmentation, source filename and excerpt, full document viewer, add/remove, workspace JSON save/restore, CSV export. Max 100 documents, 2 MB per file and 10 MB total; no PDF, image OCR, semantic embeddings, AI answers or internet crawling. Identical names are rejected instead of silently overwriting documents.

## Customer Segmentation
Import your own UTF-8 CSV (header required, max 1,000 rows, 60 columns, 2 MB); select 2–12 complete numeric features and 2–8 clusters. Standardized deterministic K-means, convergence checking, silhouette and inertia, cluster profiles, real scatterplot, data preview, labeled CSV. Invalid/missing values and constant features are rejected instead of guessed. Exclude ID columns. Descriptive clusters, not predictions or verified customer types.

## Run locally
Node.js 22+ for the CLI and test suite. No npm install or dependency downloads needed.

```sh
npm test
node search-cli.mjs --query "shipment delay" --mode all --out search-results.csv file1.txt file2.md
node segment-cli.mjs customers.csv --features Age --features Spending --clusters 2 --out labeled.csv
```

Repeat `--features` for every selected CSV column. Outputs are written only when requested and refuse to overwrite existing files. Use `--help` for commands.

For web use, serve the `dist/` folder via a static HTTP server (for example, Python 3: `python -m http.server 8080 --bind 127.0.0.1 --directory dist`), then open http://localhost:8080 in a modern browser. Do not double-click the HTML because browsers may block local ES module imports. The entire dist folder can later be hosted on GitLab Pages, without a backend. A GitLab CI test job is included, but no deployment has been configured or attempted. No files are automatically persisted in a browser: explicitly export a workspace or result before closing the page.

## Quality gate
See QA.md and tests-output.log. The actual CLI workflows and core algorithms passed; the UI flows were tested using a controlled DOM test double. Real-browser visual and interaction QA could not be run in the current execution environment (Chromium unavailable and managed preview route inaccessible), so the web edition is a release candidate, not a published/fully accepted website. No claim of actual privacy/security certification, performance guarantee for other hardware or complete historical portfolio migration.

Earlier projects are unchanged and remain archived until their own completeness gate passes. No unfinished app pages or external placeholders are included.
