# Course content

Courses live in `content/courses/`. The linear regression course demonstrates the current schema. Each course identifies its direction, module, and release. Keep course, lesson, and block identifiers stable across copy edits and translations. List prerequisite lessons earlier in the same module.

## Lesson blocks

| Type | Content |
| --- | --- |
| `theory` | Localized heading and plain-text explanation |
| `markdown` | Localized Markdown with embedded raw HTML and image tags disabled |
| `math` | LaTeX expression rendered with KaTeX |
| `code` | Python source example |
| `figure` | Local media with localized caption and alternative text |
| `link` | HTTPS reference with a localized label |
| `video` | Local video, subtitles in both languages, and a timed transcript |

Every lesson includes translated quiz prompts, choices, and explanations. The zero-based answer index is shared between languages. Cite sources in the manifest even where the course draws on them only as references.

Run `npm run content:check` and `npm run build` to validate the manifest and generate both language versions of the public lessons. Run `npm test` to verify learning flows and the executable Python exercise. Review the language pair and any claims or reused media before the pull request is merged.

## Catalog and prerequisites

Run `npm run content:sync` to regenerate the index automatically. Its `requires` array identifies recommended earlier courses; every course and lesson stays open. All course IDs and **all lesson IDs across the catalog** must be unique. Existing IDs must not be renamed: guest/account progress uses stable lesson IDs. The dynamic routes and prerender configuration expose the same course and lesson URLs for both languages without editing route definitions.

Open third-party lecture pages via `link` blocks on the appropriate lessons. Include the original course/instructor in `sources`; distinguish the language of a linked lecture from the interface language. Do not copy or rehost recordings without checking the license.

The current catalog covers 59 courses and 380 lessons across 12 directions. See [CURRICULUM.md](CURRICULUM.md).

## Python exercises

A lesson can contain an optional `exercise` object: globally unique stable ID, bilingual title, description, hint and explanation; Python starter and solution; 1–8 bilingual check labels and bounded Python expressions expected to evaluate to true. These checks run in the same isolated browser Worker as the learner code. The checks are educational feedback, not tamper-resistant certification. New exercises have separate saved drafts and evidence. The original MSE exercise ID maps to its old progress field to keep existing learners' work.

Exported progress now uses format version 2; the new application accepts both v1 and v2. Older versions of the application do not support new backups. Account and guest sync continue to use bounded schema-validated state.

## External lectures

The `youtube-lecture` block accepts an exact 11-character YouTube video ID, bilingual title, named author, original audio language and the HTTPS source page. The player is privacy-enhanced and click-to-load (no third-party connection before the learner requests it), with a separate original video link and course materials. Only link videos from verified publishers and check that embedding is permitted. Keep the source link available because external playback may be restricted by the publisher, country or browser. Do not download or rehost the media automatically.

## Modules, tables and interactive blocks

The optional `modules` array groups a course's lessons. Each module has its own stable ID, bilingual title and an ordered array of lesson IDs. The array must cover every lesson exactly once in curriculum order; older one-module manifests remain valid.

The `table` block has a caption, bilingual column labels and rows of bilingual cells; all rows must match the column count. The `linear-fit` block has a localized title, 2–100 numeric points and initial weight/bias. Its controls calculate actual predictions, residuals and MSE on the given points locally. It does not train a model or transmit data. Other visualizations need their own validated block type rather than raw scripts.

## Final projects

A course can publish one `project` with a globally unique ID, localized title, summary and ordered localized steps. An optional local CSV dataset is exposed as a download; include its source/terms or explicitly label synthetic data. An optional exercise uses the same browser test engine. Project checks run locally, and only a passing independent solution contributes to the verified-project count. A local project without an automated exercise remains available but is not presented as automatically verified.

## Authoring workflow and skills
Run `npm run content:sync` after adding a JSON file. This derives the static import index from validated file names and course prerequisites in curriculum order; no router changes are necessary. `npm run content:check` detects an out-of-date index. Keep authored examples small. Use `runtime: "local"` for examples requiring external Python libraries and `runtime: "browser"` for pure-Python examples; optional `expectedOutput` documents the output for verification. A runnable example uses the same bounded Worker as exercises and does not modify learner code or mastery. The contribution page provides the workflow in both languages. The skill graph receives a competency from every published exercise-backed lesson and derives prerequisite skill IDs from course and lesson dependencies. It never treats viewing content or simply marking it complete as mastery.

Run `python3 scripts/check-content.py --execute-reviewed` only on reviewed, trusted course sources to execute the Python reference solutions. CI checks syntax without executing unreviewed contributed code. The browser suite verifies representative exercises from every direction; `npm run test:curriculum` can check every solution in the browser runtime.

## Transfer tasks and local plots

A lesson can have an optional `transfer` exercise with the same schema as its primary exercise and a different globally unique ID. It checks the same competence on a different problem. Passing an alternate independently can provide practice evidence even after viewing the original solution. Viewing the alternate solution also marks that alternate assisted rather than independent.

The built-in Python `plot(points, kind="line" | "scatter" | "bar", title="", xlabel="", ylabel="")` and `histogram(values, bins=10, title="", xlabel="")` APIs produce bounded numeric plot data, not arbitrary HTML. Up to 6 charts, 200 points per chart and 40 histogram bins. The browser renders SVG and a table of actual results. The shared trusted helper is used by both the isolated runtime and reviewed-content checks. Exported notebooks that use the helpers include a Matplotlib adapter for local execution. The built-ins are not the entire Matplotlib API.
