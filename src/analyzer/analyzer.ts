import { scoreRepository } from "./scoring";
import { GitHubApi } from "../github/githubApi";
import { HttpClient } from "../github/httpClient";
import { AnalyzerReport, RepoRef, RepositoryReport } from "../types";
import { parseGitHubRepoUrl } from "../utils/url";

interface GitHubApiLike {
  collectMetrics(repo: RepoRef): Promise<RepositoryReport["metrics"]>;
}

export class RepositoryIntelligenceAnalyzer {
  private readonly githubApi: GitHubApiLike;

  constructor(token?: string, githubApi?: GitHubApiLike) {
    this.githubApi = githubApi ?? new GitHubApi(new HttpClient(token));
  }

  async analyzeUrls(urls: string[]): Promise<AnalyzerReport> {
    const repos = urls.map(parseGitHubRepoUrl);
    return this.analyzeRepos(repos);
  }

  async analyzeRepos(repos: RepoRef[]): Promise<AnalyzerReport> {
    const repositories: RepositoryReport[] = [];

    for (const repo of repos) {
      try {
        const metrics = await this.githubApi.collectMetrics(repo);
        const scores = scoreRepository(metrics);
        repositories.push({ repository: repo, metrics, scores });
      } catch (error) {
        repositories.push({
          repository: repo,
          metrics: {
            stars: 0,
            forks: 0,
            openIssues: 0,
            sizeKb: 0,
            defaultBranch: "unknown",
            pushedAt: null,
            createdAt: null,
            languages: {},
            contributors: 0,
            commits: 0,
            recentIssueLikeActivity30d: 0,
            fileCount: null,
            dependencyFileCount: 0,
            treeTruncated: false,
          },
          scores: {
            activityScore: 0,
            complexityScore: 0,
            learningDifficulty: "Beginner",
            notes: [
              `Failed to fetch repository data: ${
                error instanceof Error ? error.message : "Unknown error"
              }`,
            ],
          },
        });
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      assumptions: [
        "Commit and contributor counts are estimated from GitHub API pagination headers.",
        "Issue activity uses the issues endpoint and may include pull request activity.",
        "Complexity uses repository tree listing and dependency file heuristics.",
      ],
      rateLimitHandling: [
        "In-memory GET cache uses URL keys to avoid duplicate requests in one run.",
        "Retry policy supports Retry-After, x-ratelimit-reset windows, and secondary-limit backoff with jitter.",
        "Retries are capped (max 3) and each wait is capped to 120 seconds to avoid indefinite stalls.",
        "Use GITHUB_TOKEN to increase API quota and reduce throttling risk.",
      ],
      repositories,
    };
  }
}
