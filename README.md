# sadsol. sec

**Cybersecurity education from first principles.**

A bilingual learning platform developed by [sadsol.](https://sadsol.ru/). Security foundations, networks, defensive security operations, authorized assessment, secure development and infrastructure engineering. Built to make each concept understandable through theory, original exercises, and practical verification instead of memorizing checklists.

> Work in progress. The full curriculum and release review are not yet complete. The repository is independent of sadsol. ml; no live deployment is included in this development checkpoint.

## Learning experience

- Russian and English lessons, open lectures with attributed sources, prerequisite-aware career routes, diagnostics and weekly study plans.
- Interactive local work: synthetic SOC event triage, network segmentation, subnet, transport and certificate review; access matrices; detection quality comparison; secure release gates; a four-component SBOM reconciliation exercise; DNS cache and TTL; risk register scoring; local workload JSON policy review; evidence-based configuration audits; network flow filters; DFIR timestamp correction and interval comparisons; RPO/RTO recovery planning; IaC plan review; SOC queues; Bash trace and formatting exercises; WebCrypto HMAC verification; local SHA-256 predictions; defensive access regression matrices; cloud storage review; parameterized SQLite queries, safe DOM text rendering, SOC SQL, Python and an educational terminal.
- Advanced Python checkpoints and independent alternatives for SOC, DFIR, secure deployment, cloud recovery, AI security and protective regression; three portfolio projects with CSV datasets, workbooks and checked computational deliverables.
- 21 career routes, 52 courses and 301 lessons, including 52 dedicated practicums of at least 2.5 hours. Eight new specializations: threat intelligence and hunting, identity and access management, defensive malware analysis, vulnerability management, mobile security, OT/ICS security, security architecture, and privacy engineering. Every career has three distinct professional labs (foundation, intermediate, advanced): 63 labs, 618 artifacts and 535 objective checks, with searchable evidence, bookmarks, artifact comparison, stage-by-stage verification and an exportable report. Foundation labs retain the relevant interactive workbenches. Lab flags are local completion markers, not credentials.
- Each lesson includes at least five distinct practice assignments (not counting knowledge-check questions), with 753 additional applied tasks and explanatory feedback. Practical work is paired with original bilingual theory, worked examples and explicit acceptance criteria.
- Each course finishes with a dedicated practicum and an expanded project with a saved workflow checklist. Knowledge checks, evidence-based scenario assessments, saved written assignments and self-review, projects with acceptance criteria, integrated Atlas, Cedar audit and Orchard Purple Team capstones, a skill profile based on saved practice outcomes, review scheduling and exportable progress.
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

For a static guest-only smoke test after building: `npm run prepare:static`, then generate local SEO for an explicitly approved origin using `node scripts/prepare-seo.mjs --origin=https://sec.example.com` and run `npx playwright test --config playwright.sec.static.config.ts`. Production deployment files remain draft until the domain and release are approved.

The default `npm test` runs the sec-specific unit and browser suite. Original engine tests are retained as upstream reference (`npm run test:upstream`); some refer to removed ML routes and are not claimed to pass for sec. Remaining transferable workflows still need release verification.

## Curriculum and contributions

Read [the curriculum coverage map](docs/CURRICULUM_COVERAGE.md), [the curriculum roadmap](docs/security-curriculum.md) and [the current development checkpoint](docs/SEC_PROGRESS.md). See the [theory and video update](docs/THEORY_AND_VIDEO_DEPTH.md), [verified lecture source selection](docs/LECTURE_SOURCES_2026-12-29.md), [lecture audit](docs/LECTURE_AUDIT_2026-12-29.md) and [advanced practice review](docs/ADVANCED_PRACTICE_REVIEW.md) for evidence and remaining gaps. See the [professional lab curriculum review](docs/PROFESSIONAL_CURRICULUM_REVIEW.md) and [career lab series](docs/CAREER_LAB_SERIES_2026-12-29.md) for the full scenario catalog, independent reviews and remaining teaching limitations. Course manifests under `content/courses/` distinguish actual lessons from planned content. Explanations, scenarios and projects are original; external lectures are linked or embedded in accordance with their source permissions. Verify attribution, use conditions, technical accuracy, both locales and expected outputs before contributing. Never include real credentials or data belonging to another person or organization.

## About

sadsol. is an independent technology studio. The project is intended for free education and transparent development. Licensing and public deployment details will be confirmed at release.

## Licensing

The code and original course materials are intended for open publication after the maintainers approve the licenses and review third-party notices. See [licensing decisions](docs/LICENSING.md). External lecture materials retain their original rights.
