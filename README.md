# GitHub Repository Intelligence Analyzer

This tool analyzes multiple GitHub repositories and generates insights for:
- Activity
- Complexity
- Learning difficulty (`Beginner`, `Intermediate`, `Advanced`)

It includes both:
- CLI mode
- Web mode (HTTP API + browser UI)
- GitHub Pages static report viewer (CI/CD)

## Features

- Input: list of GitHub repository URLs
- GitHub API integration for stars, forks, contributors, commits, languages, issues activity, and tree/dependency metrics
- Custom scoring formulas
- Edge-case handling for missing data and API failures
- Request caching and rate-limit-aware retries
- Edge-case test suite
- Structured JSON report output

## Project structure

- [src/analyzer/analyzer.ts](src/analyzer/analyzer.ts)
- [src/analyzer/scoring.ts](src/analyzer/scoring.ts)
- [src/github/githubApi.ts](src/github/githubApi.ts)
- [src/github/httpClient.ts](src/github/httpClient.ts)
- [src/utils/url.ts](src/utils/url.ts)
- [src/report/formatReport.ts](src/report/formatReport.ts)
- [src/cli.ts](src/cli.ts)
- [src/server.ts](src/server.ts)
- [src/example.ts](src/example.ts)
- [public/index.html](public/index.html)

## Scoring formulas

Scores are in range $[0,100]$.

### Activity score

Factors:
- commits
- contributors
- recent issue-like activity (last 30 days)
- freshness (recent push date)

Formula:

$$
\text{activity} = 100 \times (0.4c + 0.25u + 0.2i + 0.15f)
$$

Explanation of each term:
- $c$ (`commit factor`): how strong long-term development throughput is.
- $u$ (`contributor factor`): team breadth and bus-factor reduction.
- $i$ (`issue-activity factor`): short-term maintenance/discussion intensity.
- $f$ (`freshness factor`): recency of latest push, decays exponentially with time.

Why these weights:
- Commits ($0.4$) have highest influence because they capture sustained output.
- Contributors ($0.25$) and issue activity ($0.2$) capture collaboration and current movement.
- Freshness ($0.15$) prevents stale but historically active repos from scoring too high.

Where:
- $c = \min(\text{commits}/5000, 1)$
- $u = \min(\text{contributors}/200, 1)$
- $i = \min(\text{issues30d}/200, 1)$
- $f = e^{-\text{daysSinceLastPush}/180}$

### Complexity score

Factors:
- file count
- language diversity
- dependency-file count
- repository size

Formula:

$$
\text{complexity} = 100 \times (0.45a + 0.2b + 0.2d + 0.15s)
$$

Explanation of each term:
- $a$ (`file factor`): structural surface area.
- $b$ (`language factor`): cognitive load from multi-language context switching.
- $d$ (`dependency factor`): ecosystem and tooling complexity.
- $s$ (`size factor`): rough project scale from GitHub size metric.

Why these weights:
- File count ($0.45$) dominates because codebase breadth is the strongest complexity signal.
- Language and dependency diversity ($0.2$ each) add conceptual/tooling overhead.
- Size ($0.15$) supports scale estimation but is less direct than file topology.

Where:
- $a = \min(\text{fileCount}/5000, 1)$ (fallback estimate if tree is truncated)
- $b = \min(\text{languageCount}/8, 1)$
- $d = \min(\text{dependencyFiles}/12, 1)$
- $s = \min(\text{sizeKb}/200000, 1)$

### Learning difficulty classification

$$
\text{difficultyIndex} = 0.7 \times \text{complexity} + 0.3 \times \text{activity}
$$

Explanation:
- Complexity drives most learning burden, so it gets $70\%$ weight.
- Activity still matters ($30\%$): high-activity repos can be harder for newcomers due to faster change velocity.

- `< 40`: `Beginner`
- `40 - <70`: `Intermediate`
- `>= 70`: `Advanced`

## Assumptions and limitations

- Commit and contributor counts are estimated from pagination headers (`per_page=1`) to reduce payload size.
- Issue activity uses `/issues` endpoint and may include pull-request activity.
- Tree listing can be truncated by GitHub for very large repos. In this case, file count is estimated and annotated in report notes.
- Unauthenticated requests are subject to stricter rate limits.

## Efficiency and rate limits

- In-memory caching avoids duplicate GET requests in a single run.
- Lightweight count strategy (pagination headers) minimizes data transfer.
- Retries are bounded (max 3 retries), to avoid infinite waits.
- Provide `GITHUB_TOKEN` to increase quota significantly.

## Rate-limit implementation details

Implemented in [src/github/httpClient.ts](src/github/httpClient.ts):

- Cache key: `GET:<url>` (per-run in-memory cache).
- Retry trigger statuses: `403` and `429`.
- Retry strategies:
  - If `Retry-After` exists, wait that duration.
  - If `x-ratelimit-remaining=0` and `x-ratelimit-reset` exists, wait until reset + small safety buffer.
  - For secondary limits/abuse detection responses, use exponential backoff with jitter.
- Safety caps:
  - At most 3 retries.
  - Max single wait: 120 seconds.

This gives deterministic behavior under throttling while protecting against hangs.

## Edge-case test suite

Tests are in [tests/edge-cases.test.ts](tests/edge-cases.test.ts). Coverage includes:

- URL parsing edge cases:
  - `.git` suffix parsing
  - non-GitHub URL rejection
- Scoring edge cases:
  - missing file count/language data notes
  - high-complexity/high-activity classification to `Advanced`
- Analyzer resilience:
  - API failure fallback report behavior
- Rate-limit behavior:
  - retry flow when `Retry-After` is returned

## Setup

1. Install dependencies:
   - `npm install`
2. Create `.env` from `.env.example` and set your token:
  - `cp .env.example .env`
  - set `GITHUB_TOKEN=...`

The app now loads environment variables automatically using `dotenv` in:
- `src/server.ts`
- `src/cli.ts`
- `src/example.ts`

## Git ignore

- `.env` and `.env.*` are ignored to avoid leaking credentials.
- `.env.example` is committed as a safe template.
- Build folders (`dist`, `site`) and dependencies (`node_modules`) are ignored.

## Run

- CLI analysis:
  - `npm run analyze -- https://github.com/expressjs/express https://github.com/pallets/flask`

- Generate example analysis for five repositories:
  - `npm run example`
  - Output: [sample_outputs/example-report.json](sample_outputs/example-report.json)

- Run test suite:
  - `npm test`

- Start web app:
  - `npm run dev`
  - Access URL: http://localhost:3000

- Build static GitHub Pages artifact locally:
  - `npm run build:pages`
  - Output folder: `site/`

## CI/CD: GitHub Pages

Workflow file:
- `.github/workflows/deploy-pages.yml`

Pipeline steps:
- install dependencies (`npm ci`)
- run tests (`npm test`)
- compile TypeScript (`npm run build`)
- generate sample report + static site (`npm run build:pages`)
- upload and deploy to GitHub Pages

Build caching:
- Uses `actions/setup-node` with `cache: npm` to cache dependency libraries between runs.

Deployment behavior:
- GitHub Pages hosts static files (`public/index.html` + generated `sample_outputs/example-report.json`).
- In Pages mode, UI supports loading sample report.
- Live `/api/analyze` remains available in local/server mode.

## Deployment URLs

- Local server URL: http://localhost:3000
- GitHub Pages URL (after workflow deploy): `https://<your-org-or-user>.github.io/<repo-name>/`
