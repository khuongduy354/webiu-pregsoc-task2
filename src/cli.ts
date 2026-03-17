import "dotenv/config";
import { RepositoryIntelligenceAnalyzer } from "./analyzer/analyzer";
import { formatReportAsText } from "./report/formatReport";

async function main(): Promise<void> {
  const urls = process.argv.slice(2);

  if (urls.length === 0) {
    console.error("Usage: npm run analyze -- <repo-url> <repo-url> ...");
    process.exitCode = 1;
    return;
  }

  const analyzer = new RepositoryIntelligenceAnalyzer(process.env.GITHUB_TOKEN);
  const report = await analyzer.analyzeUrls(urls);

  console.log(formatReportAsText(report));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
