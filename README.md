# gh-spotlight

Generate GitHub profile and statistics cards as crisp, 1520 × 1160 PNGs, or 1520 × 1400 with streak stats enabled. Built with Next.js App Router, strict TypeScript, Primer colors and Octicons, Satori, and resvg. No browser is used for image generation.

## Run locally

Use Node.js 22 LTS or newer and npm.

```sh
npm ci
cp .env.example .env.local
# Set GITHUB_TOKEN in .env.local
npm run dev
```

Open http://localhost:3000. The initial playground uses **explicit sample data** so it works before configuring GitHub. Submit a username to request live data. Shareable embed snippets always point to live data; downloading the demo produces a labeled sample card.

Create a personal access token at https://github.com/settings/tokens. A classic token with no additional scopes can read public profiles. For fine-grained tokens, grant access appropriate to the public repositories you want to read. Keep the token on the server; never prefix it with NEXT_PUBLIC_. Use a dedicated token and rotate it as needed.

```sh
npm test
npm run typecheck
npm run build
npm start
```

## Image API

```text
GET /api/card?user=octocat&theme=dark
```

| Parameter | Default  | Accepted values                                                             |
| --------- | -------- | --------------------------------------------------------------------------- |
| `user`    | Required | GitHub handle, 1–39 letters, digits, or internal hyphens                    |
| `theme`   | `light`  | `light`, `dark`, `dark_dimmed`, `light_high_contrast`, `dark_high_contrast` |
| `hide`    | Empty    | Comma-separated `bio`, `languages`, `frameworks`                                          |
| `border`  | `true`   | `true`, `false`                                                             |
| `streak`  | `false`  | `true` adds current streak, longest streak, and all-time contributions       |
| `radius`  | `8`      | Integer 0–32, in logical pixels                                             |
| `demo`    | `false`  | `true` renders labeled fixed sample data without GitHub access              |

Unknown parameters and invalid values return JSON with status 400. Success returns `image/png` at 1520 × 1160 (760 × 580 logical pixels), or 1520 × 1400 (760 × 700 logical pixels) with `streak=true`, with:

```text
Cache-Control: public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400
```

Missing users return a Primer error PNG with HTTP 200 and `X-Card-Error: 404`, allowing README image proxies to display the message. Rate limits return a PNG with HTTP 429 and `Retry-After: 60`. Missing server configuration returns 503; upstream failures return 502. Error responses use `no-store`. PNG rendering failures return JSON with 500.

Embed on your own deployment (replace the domain):

```md
![GitHub Stats](https://your-domain.example/api/card?user=octocat&theme=dark)
```

```html
<img
  src="https://your-domain.example/api/card?user=octocat&amp;theme=dark"
  alt="GitHub Stats"
  width="760"
  height="580"
/>
```

## Theme previews

Bundled previews use labeled sample data. Regenerate them with `npm run previews`.

| Light                                      | Dark                                                            |
| ------------------------------------------ | --------------------------------------------------------------- |
| ![Light](public/previews/light.png)        | ![Dark](public/previews/dark.png)                               |
| Dark dimmed                                | Light high contrast                                             |
| ![Dimmed](public/previews/dark_dimmed.png) | ![Light high contrast](public/previews/light_high_contrast.png) |

![Dark high contrast](public/previews/dark_high_contrast.png)

The first three token maps match the project brief. High-contrast tokens are sourced from `@primer/primitives@11.10.0` functional themes. See [Primer primitives](https://primer.style/product/primitives/). This is an independent project, not a GitHub product.

## Contribution streaks

Enable **Show streak stats** in the playground, or append `&streak=true` to an image URL:

```text
GET /api/card?user=octocat&theme=dark&streak=true
```

![Dark card with contribution streaks](public/previews/dark-streak.png)

The expanded card keeps the existing profile, metrics, and languages and adds a theme-aware contribution panel. Current streak is highlighted alongside the longest streak, date ranges, and total contributions. HTML embeds use height `700` when enabled.

A streak counts consecutive UTC calendar dates with at least one contribution. An unfinished today does not break a run ending yesterday. Longest streak and total contributions use all contribution years reported by GitHub, including runs across year boundaries. Ties keep the earliest longest streak. Empty activity shows zero and an invitation to start a streak. Counts reflect the contribution calendar available to the server token, including restricted counts when GitHub exposes them; they are not limited to commits.

Streaks are off by default. Enabling them adds one calendar request per contribution year (plus the current year if absent), separate from repository pagination. A failed history request returns an error card rather than partial streak totals. Live data still requires `GITHUB_TOKEN`; sample streaks are fixed and explicitly labeled. GitHub documents the underlying fields in its [GraphQL contribution calendar reference](https://docs.github.com/en/graphql/reference/users#contributioncalendar).

## Frameworks and libraries

The expanded card places a top-five frameworks and libraries panel below the language bar, with a local brand icon, repository count, and compact horizontal bar per technology. Percentages use all public, non-fork owned repositories as the denominator; a repository can use several technologies, so percentages do not sum to 100. The taller layout leaves room for a future pair of compact activity metrics above the footer. Most active weekday and peak commits are not implemented yet.

The server inspects supported **root-level files on the default branch**: package.json, package-lock.json, npm-shrinkwrap.json, yarn.lock, pnpm-lock.yaml, requirements.txt, pyproject.toml, poetry.lock, uv.lock, Pipfile, Pipfile.lock, composer.json, and composer.lock. A curated package-to-technology catalog covers 24 common JavaScript, Python, and PHP frameworks/libraries. Each technology counts once per repository, even across multiple files or package aliases such as React and React DOM. Development and indirect dependencies count when recorded. This measures repository adoption rather than time spent, proficiency, or source-code volume.

Nested-only workspace manifests, other ecosystems, unsupported packages, and requirements includes are not scanned. Invalid files are ignored. When GraphQL truncates a large file, the server downloads the complete immutable blob through GitHub's REST API before parsing it. A failed download returns an error card instead of silently reporting partial contents. No matches displays an empty state. Scanning adds one GraphQL request per five repositories, in sequential batches, plus one REST request per truncated file. Icons are bundled from Simple Icons (CC0), with no runtime CDN access. See GitHub's [Blob reference](https://docs.github.com/en/graphql/reference/git#blob) and [REST blob API](https://docs.github.com/en/rest/git/blobs#get-a-blob).

The panel is enabled by default. Use the playground toggle or append `hide=frameworks` to hide it; hiding controls rendering and still fetches dependency data. Sample cards use fixed, labeled counts. Regenerate all theme previews with `npm run previews`.

## Data semantics

The GraphQL request includes the profile, status, followers, lifetime PR/issue counts, current UTC-calendar-year commits and contributions, and public non-fork owned repositories. Stars sum those repositories. Languages aggregate byte counts for the ten largest languages in each repository, then show the five largest aggregate languages; they are not a measure of developer proficiency.

Profile and language data for up to 100 repositories use one GraphQL request, followed by dependency-file requests in batches of five repositories. Larger profiles paginate because GitHub limits connection page sizes to 100; silently truncating would produce incorrect stars. A 10,000-repository safety limit returns an error instead of partial totals. The avatar is downloaded separately from GitHub's avatar host and embedded as a data URI. Avatar download failure falls back to an Octicon.

Fonts are bundled in `public/fonts`, with their licenses. Runtime card generation never fetches remote fonts. Satori uses flexbox and inline SVG paths; resvg rasterizes SVG at 2×. The native renderer is listed in `serverExternalPackages`, and fonts are included in Next.js output tracing. Deploy using the **Node.js runtime**, not Edge or a static export. Set `GITHUB_TOKEN` in your deployment's secrets configuration.

The API's cache headers assume a cache-aware hosting platform/CDN; plain `next start` does not provide a shared CDN cache. Put a cache and request-rate controls in front of a publicly exposed deployment to protect your GitHub quota. Private contributions and repositories are intentionally excluded from repository totals. The application never prints the token or returns GitHub's raw error payloads.

## Structure

- `src/lib/github.ts` — typed GraphQL client, repository aggregation, avatar embedding
- `src/lib/frameworks.ts` — dependency parsers, curated package mapping, top-five repository adoption
- `src/components/card/FrameworkSection.tsx` — icons and stacked horizontal adoption rows
- `src/lib/primer-themes.ts` — typed color maps and resolver
- `src/lib/params.ts` — strict Zod query schema
- `src/components/card/HighlightCard.tsx` — pure Satori JSX and error card
- `src/app/api/card/route.tsx` — Node image pipeline and HTTP caching
- `src/components/Playground.tsx` — URL-synced controls and exports
- `tests/core.test.ts` — validation, pagination, avatar, and upstream error tests

Run `npm run smoke` against a running production server to check all themes, PNG dimensions, cache headers, and validation. Set `TEST_ORIGIN` to target another origin. `npm run previews` regenerates README sample images.

The `fflate` override selects a patched version for Satori's transitive compression dependency.
