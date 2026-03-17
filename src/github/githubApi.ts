import { RepoMetrics, RepoRef } from "../types";
import { safeNumber } from "../utils/math";
import { HttpClient, parseLastPageFromLinkHeader } from "./httpClient";

const DEPENDENCY_FILE_NAMES = new Set([
  "package.json",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "requirements.txt",
  "Pipfile",
  "Pipfile.lock",
  "poetry.lock",
  "pyproject.toml",
  "go.mod",
  "go.sum",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "Gemfile",
  "Gemfile.lock",
  "Cargo.toml",
  "Cargo.lock",
  "composer.json",
  "composer.lock",
]);

interface RepoApiResponse {
  stargazers_count?: number;
  forks_count?: number;
  open_issues_count?: number;
  size?: number;
  default_branch?: string;
  pushed_at?: string;
  created_at?: string;
  languages_url?: string;
  contributors_url?: string;
  commits_url?: string;
  trees_url?: string;
}

interface TreeEntry {
  path?: string;
  type?: string;
}

interface GitTreeResponse {
  truncated?: boolean;
  tree?: TreeEntry[];
}

export class GitHubApi {
  constructor(private readonly client: HttpClient) {}

  async collectMetrics(repo: RepoRef): Promise<RepoMetrics> {
    const repoBase = `https://api.github.com/repos/${repo.owner}/${repo.repo}`;

    const repoRes = await this.client.getJson<RepoApiResponse>(repoBase);
    const repoData = repoRes.data;

    const languagesUrl = String(
      repoData.languages_url ?? `${repoBase}/languages`,
    );
    const [languagesRes, contributorsRes, commitsRes] = await Promise.all([
      this.client.getJson<Record<string, number>>(languagesUrl),
      this.client.getJson<unknown[]>(
        `${repoBase}/contributors?per_page=1&anon=true`,
        false,
      ),
      this.client.getJson<unknown[]>(`${repoBase}/commits?per_page=1`, false),
    ]);

    const contributors = parseLastPageFromLinkHeader(
      contributorsRes.headers.get("link"),
    );
    const commits = parseLastPageFromLinkHeader(commitsRes.headers.get("link"));

    const sinceDate = new Date(
      Date.now() - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const issueActivityRes = await this.client.getJson<unknown[]>(
      `${repoBase}/issues?state=all&since=${encodeURIComponent(sinceDate)}&per_page=1`,
      false,
    );
    const recentIssueLikeActivity30d = parseLastPageFromLinkHeader(
      issueActivityRes.headers.get("link"),
    );

    const defaultBranch = String(repoData.default_branch ?? "main");
    const treeRes = await this.client.getJson<GitTreeResponse>(
      `${repoBase}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
      false,
    );
    const treeEntries = Array.isArray(treeRes.data.tree)
      ? treeRes.data.tree
      : [];

    let fileCount = 0;
    let dependencyFileCount = 0;

    for (const entry of treeEntries) {
      if (entry.type !== "blob" || !entry.path) {
        continue;
      }
      fileCount += 1;
      const baseName = entry.path.split("/").pop() ?? "";
      if (DEPENDENCY_FILE_NAMES.has(baseName)) {
        dependencyFileCount += 1;
      }
    }

    return {
      stars: safeNumber(repoData.stargazers_count),
      forks: safeNumber(repoData.forks_count),
      openIssues: safeNumber(repoData.open_issues_count),
      sizeKb: safeNumber(repoData.size),
      defaultBranch,
      pushedAt: repoData.pushed_at ?? null,
      createdAt: repoData.created_at ?? null,
      languages: languagesRes.data ?? {},
      contributors,
      commits,
      recentIssueLikeActivity30d,
      fileCount: treeRes.data.truncated ? null : fileCount,
      dependencyFileCount,
      treeTruncated: Boolean(treeRes.data.truncated),
    };
  }
}
