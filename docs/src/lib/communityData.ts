export interface GitHubIssue {
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  labels: Array<{ name: string }>;
}

export interface GitHubDiscussion {
  id: string;
  title: string;
  url: string;
  author: string;
  updated: string;
  category?: string;
}

const REPO = "yakkshit/TypeHuman";

export async function fetchGitHubIssues(): Promise<GitHubIssue[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/issues?state=all&per_page=20`,
      {
        signal: controller.signal,
        headers: { Accept: "application/vnd.github+json" }
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as Array<GitHubIssue & { pull_request?: unknown }>;
    if (!Array.isArray(data)) return [];
    return data.filter((item) => !("pull_request" in item));
  } catch {
    return [];
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseDiscussionsAtom(xml: string): GitHubDiscussion[] {
  const entries: GitHubDiscussion[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const id = /<id>([^<]+)<\/id>/.exec(block)?.[1] ?? "";
    const titleRaw = /<title[^>]*>([\s\S]*?)<\/title>/.exec(block)?.[1] ?? "";
    const link = /<link[^>]+href="([^"]+)"/.exec(block)?.[1] ?? "";
    const author = /<author>\s*<name>([^<]+)<\/name>/.exec(block)?.[1] ?? "community";
    const updated = /<updated>([^<]+)<\/updated>/.exec(block)?.[1] ?? "";
    if (titleRaw && link) {
      entries.push({
        id: id || link,
        title: decodeXmlEntities(titleRaw.trim()),
        url: link,
        author: author.trim(),
        updated: updated.slice(0, 10)
      });
    }
  }
  return entries;
}

export async function fetchGitHubDiscussions(): Promise<GitHubDiscussion[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://github.com/${REPO}/discussions.atom`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    return parseDiscussionsAtom(xml);
  } catch {
    return [];
  }
}
