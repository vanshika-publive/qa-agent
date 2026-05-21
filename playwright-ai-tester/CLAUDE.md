# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

A Playwright end-to-end test suite for the Publive dashboard (`betadashboard.thepublive.com`). The tests are written by Claude using the **Playwright MCP** — Claude navigates the live app, inspects real ARIA labels/roles, and writes tests using semantic locators rather than fragile CSS selectors.

## Commands

```bash
# Install dependencies and browsers
npm install
npx playwright install chromium

# Run all tests
npm test

# Run a single test file
npx playwright test tests/category-creation.spec.ts

# Run a single test by name
npx playwright test --grep "can create a category"

# Open last HTML report
npm run report
```

## Environment Setup

Create a `.env` file (see `.env.example`):
```
DASHBOARD_URL=https://betadashboard.thepublive.com/v2
DASHBOARD_EMAIL=your-email@example.com
DASHBOARD_PASSWORD=your-password
```

## Architecture

**Authentication flow**: `tests/auth.setup.ts` runs as a Playwright global setup — it logs in once and saves the browser session to `.auth/session.json`. All `*.spec.ts` tests load this saved session (`storageState`) to skip re-authentication.

**Test configuration** (`playwright.config.ts`): Chromium, headless: false, 60s timeout, no retries, JSON + HTML reporters, artifacts saved to `reports/`.

**Test structure**: Each spec navigates to a dashboard feature route in `beforeEach`, then has three tests: (1) list-view smoke check, (2) form-field smoke check, (3) full create-and-verify flow.

## Test Writing Conventions

- **Only semantic locators**: `getByRole`, `getByLabel`, `getByText` — never CSS selectors or XPath.
- **Unique test data**: Use `Date.now()` suffixes to avoid conflicts between runs (e.g., `PW Test Category ${Date.now()}`).
- **Waits**: Use `{ timeout: 15000 }` when waiting for newly created items to appear in lists.
- **Helper functions**: Extract repeated multi-step interactions (e.g., opening a combobox + selecting an option) into local helper functions within the spec file.
- URL assertion pattern after save: `await expect(page).toHaveURL(/\/feature-name$/)`

## Writing Tests for Complex Forms (e.g. Create Article)

Forms with many fields and validation constraints require a two-step approach:

**Step 1 — Inspect the form before writing the test.** Navigate to the form page via MCP and run `browser_evaluate` to extract real field constraints:

```js
Array.from(document.querySelectorAll('input, textarea, select')).map(el => ({
  label: el.labels?.[0]?.innerText || el.placeholder || el.name || el.id,
  type: el.type,
  maxLength: el.maxLength > 0 ? el.maxLength : null,
  required: el.required,
}))
```

Use this output to determine safe test data lengths and which fields are mandatory before writing any `fill()` calls.

**Step 2 — Use `safeFill` from `tests/helpers.ts` for text inputs on complex forms.** It reads the field's real `maxlength` from the DOM at runtime and truncates the value to fit:

```ts
import { safeFill } from './helpers';

await safeFill(page, 'Title', 'My Test Article Title');
await safeFill(page, 'Excerpt', 'Some excerpt text...');
```

Only use `safeFill` for forms where character limits are a known risk (article creation, rich content forms). Simple forms (category, tag) can continue using plain `locator.fill()`.

## Key Files

| File | Purpose |
|------|---------|
| `playwright.config.ts` | Browser config, timeouts, reporters, global setup |
| `tests/auth.setup.ts` | Login once, save session to `.auth/session.json` |
| `tests/*.spec.ts` | Feature tests (categories, tags, team members) |
| `.auth/session.json` | Saved browser session — do not commit credentials here |
| `reports/` | Test output: JSON results, HTML report, failure artifacts |
