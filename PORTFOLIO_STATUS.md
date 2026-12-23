# Bard Lee — consolidated portfolio assessment
Date: 2026-12-22 (Australia/Sydney)

22 original projects reviewed. 10 originals retained in 9 functional candidate web apps (clock and temperature combined). 12 originals not included: 4 held for missing data, code or permissions; 8 excluded from this release scope. Original files untouched. This is a completed triage/integration pass, not a claim that all 22 were rewritten or published.

| Original | Decision for current release | Reason / verification |
|---|---|---|
| Ancient Script GeoMap | HOLD | Real source-backed glyph records, image rights and geographic provenance insufficient; no demo-only substitute. |
| Calligraphy Generator | EXCLUDE | Paid API / unverified local model and licensed training data; free font rendering would not be equivalent. |
| Calligraphy Compare | RETAIN (narrowed) | Two user-uploaded glyphs, normalized ink threshold, actual Dice/IoU and overlay; no master attribution, stroke-order or quality scoring. No third-party artwork distributed. |
| Bopomofo Helper | EXCLUDE | Limited corpus and Windows global IME hotkeys cannot be reproduced as a complete ordinary static web app; preserve original privately. |
| Semiconductor Intelligence | RETAIN | V4 source-linked location catalog and historical CSV stock analytics. No live feed guarantee; current endpoint experimental. |
| Robot Runner | EXCLUDE | Prototype uses recognizable asset design and gameplay/environment runtime not fully verified. No exact recreation. |
| Robot Screensaver | EXCLUDE | Prototype assets/rights and desktop integration; browser animation is not a true OS screensaver. |
| Sydney Dev Track | HOLD | Existing site not exported as independent source; may contain private job-related records. |
| Search engine / crawler | RETAIN (narrowed) | V3 local-document search. Network crawler not offered as a web feature. |
| BoostDraft XML Validator | HOLD | Private source not recovered; employer assessment permission needed. |
| USU student membership | HOLD | Team coursework, backend/database and disclosure permission unresolved. |
| Java Weather | EXCLUDE | Real live external API availability and full GUI not validated; no fake forecasts. |
| Java Chat | EXCLUDE | Local Java TCP prototype worked, but true shared chat needs a running backend and public security validation, not static hosting. |
| Java Library Catalog | RETAIN | Local physical-copy catalog, checkout, renew, return, status, overdue, exports and backup. |
| Java Text Analysis | RETAIN | V2 multilingual text analysis, file/CLI/CSV/JSON. |
| Java Simple Clock | RETAIN / MERGED | World clock, stopwatch and countdown in utilities app. |
| Customer Segmentation | RETAIN | V3 user CSV, standardized k-means and evaluation. |
| Travel Blog | EXCLUDE | Coursework/personal travel content, lower portfolio priority, not an operational tool; preserve private. |
| Contact Form | EXCLUDE | Real sending requires a service/endpoint; no fake submission confirmation. |
| Temperature Converter | RETAIN / MERGED | Celsius/Fahrenheit/Kelvin with physical lower bound validation. |
| To-Do List | RETAIN | Local project planner, CRUD, board, dates, filters, progress and backup/export. |
| Bookstore Inventory | RETAIN | V2 persistent stock ledger with CLI and web UI. |

## Verification
Root batch: 14/14 automated tests. Imported data-tools 28/28, semiconductor 31/31, bookstore 14/14, text analysis 18/18. Total: 105/105.
Static production build: 41 files; internal HTML links and relative import paths verified. Local HTTP smoke test: portfolio root and nine app entry paths all responded 200. (Stock-analysis subpage is additionally part of Semiconductor.)
Private image fixture validation: actual previous four grayscale reference/practice image arrays processed; same-image Dice=1 and cross-image values differed. This is not artist identification accuracy; fixture source images not included.
No reactive framework, API credentials, or DB dependency for core static functionality. Real browser remains unavailable: /usr/bin/chromium wrapper exists but /usr/lib/chromium/chromium executable missing. Actual desktop/mobile browser navigation, image decoding, native downloads and deployed page acceptance remain pending. Original projects contain extra browser acceptance scripts. GitLab upload/Pages deployment not performed. CI validates, not publishes.

Remote browser attempt: connection refused to local test server; full browser acceptance not performed.

## v1.1 security hardening (2026-12-23)
See SECURITY_REVIEW.md. 111/111 core/security tests and 42-file static build passed.
Real browser suite and formal public deployment remain pending. The previous
v1.0 snapshot and user files have not been overwritten.
