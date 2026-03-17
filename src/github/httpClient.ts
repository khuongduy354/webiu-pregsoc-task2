type JsonValue = Record<string, unknown> | unknown[];

export interface RequestResult<T = JsonValue> {
  data: T;
  headers: Headers;
  status: number;
}

export class HttpClient {
  private readonly cache = new Map<string, RequestResult<JsonValue>>();
  private readonly token?: string;
  private readonly maxRetries = 3;

  constructor(token?: string) {
    this.token = token?.trim() || undefined;
  }

  async getJson<T = JsonValue>(
    url: string,
    useCache = true,
  ): Promise<RequestResult<T>> {
    const key = `GET:${url}`;
    if (useCache && this.cache.has(key)) {
      return this.cache.get(key) as RequestResult<T>;
    }

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "github-repo-intelligence-analyzer",
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    let response: Response | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      response = await fetch(url, { method: "GET", headers });
      if (response.ok) {
        break;
      }

      const waitMs = await this.getRetryDelayMs(response, attempt);
      if (waitMs <= 0 || attempt === this.maxRetries) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }

    if (!response) {
      throw new Error(
        `GitHub API request failed for ${url}: no response received.`,
      );
    }

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `GitHub API request failed (${response.status}) for ${url}: ${body.slice(0, 300)}`,
      );
    }

    const data = (await response.json()) as T;
    const result: RequestResult<T> = {
      data,
      headers: response.headers,
      status: response.status,
    };

    if (useCache) {
      this.cache.set(key, result as RequestResult<JsonValue>);
    }

    return result;
  }

  private async getRetryDelayMs(
    response: Response,
    attempt: number,
  ): Promise<number> {
    const retryAfterHeader = response.headers.get("retry-after");
    if (retryAfterHeader) {
      const retryAfterSec = Number(retryAfterHeader);
      if (Number.isFinite(retryAfterSec) && retryAfterSec >= 0) {
        return Math.min(120_000, retryAfterSec * 1000 + 200);
      }
    }

    const remaining = Number(
      response.headers.get("x-ratelimit-remaining") ?? "-1",
    );
    const resetEpochSec = Number(
      response.headers.get("x-ratelimit-reset") ?? "0",
    );

    if (
      (response.status === 403 || response.status === 429) &&
      remaining === 0 &&
      resetEpochSec > 0
    ) {
      const untilReset = Math.max(0, resetEpochSec * 1000 - Date.now());
      return Math.min(120_000, untilReset + 1000);
    }

    if (response.status === 403 || response.status === 429) {
      const bodyText = (await response.text()).toLowerCase();
      const looksLikeSecondaryLimit =
        bodyText.includes("secondary rate limit") ||
        bodyText.includes("abuse detection");

      if (looksLikeSecondaryLimit) {
        const base = Math.min(30_000, 1000 * 2 ** attempt);
        const jitter = Math.floor(Math.random() * 300);
        return base + jitter;
      }
    }

    return 0;
  }
}

export function parseLastPageFromLinkHeader(linkHeader: string | null): number {
  if (!linkHeader) {
    return 1;
  }

  const segments = linkHeader.split(",").map((s) => s.trim());
  const last = segments.find((s) => /rel="last"/.test(s));
  const candidate = last ?? segments.find((s) => /rel="next"/.test(s));

  if (!candidate) {
    return 1;
  }

  const match = candidate.match(/[?&]page=(\d+)/);
  return match ? Number(match[1]) : 1;
}
