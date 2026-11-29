# The Roadmap

A free, ad-free, login-free, non-commercial website for learning Islam through the Qur'an and the teachings of the Prophet Muhammad and his family. Lessons are short and sit along a path of fourteen tiers, paired with adaptive spaced-repetition review and a searchable scholarly glossary. Each lesson rests on a primary quote from a named source, followed by focused questions. There are no accounts, no database, no ads, and no payments. Progress stays in the learner's own browser.

Every quote is copied from its source and checked verbatim by a script. A lesson whose quote does not match stays hidden.

## Where things stand

- **178 lessons** exist in `content/` across **14 tiers** (`tier-1.json` through `tier-14.json`).
- **109 are visible today (`PREVIEW`)**, marked "Preview — under review": **94** Qur'an-verified lessons (checked against the Qara'i translation file), **14** tier checkpoints (`boss_checkpoint`), and **1** site-methodology lesson (`9.4.2`, `siteOnly`).
- **69 are hidden `DRAFT`**: **24** are fully written but await verification because their sources live on Al-Islam.org (which blocks automated readers), and **45** are stubs (title, objective, and candidate source with no quote yet).
- **0 are `APPROVED`** today. Only a person sets `APPROVED` after reading a lesson against its source.
- **20 placement questions** exist in `content/placement.json` (**14** visible covering Tiers 1–14).

See `docs/verify-report.md` for the live verification report and `MANUAL_FETCH.md` for checking Al-Islam.org sources locally. (`REWORK_REPORT.md` is kept as a historical pre-expansion snapshot.)

## Learning features & routes

- `/` — Universal scholarly introduction and entry points to placement or Tier 1.
- `/placement` — Adaptive placement quiz across Tiers 1–14.
- `/learn` — 14-tier zigzag learning path with tier-jump navigation, search and status filtering, mastery crowns, Daily Quests, and a Review Due card.
- `/lesson/[slug]` — Short sourced lesson flow (`SOURCE` card, `"View source"` peek drawer, non-penalizing `"Hint"` toggle, quote `"Bookmark"` toggle, and `SELECT` / `ORDER` challenges).
- `/review` — Smart Review hub with an adaptive 5-question spaced-repetition deck and a Saved Quotes tab.
- `/glossary` — Searchable and filterable glossary of 20 core Qur'anic and ethical terms across 4 categories, linked directly to verified lessons.
- `/sources` — Approved source catalog, live verification breakdown, quote-checking process, and licences.
- `/about` — Mission, universal non-sectarian framing, local-storage privacy note, and teacher boundary.
- `/settings` — Light/dark/system theme toggle, configurable Daily XP Goal (`20 | 50 | 100`), local statistics, and progress reset (`noindex`).
- Production SEO & PWA metadata: `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `opengraph-image`, `apple-icon`, per-route canonicals and Open Graph tags, and `WebSite` / `Course` / `LearningResource` JSON-LD.

## Run it

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Other commands:

| Command | What it does |
|---|---|
| `pnpm lint` | ESLint and a TypeScript check (`tsc --noEmit`) |
| `pnpm format` | Check formatting with Prettier (`prettier --check .`) |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm verify` | Check every quote against its source |
| `pnpm build` | Production Next.js build (`.next/`) |
| `pnpm build:static` | Static export into `out/` (supports `BASE_PATH` and `NEXT_PUBLIC_SITE_URL`) |
| `pnpm test:e2e` | Browser and axe WCAG 2 A/AA tests (Playwright against `pnpm start -p 3100`; run `pnpm build` first) |

Node 22 or newer and pnpm are needed.

## Verifying quotes

```bash
pnpm verify
```

For Qur'an quotes it looks inside `content/sources/en.qarai.txt` (Ali Quli Qara'i's translation, downloaded from Tanzil). For everything else it fetches the lesson's source page (at most one request a second, cached in `.cache/`), strips the HTML, and requires the quote to appear as an exact substring. Only spacing, curly versus straight quotation marks, and non-breaking spaces are ignored.

A quote that passes moves its lesson to `PREVIEW`. A quote that fails sends it back to `DRAFT`, and the script prints the slug, the locator, the expected quote, and the closest match on the page.

If a site refuses the script (Al-Islam.org currently does), open the page in your browser, save it as HTML, and put it at the path the script prints (`.cache/pages/<name>.html`). Run `pnpm verify` again and it will use your file. Each Al-Islam.org lesson's `url` also needs to be the exact page that holds the quote, not the book's index page.

## Adding a lesson

1. Add the lesson to the right `content/tier-N.json` (and update `content/placement.json` if needed). Copy the quote verbatim from the source. The shape is checked by `content/schema.ts`.
2. Run `pnpm verify`. If the quote matches, the lesson becomes `PREVIEW`.
3. Read the lesson against its source. When you are satisfied, change its `status` to `APPROVED` by hand.
4. Run `pnpm lint && pnpm format && pnpm test && pnpm build`, then commit.

The content rules every lesson follows are in `SYLLABUS.md` (Part 1) and enforced by `lib/banned.ts`.

## Folder map

```
app/manifest.ts      PWA web manifest (force-static, BASE_PATH-aware)
app/opengraph-image.tsx  Dynamic build-time Open Graph image (1200x630 PNG)
app/apple-icon.tsx   Dynamic build-time Apple touch icon (180x180 PNG)
app/sitemap.ts       Sitemap for public routes and verified lessons (never DRAFT or /settings)
app/robots.ts        Robots rules disallowing /settings and linking sitemap.xml
app/(marketing)/     Landing page, skip link, marketing header, and semantic footer
app/(main)/          Sidebar layout: learn, review, glossary, sources, about, settings
app/lesson/          Lesson quiz shell: header, challenge, card, footer, quiz, [slug]
app/placement/       Placement quiz across Tiers 1–14
components/          Sidebar, mobile nav, daily quests, review card, settings panel, ui/ primitives
content/             tier-1.json … tier-14.json, placement.json, schema.ts, sources/ (Qara'i file)
lib/                 catalog.ts, challenges.ts, content.ts, glossary.ts, lesson-ui.ts, path.ts,
                     placement.ts, progress.ts, review.ts, site.ts, text.ts, unit-theme.ts, banned.ts
scripts/             The quote verifier (verify-content.ts, verify-lib.ts)
store/               Zustand stores for progress, theme, and modals
e2e/, tests/         Playwright E2E / axe checks and Vitest unit tests
docs/                DEPLOY_VERCEL.md, verify-report.md, architecture.html, demo.mp4, screenshots/
```

## Deploying

See `docs/DEPLOY_VERCEL.md` for full production upload steps for both Vercel (`.next/`) and static hosting (`DEPLOY_TARGET=static pnpm build` -> `out/`, with optional `BASE_PATH` and `NEXT_PUBLIC_SITE_URL`). No live deployment is pushed automatically from this repository.

## Sources and licences

- Code: MIT (see `LICENSE`). Based on [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone) (MIT). All Duolingo-style branding, mascots, sounds, login, database, and payments were removed.
- Qur'an text: Qara'i translation, via [Tanzil](https://tanzil.net) (Ali Quli Qara'i's English translation). Tanzil's text is licensed CC BY 3.0 and must not be changed; its translations are for non-commercial use only.
- Al-Islam.org content (Nahj al-Balagha, Al-Sahifa al-Sajjadiyya, Al-Mizan, The Message, Maqtal al-Husayn) is used for non-commercial purposes with the permission of its copyright holders. This site stays free.

The site does not give rulings on how to practise. For practice, learn from a qualified teacher.
