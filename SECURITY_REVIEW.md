# Security review — portfolio v1.1 release candidate
2026-12-23 (Sydney)

Scope: source and generated static assets of nine apps; CLI, build, local server,
CSV/JSON/image inputs, storage, external connections, and regression tests.
This is a developer review, not an independent penetration test or a security certificate.

| Area | Finding / correction | Status |
|---|---|---|
| All HTML pages | Added restrictive CSP meta, no-referrer, script self-only, no object/base/form/frame/worker; only stock page allows TWSE origin. Inline styles remain necessary for charts/positions, no inline scripts. | Source tests pass; browser validation pending |
| DOM data | Current renderers use textContent/createElement, no detected innerHTML/eval sinks. Imported links are not executed; catalog links fixed to checked sources. | Static inspection; browser XSS probe pending |
| CSV exports | Escape control-prefixed/fullwidth formula-leading strings, preserve actual numeric fields. | Unit regression pass; spreadsheet variations remain |
| Customer segmentation, bookstore, stock CSV | Reject excessive columns/rows while parsing rather than after large allocations. Stock batch total 20 MB. | Regression pass |
| Calligraphy | PNG/JPEG/WebP header and image-size checks before native decode (16M pixels, max side 8192; 8 MB compressed). Mismatched MIME/invalid headers rejected. Reject animated WebP header; native codec still validates content. | Synthetic tests pass; actual decoder pending |
| Semiconductor | Explicit user-triggered TWSE fetch only; no cookies/referrer; redirect rejected; 10-second timeout and 5 MB streamed response cap; schema validated. Same checks used by CLI. | Mocked tests pass; actual endpoint not verified |
| CLI | Added regular-file size guards before reads, per-file and stock batch count limits, restrictive POSIX output creation permissions; stock provenance avoids absolute path. | Existing CLI regression passes |
| Local serving | Added serve_local.py: loopback only, known Host, no directory listing, no symlink traversal, MIME sniffing/frame/referrer/permission controls. | Local HTTP 200 expected, unexpected Host + directory listing both 403 |
| Data storage | Existing localStorage persistence retained, not encrypted, shared between apps on same origin. No authentication or multi-user isolation. | Accepted for personal/demo use ONLY; never enter sensitive data |
| Secrets / dependencies | Manual pattern scan of source and built files found no recognizable credential patterns. Node manifests have no runtime dependencies. Browser test tooling is separately installed; OS/browser, development dependencies and unknown secrets not independently audited. | Limited static check |
| Deployment | CI validates and builds only; Pages not enabled. Publish only site/; public deployment must verify HTTPS, headers (including CSP frame-ancestors as a response header if available), no private files, outbound requests, and GitLab permissions before release. | Pending |

111 automated tests passed (105 original plus 6 security cases), 42-file build.
Real Chromium browser unavailable in this environment. Python browser suite files
syntax checked; actual browser suites need to run on Mac with Playwright. They only
use synthetic data, temporary browser contexts and loopback servers; non-local
requests blocked. Test script may reveal more issues; do not claim successful
browser/security acceptance before running. Live market requests explicitly not tested.
Use the separate v1.1 folder; v1.0 preserved. No backup data or user-created files bundled.
OWASP reference: https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html
