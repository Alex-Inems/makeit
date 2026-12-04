import { githubToken } from "@/lib/env";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

export class RateLimitError extends GitHubError {
  constructor(retryAfterMs: number, message = "GitHub rate limit reached") {
    super(message, 403, retryAfterMs);
    this.name = "RateLimitError";
  }
}

type GitHubResponse<T> = {
  data: T;
  remaining: number;
  resetAt: Date;
  retryAfterMs?: number;
};

const API = "https://api.github.com";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createGitHubClient() {
  const token = githubToken();

  async function request<T>(path: string, init?: RequestInit, attempt = 0): Promise<GitHubResponse<T>> {
    const url = path.startsWith("http") ? path : `${API}${path}`;
    const res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "makeit-template-acquisition",
        ...init?.headers,
      },
    });

    const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? "0");
    const resetUnix = Number(res.headers.get("x-ratelimit-reset") ?? "0");
    const resetAt = resetUnix ? new Date(resetUnix * 1000) : new Date(Date.now() + 60_000);
    const retryAfterHeader = res.headers.get("retry-after");
    const retryAfterMs = retryAfterHeader
      ? Number(retryAfterHeader) * 1000
      : Math.max(0, resetAt.getTime() - Date.now());

    if (res.status === 403 || res.status === 429) {
      const body = await res.text();
      if (attempt < 2 && (body.includes("rate limit") || res.status === 429)) {
        await sleep(Math.min(retryAfterMs || 5000, 20_000));
        return request<T>(path, init, attempt + 1);
      }
      throw new RateLimitError(retryAfterMs || 60_000, body.slice(0, 280));
    }

    if (res.status >= 500 && attempt < 3) {
      await sleep(500 * 2 ** attempt);
      return request<T>(path, init, attempt + 1);
    }

    if (!res.ok) {
      const body = await res.text();
      throw new GitHubError(`${res.status} ${path}: ${body.slice(0, 280)}`, res.status, retryAfterMs);
    }

    return {
      data: (await res.json()) as T,
      remaining,
      resetAt,
      retryAfterMs,
    };
  }

  return {
    request,
    async searchRepositories(q: string, page: number, perPage = 30) {
      const params = new URLSearchParams({
        q,
        page: String(page),
        per_page: String(perPage),
        sort: "stars",
        order: "desc",
      });
      return request<GitHubSearchRepos>(`/search/repositories?${params.toString()}`);
    },
    async getRepo(owner: string, repo: string) {
      return request<GitHubRepo>(`/repos/${owner}/${repo}`);
    },
    async getLicense(owner: string, repo: string) {
      try {
        return await request<GitHubLicense>(`/repos/${owner}/${repo}/license`);
      } catch (error) {
        if (error instanceof GitHubError && error.status === 404) return null;
        throw error;
      }
    },
    async getContents(owner: string, repo: string, path = "") {
      try {
        const result = await request<GitHubContent[] | GitHubContent>(
          `/repos/${owner}/${repo}/contents/${path}`,
        );
        return {
          ...result,
          data: Array.isArray(result.data) ? result.data : [result.data],
        };
      } catch (error) {
        if (error instanceof GitHubError && error.status === 404) {
          return { data: [] as GitHubContent[], remaining: 0, resetAt: new Date() };
        }
        throw error;
      }
    },
    async getFile(owner: string, repo: string, path: string) {
      try {
        return await request<GitHubFile>(`/repos/${owner}/${repo}/contents/${path}`);
      } catch (error) {
        if (error instanceof GitHubError && error.status === 404) return null;
        throw error;
      }
    },
  };
}

export type GitHubRepo = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  clone_url: string;
  description: string | null;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  default_branch: string;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  created_at: string;
  pushed_at: string;
  owner: { login: string; type: string };
  license: { spdx_id: string | null; name: string; url: string | null } | null;
  parent?: { id: number; full_name: string; html_url: string };
};

export type GitHubSearchRepos = {
  total_count: number;
  incomplete_results: boolean;
  items: GitHubRepo[];
};

export type GitHubLicense = {
  license: { spdx_id: string | null; name: string; url: string | null } | null;
  html_url: string;
  content?: string;
};

export type GitHubContent = {
  name: string;
  path: string;
  type: "file" | "dir" | "symlink" | "submodule";
};

export type GitHubFile = GitHubContent & {
  content?: string;
  encoding?: string;
};
