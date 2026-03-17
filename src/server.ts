import "dotenv/config";
import express from "express";
import path from "node:path";
import { RepositoryIntelligenceAnalyzer } from "./analyzer/analyzer";

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post("/api/analyze", async (req, res) => {
  const urls = req.body?.urls;
  if (!Array.isArray(urls) || urls.some((u) => typeof u !== "string")) {
    res.status(400).json({ error: "Body must be { urls: string[] }" });
    return;
  }

  try {
    const analyzer = new RepositoryIntelligenceAnalyzer(
      process.env.GITHUB_TOKEN,
    );
    const report = await analyzer.analyzeUrls(urls);
    res.json(report);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown server error",
    });
  }
});

app.use(express.static(path.join(__dirname, "..", "public")));

app.listen(port, () => {
  console.log(
    `Repository Intelligence Analyzer running at http://localhost:${port}`,
  );
});
