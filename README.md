<div align="center">
  <img src="public/sec-mark.svg" alt="sadsol. sec" width="96">
  <h1>sadsol. sec</h1>
  <p><strong>Cybersecurity education from first principles.</strong></p>
  <p>Free · Bilingual · Local-first · Practice-driven</p>
  <p><a href="https://sec.sadsol.ru/">Learning platform</a> · <a href="https://sadsol.ru/">Studio</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>

## Learn by doing

sadsol. sec is an independent, Russian- and English-language cybersecurity learning platform. From networking, Linux, Python and SQL fundamentals to professional defensive security, secure software development, incident response and infrastructure engineering.

| Curriculum | Practice |
| --- | --- |
| 21 career routes | 63 professional labs |
| 52 courses | 52 dedicated assessed practicums |
| 301 lessons | 753 additional applied exercises |
| Russian and English | 2,849 review problems + 534 term cards |

Each topic connects theory, worked examples, selected lectures and practical assignments. Career paths combine prerequisite-based lessons with diagnostics, projects and a skills profile. Long-term review tracks mistakes and recommends relevant lessons, with learning progress saved on the device and optional account synchronization.

## What you can study

- Networking, Linux, programming, cryptography, HTTP and TLS.
- SOC, incident response, digital forensics, detection engineering and threat intelligence.
- Application security, security assessment methodology and defensive control verification.
- DevSecOps, cloud security, infrastructure hardening and supply-chain security.
- Identity and access management, vulnerability management, mobile and OT/ICS security, privacy engineering and security architecture.
- Purple Team exercises, defensive malware analysis and AI security.

Professional labs use prepared fictional environments and evidence. They teach assessment, mitigation and verification without interacting with live third-party targets.

## Platform features

- Adaptive onboarding, career routes, weekly goals and skill profiles.
- Interactive Python, SQLite, educational terminal and specialized security workbenches.
- Evidence review, professional case reports, project workflows and acceptance criteria.
- Automatic checks, spaced repetition, mistake tracking and progress export.
- Responsive interface, light and dark themes, and RU/EN content with shared progress.
- Original bilingual material and attributed external lectures.

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm ci
npm run content:sync
npm run dev
```

## Verify

```bash
npm run check
npm run content:check
node --test tests/*.test.mjs
npx playwright install chromium
npx playwright test --config playwright.sec.config.ts
```

See the [V11 assessment and review report](docs/PRACTICUM_REVIEW_V11.md) for coverage and measured results.

## Production

```bash
npm ci
npm run build:static
```

The build generates the frontend, pinned browser runtime, precompressed assets, public robots.txt and sitemap, and a compact account API. Nginx serves the frontend; Node.js and SQLite handle only account and progress data. Exercises run on the learner's device.

See [deployment documentation](docs/deploy-static/README.md) and [sec.sadsol.ru setup](docs/deploy-static/INSTALL-SEC.SADSOL.RU.md). Use the domain and account configuration appropriate to your deployment.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), [curriculum coverage](docs/CURRICULUM_COVERAGE.md), and [the curriculum roadmap](docs/security-curriculum.md). Lessons and review cards are structured in `content/`; code and expected outcomes should be reviewed in both languages before submission.

The project is developed by [sadsol.](https://sadsol.ru/), an independent technology studio.

## Licensing

The maintainers have not yet selected a formal license for the source code and original educational materials. External videos and resources retain the rights of their respective authors. See [licensing decisions](docs/LICENSING.md).
