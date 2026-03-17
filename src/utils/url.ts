import { RepoRef } from "../types";

export function parseGitHubRepoUrl(input: string): RepoRef {
  const normalized = input.trim().replace(/\.git$/i, "");
  let url: URL;

  try {
    url = new URL(normalized);
  } catch {
    throw new Error(`Invalid URL: ${input}`);
  }

  if (!/github\.com$/i.test(url.hostname)) {
    throw new Error(`Not a GitHub URL: ${input}`);
  }

  const [owner, repo] = url.pathname.split("/").filter(Boolean);

  if (!owner || !repo) {
    throw new Error(`Could not extract owner/repo from URL: ${input}`);
  }

  return {
    owner,
    repo,
    url: `https://github.com/${owner}/${repo}`,
  };
}
