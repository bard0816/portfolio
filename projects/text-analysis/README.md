# Multilingual Text Analysis V2

A browser and command-line text analysis tool, rebuilt from Bard Lee's original Java TextAnalysisTool (character count, word count, common character, character/word frequency, unique words). Original Java source is kept unchanged.

## Run
No API keys, packages, database, or paid services. Node.js ≥20 with ICU/Intl.Segmenter for CLI/tests; modern browser with Intl.Segmenter for UI. Host the static `dist/` directory on any HTTP server, not file:// (native modules).

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```
Open http://localhost:8080. GitLab CI runs automated tests; do not advertise a live demo before real browser acceptance.

## Use
- Paste/enter text or import UTF-8 .txt/.md (Markdown is treated as raw text, not HTML). Max 100,000 UTF-16 code units / 400 KB file.
- Choose Traditional/Simplified Chinese, Japanese, English, Korean or German segmentation locale; the app does not automatically detect language. Mixed text can be analyzed using the chosen locale.
- Choose case-sensitive or insensitive counting. Enter optional comma/newline separated stop words, each exactly one segmented token.
- Analyze graphemes, word-like tokens, unique tokens, lexical diversity, ICU sentence segments, paragraphs, filtered counts; view ranked word/character/bigram/trigram frequencies and relative shares.
- Filter tables, page through results and click any term to find occurrences in context. Phrase search matches contiguous normalized word-like tokens within an ICU sentence, ignoring intervening punctuation/whitespace. Character search matches a single non-whitespace grapheme. Context preserves original text; offsets are zero-based UTF-16.
- Export matching frequency rows, all matching contexts, or a JSON summary + frequency tables.

## CLI
```sh
node text-cli.mjs --help
node text-cli.mjs notes.txt --locale ja --kind words --csv vocabulary.csv --json summary.json
node text-cli.mjs notes.txt --locale zh-TW --query 學習 --csv contexts.csv
node text-cli.mjs notes.txt --locale en --query e --mode character --csv character.csv
```
The CLI runs the same engine and refuses to overwrite output files. If requesting both CSV and JSON, each write is independent; a later output error will not undo an earlier file write.

## Definitions and limitations
- Unicode segmentation uses platform Intl.Segmenter / ICU; results can vary with runtime and language data versions. It is not a linguistic parser, vocabulary lemmatizer, tokenizer for any particular LLM, translator, grammar checker, or proficiency scorer. Numbers can be word-like tokens.
- Grapheme count approximates user-perceived characters and includes whitespace; non-whitespace count excludes whitespace clusters. Word keys and character keys are NFC normalized, case-folded when chosen (locale lowercasing). Accents and Chinese variants are not collapsed.
- Lexical diversity = raw unique token count / raw token count; N/A for zero words. It is sensitive to text length and not a measure of ability.
- Sentence count is nonblank ICU sentence segments, paragraph count is nonblank text groups separated by blank lines (LF/CRLF).
- Stop words are excluded from word frequency but not raw counts or context search. A bigram/trigram is a contiguous token window within one sentence, with no excluded stop words; punctuation between tokens is ignored.
- Frequency percentages are based on total occurrences of the selected category after configured exclusions, not on the filtered displayed subset.
- Documents are held only in memory. No network calls, tracking or localStorage. Exported vocabulary and contexts may contain confidential content; handle exported files appropriately.
- No PDF/DOCX reading, translation or automatic dictionary lookup. Long documents above cap must be split. This is intentional to preserve a dependency-free, local implementation.

## QA
See QA.md and tests-output.log. Core logic, filesystem CLI and DOM test-double flows passed. Actual Chromium executable is unavailable; real desktop/mobile browser acceptance is required before public deployment.
