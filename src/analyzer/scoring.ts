import { RepoMetrics, ScoreBreakdown } from "../types";
import { clamp01, daysSince, toPercent } from "../utils/math";

export function scoreRepository(metrics: RepoMetrics): ScoreBreakdown {
  const notes: string[] = [];

  const commitFactor = clamp01(metrics.commits / 5000);
  const contributorFactor = clamp01(metrics.contributors / 200);
  const issueActivityFactor = clamp01(metrics.recentIssueLikeActivity30d / 200);

  const recencyDays = daysSince(metrics.pushedAt);
  const freshnessFactor = Math.exp(-recencyDays / 180);

  const activityScore = toPercent(
    0.4 * commitFactor +
      0.25 * contributorFactor +
      0.2 * issueActivityFactor +
      0.15 * clamp01(freshnessFactor),
  );

  const fileFactor =
    metrics.fileCount === null ? 0.35 : clamp01(metrics.fileCount / 5000);
  const languageFactor = clamp01(Object.keys(metrics.languages).length / 8);
  const dependencyFactor = clamp01(metrics.dependencyFileCount / 12);
  const sizeFactor = clamp01(metrics.sizeKb / 200000);

  if (metrics.fileCount === null) {
    notes.push(
      "Repository tree listing was truncated by GitHub API; file count was estimated.",
    );
  }

  const complexityScore = toPercent(
    0.45 * fileFactor +
      0.2 * languageFactor +
      0.2 * dependencyFactor +
      0.15 * sizeFactor,
  );

  const difficultyIndex = 0.7 * complexityScore + 0.3 * activityScore;

  const learningDifficulty =
    difficultyIndex < 40
      ? "Beginner"
      : difficultyIndex < 70
        ? "Intermediate"
        : "Advanced";

  if (metrics.commits <= 1) {
    notes.push(
      "Very limited commit history available; activity score may be conservative.",
    );
  }
  if (Object.keys(metrics.languages).length === 0) {
    notes.push("No language stats available from GitHub API.");
  }

  return {
    activityScore,
    complexityScore,
    learningDifficulty,
    notes,
  };
}
