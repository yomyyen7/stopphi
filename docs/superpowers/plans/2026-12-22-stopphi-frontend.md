# StopPhi Frontend (tasks 1 to 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Fix the share leak, then ship the design system, the annotated result and the example messages.

**Architecture:** Native ES modules served as static files, no build step. `check.js` owns the flow, `result.js`
only renders, `highlight.js` is pure logic. The service worker receives Android shares on the device.

**Tech Stack:** HTML, CSS, JavaScript, service worker, `node --test` (Node 22+). No dependency.

**Spec:** `docs/superpowers/specs/2026-12-22-stopphi-frontend-design.md`

## Global Constraints
- Only `frontend/` and `docs/` change. The API contract stays as is.
- Code and commits in English; every interface text in EN and FR.
- No user message in a URL, a log or a server-side store. Messages are inserted with `textContent`.
- Tap targets of at least 44 px; body text of at least 16 px; works at 360, 768 and 1280 px.
- No control for a feature that does not exist yet: the navigation arrives with History / How it works,
  the screenshot button and image sharing arrive with OCR.
- One stacked branch per task, because pull requests cannot be opened yet.

## Review Focus
1. Link followed by punctuation or in brackets: the mark covers the link only (Task 3).
2. Message containing HTML: shown as text, never executed (Task 3, browser).
3. Long unbroken link at 360 px: wraps, no sideways scroll (Task 3, browser).
4. Language switched while a check is running: the latest request wins (Task 2, browser).
5. App installed with the old share target: the message still does not reach the server (Task 1).

### Task 1: Private share (`albert/share-privacy`)
**Files:** modify `manifest.webmanifest`, `sw.js`, `app.js`; test `tests/sw.test.js`
**Produces:** `POST /share` handled in the service worker; cache `stopphi-share`, key `/shared-message`; redirect to `/?shared=1`.
- [x] Failing tests: a share is stored locally and redirects with 303 to a URL without the message; `/?text=secret`
  is requested from the network as `/`; nothing with a query string is cached; `/api/` and `/docs` are not intercepted.
- [x] Implement. App files come from the cache first and refresh in the background, so the app opens while Render sleeps.
- [x] The page reads the shared message once, deletes it, and cleans the address bar.
- [x] Run `node --test frontend/tests/*.test.js` and `pytest`, check a real share POST in Chrome, commit.

### Task 2: Design system and modules (`albert/design-system`)
**Files:** rewrite `index.html`, `styles.css`, `app.js`; create `js/i18n.js`, `js/api.js`, `js/check.js`, `js/result.js`, `js/share.js`; test `tests/i18n.test.js`
**Produces:** `t()`, `getLang()`, `setLang(lang)`, `applyTexts()`; `analyze(text, lang) -> Promise<Analysis>`;
`renderResult(text, analysis)`; `setMessage(text)`, `check()`; `takeSharedMessage() -> Promise<string>`.
- [x] Failing tests: EN and FR have the same keys; every `data-i18n*` key in `index.html` exists; every `js/` file is in the service worker shell.
- [x] Implement the sheet, the header, the result view and the Back button (Back keeps the text, "Check another message" clears it).
- [x] An empty message and a blocked clipboard each show their own text.
- [x] Check at 360, 768 and 1280 px in EN and FR, commit.

### Task 3: Annotated result (`albert/annotated-result`)
**Files:** create `js/highlight.js`; modify `js/result.js`, `styles.css`; test `tests/highlight.test.js`
**Produces:** `PATTERNS: Record<string, string>`; `annotate(text, keys) -> { segments: {text, numbers}[], order: string[] }`.
- [x] Failing tests: patterns equal those of `backend/app/indicators.py`; segments joined give the original text;
  `$500` and `bit.ly/gift-xx` are marked whole; only requested keys are marked; an overlap keeps the longest passage;
  a clue with no passage of its own shares the number spot of the passage that covers it.
- [x] Implement, render marks and numbered clues, animate them once in under a second, respect reduced motion.
- [x] Browser check of the HTML, long link and no-clue cases, commit.

### Task 4: Example messages (`albert/example-buttons`)
**Files:** create `js/examples.js`; modify `index.html`, `js/check.js`, `js/i18n.js`, `styles.css`; test `tests/examples.test.js`
**Produces:** `EXAMPLES: { en: {title, kind, text}[], fr: {title, kind, text}[] }`, four per language.
- [x] Pick texts absent from `data/messages.csv` whose live verdicts are 2 scam, 1 suspicious, 1 safe in each language.
- [x] Failing tests: four per language, all fields filled, texts within 5000 characters and absent from the training data.
- [x] One tap fills the sheet and runs the check. Verify the eight verdicts through the interface, commit.
