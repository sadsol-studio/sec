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

Run `npm run build` to validate the manifest and generate both language versions of the public lessons. Run `npm test` to verify learning flows and the executable Python exercise. Review the language pair and any claims or reused media before the pull request is merged.
