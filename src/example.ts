import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { RepositoryIntelligenceAnalyzer } from "./analyzer/analyzer";

const EXAMPLE_REPOS = [
  "https://github.com/expressjs/express",
  "https://github.com/pallets/flask",
  "https://github.com/tiangolo/fastapi",
  "https://github.com/nestjs/nest",
  "https://github.com/remix-run/react-router",
];

async function run(): Promise<void> {
  const analyzer = new RepositoryIntelligenceAnalyzer(process.env.GITHUB_TOKEN);
  const report = await analyzer.analyzeUrls(EXAMPLE_REPOS);

  const outputDir = path.join(process.cwd(), "sample_outputs");
  await mkdir(outputDir, { recursive: true });
  const outputFile = path.join(outputDir, "example-report.json");
  await writeFile(outputFile, JSON.stringify(report, null, 2), "utf8");

  console.log(`Saved example report to ${outputFile}`);
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
