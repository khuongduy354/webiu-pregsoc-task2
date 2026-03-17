# Task 2 requirements audit

This document compares [README.md](../../README.md) and [requirements.md](../../requirements.md) and evaluates whether the implementation meets each requirement.

## Summary verdict

- Core analyzer requirements: mostly met.
- Deliverables: mostly met.
- Main gap: deployment URL is local (`localhost`) only, not a publicly accessible deployment.

## Requirement-by-requirement assessment

## 1) Input handling
- Requirement: Accept a list of GitHub repository URLs.
- Evidence: README includes CLI multi-URL usage and web API with `urls` array.
- Verdict: Met.

## 2) GitHub API integration
- Requirement: collect stars, forks, contributors, languages, commits.
- Evidence: README explicitly lists these metrics.
- Verdict: Met.
- Critical note: contributors/commits are estimated from pagination headers (`per_page=1`) rather than exact enumeration. Efficient, but not perfectly exact for all edge cases.

## 3) Activity score
- Requirement: custom formula using commits/contributors/issues.
- Evidence: README defines weighted formula using commits, contributors, 30-day issue-like activity, freshness.
- Verdict: Met.
- Critical note: issue activity is from GitHub `issues` endpoint and may include PRs; this can bias activity upward for PR-heavy repositories.

## 4) Complexity estimation
- Requirement: use file count, language diversity, dependency files.
- Evidence: README formula includes file count, language count, dependency files, and size.
- Verdict: Met.
- Critical note: very large repos may have truncated tree results from GitHub API; complexity falls back to estimation, which reduces precision.

## 5) Learning difficulty classification
- Requirement: classify Beginner/Intermediate/Advanced.
- Evidence: README defines thresholds from a computed difficulty index.
- Verdict: Met.
- Critical note: thresholds are heuristic and not calibrated against ground truth learning outcomes.

## 6) Structured output
- Requirement: structured report per repo.
- Evidence: README states JSON report output; sample output file exists.
- Verdict: Met.

## 7) Edge case handling
- Requirement: work with missing data / limited activity.
- Evidence: README claims API-failure and missing-data handling.
- Verdict: Met (with caveat).
- Critical note: behavior appears resilient, but there is no explicit test suite proving all edge cases.

## 8) Efficiency and rate limits
- Requirement: minimize redundant requests and explain rate-limit handling.
- Evidence: README documents in-memory cache, pagination-based counting, and short wait+retry strategy.
- Verdict: Met.
- Critical note: cache is in-memory per run only; repeated runs still re-hit API.

## 9) Documentation quality
- Requirement: formulas, assumptions, limitations clearly explained.
- Evidence: README contains formulas, assumptions, limitations, and setup/run instructions.
- Verdict: Met.

## 10) Example analysis
- Requirement: analyze at least five repos and include report.
- Evidence: README points to generated sample output with five repositories.
- Verdict: Met.

## Deliverables assessment

- Source code: Met.
- Sample outputs for multiple repositories: Met.
- Documentation on scoring/design: Met.
- Run instructions: Met.
- Deploy and provide URL: Partially met.
  - Current URL in README is [http://localhost:3000](http://localhost:3000), which is only local to the machine/session.
  - If requirement expects externally reachable deployment, this is not fully satisfied.

## Final honest conclusion

The project meets almost all functional and documentation requirements. The only significant shortfall is deployment: a local development URL is provided, but no public hosted URL is documented. If the evaluator requires internet-accessible deployment, this requirement is not met yet.
