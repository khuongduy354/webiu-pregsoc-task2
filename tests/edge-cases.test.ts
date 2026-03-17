import { afterEach, describe, expect, it, vi } from "vitest";
import { RepositoryIntelligenceAnalyzer } from "../src/analyzer/analyzer";
import { scoreRepository } from "../src/analyzer/scoring";
import { HttpClient } from "../src/github/httpClient";
import { RepoMetrics, RepoRef } from "../src/types";
import { parseGitHubRepoUrl } from "../src/utils/url";

const baseMetrics: RepoMetrics = {
  stars: 0,
  forks: 0,
  openIssues: 0,
  sizeKb: 0,
  defaultBranch: "main",
  pushedAt: null,
  createdAt: null,
  languages: {},
  contributors: 0,
  commits: 0,
  recentIssueLikeActivity30d: 0,
  fileCount: null,
  dependencyFileCount: 0,
  treeTruncated: false,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("URL parsing edge cases", () => {
  it("parses .git URLs", () => {
    const parsed = parseGitHubRepoUrl("https://github.com/nodejs/node.git");
    expect(parsed.owner).toBe("nodejs");
    expect(parsed.repo).toBe("node");
  });

  it("rejects non-GitHub URLs", () => {
    expect(() => parseGitHubRepoUrl("https://gitlab.com/group/repo")).toThrow();
  });
});

describe("Scoring edge cases", () => {
  it("adds notes for missing file count and languages", () => {
    const scored = scoreRepository({
      ...baseMetrics,
      commits: 1,
      fileCount: null,
    });
    expect(scored.notes.some((n) => n.includes("truncated"))).toBe(true);
    expect(scored.notes.some((n) => n.includes("No language stats"))).toBe(
      true,
    );
    expect(scored.learningDifficulty).toBe("Beginner");
  });

  it("classifies complex + active repositories as advanced", () => {
    const scored = scoreRepository({
      ...baseMetrics,
      commits: 90000,
      contributors: 1000,
      recentIssueLikeActivity30d: 600,
      pushedAt: new Date().toISOString(),
      fileCount: 9000,
      dependencyFileCount: 70,
      sizeKb: 1_000_000,
      languages: {
        TypeScript: 1,
        JavaScript: 1,
        Python: 1,
        Rust: 1,
        Go: 1,
        HTML: 1,
        CSS: 1,
        Shell: 1,
      },
    });

    expect(scored.activityScore).toBeGreaterThanOrEqual(90);
    expect(scored.complexityScore).toBeGreaterThanOrEqual(90);
    expect(scored.learningDifficulty).toBe("Advanced");
  });
});

describe("Analyzer edge case fallback", () => {
  it("returns safe fallback when data collection fails", async () => {
    const repo: RepoRef = {
      owner: "owner",
      repo: "repo",
      url: "https://github.com/owner/repo",
    };

    const failingApi = {
      collectMetrics: vi.fn(async () => {
        throw new Error("boom");
      }),
    };

    const analyzer = new RepositoryIntelligenceAnalyzer(undefined, failingApi);
    const report = await analyzer.analyzeRepos([repo]);
    expect(report.repositories).toHaveLength(1);
    expect(report.repositories[0].scores.activityScore).toBe(0);
    expect(report.repositories[0].scores.notes.join(" ")).toContain(
      "Failed to fetch repository data",
    );
  });
});

describe("Rate-limit retry behavior", () => {
  it("retries when Retry-After is provided", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "slow down" }), {
          status: 429,
          headers: { "retry-after": "0" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    vi.stubGlobal("fetch", fetchMock);
    const sleepSpy = vi.spyOn(globalThis, "setTimeout").mockImplementation(((
      cb: (...args: unknown[]) => void,
    ) => {
      cb();
      return 0;
    }) as typeof setTimeout);

    const client = new HttpClient();
    const result = await client.getJson<{ ok: boolean }>(
      "https://api.github.com/test",
      false,
    );

    expect(result.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleepSpy).toHaveBeenCalled();
  });
});
