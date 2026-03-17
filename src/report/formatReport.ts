import { AnalyzerReport } from "../types";

export function formatReportAsText(report: AnalyzerReport): string {
  const lines: string[] = [];
  lines.push(`Generated at: ${report.generatedAt}`);
  lines.push("");

  for (const item of report.repositories) {
    lines.push(`Repository: ${item.repository.url}`);
    lines.push(
      `  Scores -> Activity: ${item.scores.activityScore}, Complexity: ${item.scores.complexityScore}, Difficulty: ${item.scores.learningDifficulty}`,
    );
    lines.push(
      `  Metrics -> Stars: ${item.metrics.stars}, Forks: ${item.metrics.forks}, Contributors: ${item.metrics.contributors}, Commits: ${item.metrics.commits}`,
    );
    lines.push(
      `  Metrics -> Languages: ${Object.keys(item.metrics.languages).length}, Files: ${
        item.metrics.fileCount ?? "unknown"
      }, Dependency files: ${item.metrics.dependencyFileCount}`,
    );
    if (item.scores.notes.length > 0) {
      lines.push(`  Notes -> ${item.scores.notes.join(" | ")}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
