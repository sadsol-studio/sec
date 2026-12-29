# sadsol. sec

**Cybersecurity education from first principles.**

A bilingual learning platform developed by [sadsol.](https://sadsol.ru/). Security foundations, networks, defensive security operations, authorized assessment, secure development and infrastructure engineering. Built to make each concept understandable through theory, original exercises, and practical verification instead of memorizing checklists.

> Work in progress. The full curriculum and release review are not yet complete. The repository is independent of sadsol. ml; no live deployment is included in this development checkpoint.

## Learning experience

- Russian and English lessons, open lectures with attributed sources, prerequisite-aware career routes, diagnostics and weekly study plans.
- Interactive local work: synthetic SOC event triage, network segmentation, subnet, transport and certificate review; access matrices; detection quality comparison; secure release gates; a four-component SBOM reconciliation exercise; local SHA-256 checks; parameterized SQLite queries, safe DOM text rendering, SOC SQL, Python and an educational terminal.
- Knowledge checks, evidence-based scenario assessments, projects with acceptance criteria, a skill profile, review scheduling and exportable progress.
- Separate guest and account progress. No student-supplied code executes on the application server. Security exercises use fictional data, prepared records, and defensive controls; they never interact with live targets.

## Architecture

React Router · TypeScript · Vite · React · SQLite · isolated browser Workers · Pyodide · Node.js. The production architecture will use static frontend files served by Nginx plus a separate loopback account/progress API.

## Development

Requires Node.js ≥ 22.13 and npm.

```bash
npm ci
npm run content:sync
npm run dev
```

Verification for the current security-specific development checkpoint:

```bash
npm run check
npm run content:check
node --test tests/*.test.mjs
npx playwright install chromium
npx playwright test --config playwright.sec.config.ts
npm run build
```

The original engine's ML-specific tests are retained as upstream reference. The sec browser suite is being expanded to cover every transferable workflow; full release verification is not yet claimed.

## Curriculum and contributions

Read [the curriculum roadmap](docs/security-curriculum.md) and [the current development checkpoint](docs/SEC_PROGRESS.md). Course manifests under `content/courses/` distinguish actual lessons from planned content. Explanations, scenarios and projects are original; external lectures are linked or embedded in accordance with their source permissions. Verify attribution, use conditions, technical accuracy, both locales and expected outputs before contributing. Never include real credentials or data belonging to another person or organization.

## About

sadsol. is an independent technology studio. The project is intended for free education and transparent development. Licensing and public deployment details will be confirmed at release.
