# playwright-ai-tester

Playwright tests for the Publive dashboard, written by Claude via Cursor using the Playwright MCP.

## How it works

Claude (in Cursor) uses the **Playwright MCP** — already connected to Cursor — to explore the live dashboard, understand every real UI element by name and role, and write `.spec.ts` files directly. No external AI API keys required.

```
You tell Claude what to test
  └─▶ Claude navigates the app with Playwright MCP
        └─▶ Claude writes tests/your-flow.spec.ts
              └─▶ npm test  →  reports/
```

## Quick start

**1. Install dependencies**
```bash
npm install
npx playwright install chromium
```

**2. Configure credentials**
```bash
cp .env.example .env
# Fill in DASHBOARD_URL, DASHBOARD_EMAIL, DASHBOARD_PASSWORD
```

**3. Run tests** (after specs exist in `tests/`)
```bash
npm test
```

**4. View the HTML report**
```bash
npm run report
```

## Available scripts

| Command | What it does |
|---|---|
| `npm test` | Run all spec files in `tests/` |
| `npm run report` | Open the last HTML test report |

## Environment variables

| Variable | Description |
|---|---|
| `DASHBOARD_URL` | Base URL, e.g. `https://betadashboard.thepublive.com/v2` |
| `DASHBOARD_EMAIL` | Login email |
| `DASHBOARD_PASSWORD` | Login password |

## Adding new tests

Ask Claude in Cursor:
> "Use the Playwright MCP to explore the [feature] flow on the dashboard and write a test for it in `tests/[feature].spec.ts`."

Claude will navigate the live app, inspect real ARIA labels and roles, then write a spec file using only `getByRole`, `getByLabel`, `getByText` locators — no fragile CSS selectors.

For authenticated flows, ask Claude to add `tests/auth.setup.ts` as a Playwright `globalSetup` and save session state under `.auth/session.json`.
