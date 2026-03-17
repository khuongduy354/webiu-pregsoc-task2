export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export interface RepoRef {
  owner: string;
  repo: string;
  url: string;
}

export interface RepoMetrics {
  stars: number;
  forks: number;
  openIssues: number;
  sizeKb: number;
  defaultBranch: string;
  pushedAt: string | null;
  createdAt: string | null;
  languages: Record<string, number>;
  contributors: number;
  commits: number;
  recentIssueLikeActivity30d: number;
  fileCount: number | null;
  dependencyFileCount: number;
  treeTruncated: boolean;
}

export interface ScoreBreakdown {
  activityScore: number;
  complexityScore: number;
  learningDifficulty: Difficulty;
  notes: string[];
}

export interface RepositoryReport {
  repository: RepoRef;
  metrics: RepoMetrics;
  scores: ScoreBreakdown;
}

export interface AnalyzerReport {
  generatedAt: string;
  assumptions: string[];
  rateLimitHandling: string[];
  repositories: RepositoryReport[];
}
