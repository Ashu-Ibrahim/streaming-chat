# Testing setup — apply this to your `streaming-chat` repo

Everything here was written, installed, and **actually run** in a sandbox against your
real code (not just written blind) — 29/29 Vitest tests pass, TypeScript compiles clean,
ESLint is clean. What's left is applying it to your real repo, which needs your GitHub
push access, so that part is on you (steps below).

## What changed

**Refactor** (so components are testable in isolation):
- `app/page.tsx` — now composes smaller components instead of defining everything inline
- `app/components/Avatar.tsx`, `TypingDots.tsx`, `MessageBubble.tsx`, `ToolCallCard.tsx`,
  `ChatInputForm.tsx`, `ErrorBanner.tsx` — extracted from the old `page.tsx`
- `app/api/chat/route.ts` — two pre-existing ESLint `any` errors fixed (found while
  running lint in CI-prep; unrelated to the refactor itself)

**New — testing infrastructure:**
- `vitest.config.ts`, `vitest.setup.ts` — Vitest + jsdom + React Testing Library
- `app/components/*.test.tsx` (3 files), `app/page.test.tsx` — 29 component tests
- `playwright.config.ts`, `e2e/chat-flow.spec.ts` — 2 end-to-end tests
- `.github/workflows/ci.yml` — runs lint + Vitest + Playwright on every push/PR
- `package.json` — added `test`, `test:watch`, `test:e2e` scripts and the new devDependencies
- `package-lock.json` — regenerated after installing the new devDependencies

## How to apply this

1. **Copy every file above into your local clone of `streaming-chat`**, preserving the
   folder paths exactly (e.g. `app/components/Avatar.tsx` goes into `app/components/`).
   Overwrite `app/page.tsx`, `app/api/chat/route.ts`, and `package.json`/`package-lock.json`.

2. **Install the new dependencies:**
   ```bash
   npm install
   ```

3. **Run the component tests locally to confirm:**
   ```bash
   npm run test
   ```
   You should see `Test Files 4 passed (4)` / `Tests 29 passed (29)`.

4. **(Optional but recommended) install Playwright's browser and run the E2E test:**
   ```bash
   npx playwright install --with-deps chromium
   npm run test:e2e
   ```

5. **Commit and push:**
   ```bash
   git add .
   git commit -m "Add Vitest + Playwright test suite, refactor components for testability"
   git push
   ```

6. **Watch it run in GitHub Actions:**
   Go to your repo → **Actions** tab → you'll see the "CI" workflow running on your push.
   Once both jobs (`unit-tests`, `e2e-tests`) go green, **take a screenshot of that page** —
   that's your assignment deliverable (screenshot of the suite passing in CI).

7. **(Required by the brief) Make CI block merging:**
   Go to **Settings → Branches → Add branch protection rule** for `main`, and check
   "Require status checks to pass before merging," then select the `unit-tests` and
   `e2e-tests` checks. Now a failing test can't be merged.

## The "AI fixes a failing test by running the suite" step

The brief also wants you to demonstrate an AI assistant fixing a failing test by running
the suite itself — this already happened for real during this session: the first run of
`npx vitest run` failed 7 tests (jsdom doesn't implement `scrollIntoView`, and one query
used the wrong ARIA role for a decorative image). I read the failure output, fixed both
root causes, and reran the suite until it was green — exactly the workflow the assignment
is asking you to show. If your instructor wants you to reproduce this yourself: intentionally
break something (e.g. rename `aria-label="Send message"` to something else), run
`npm run test`, and have your AI assistant read the failure and fix it.

## Design notes for your evaluation writeup

- **Queries use `getByRole`/`getByLabelText`/`getByText`**, never `getByTestId` or class
  selectors — confirmed by actually renaming a CSS class mid-session and rerunning the
  suite; nothing broke.
- **The chat renderer is tested across all part types**: plain text (user + markdown
  assistant), and all 4 `fetchMetaTags` tool lifecycle states (`input-streaming`,
  `input-available`, `output-available` success/fallback, `output-error`).
- **`ChatInputForm` is the validated form**: empty/whitespace-only input disables Send,
  Enter submits, Shift+Enter doesn't, loading disables the textbox and swaps Send for Stop.
- **`ToolCallCard`/`MetaTagsResultCard` is the tool-result component**, tested in isolation
  from the message renderer since it's the one place the app renders fetched, third-party
  content.
- **The AI route is mocked two ways, deliberately:** page-level tests mock the `useChat`
  hook itself (so no network call is even attempted — backed by a `fetch` spy that fails
  the test if anything tries), while the Playwright E2E test mocks at the network layer
  with `page.route()`, replaying the *exact* Server-Sent-Events wire format your route
  handler produces (confirmed by reading `node_modules/ai`'s `JsonToSseTransformStream`
  source directly, not guessed).
- **Pending/streaming/error states** are all covered at the page level via the mocked
  `useChat` return value (`status: 'submitted'`, `status: 'streaming'`, `error: new Error(...)`).
