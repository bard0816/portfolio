# QA — 2026-12-22

18/18 automated tests passed in Node.js 24 with ICU. Covered English, Traditional/Simplified Chinese, Japanese, Korean, German, accent normalization, grapheme clusters/emoji, case modes, stop-word behavior, token/phrase boundaries, overlaps, original UTF-16 context offsets, malformed UTF-8, empty/oversize documents, CSV formula escaping, JSON, stress test, actual CLI file I/O and overwrite refusal. A 91,000 UTF-16-code-unit document returned 14,000 tokens and 7,000 search hits. No text is uploaded or bundled as fake user input.
 
UI test doubles use the real markup IDs and production handlers. They cover pasted text, file loading, CSV/JSON output, filtering, context drilldown, pagination, stale output invalidation, unsupported file rejection, clear and setting changes. Real browser desktop/mobile visual and native file download/selection remain unverified because the execution environment's Chromium wrapper has no executable.
 
Real-browser acceptance script included: `python tests/browser_acceptance.py` requires Python Playwright and installed Chromium. No GitLab publication.
