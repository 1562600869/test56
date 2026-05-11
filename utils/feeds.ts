import type { FeedConfig, Article } from "./types.ts";
import { logError, logInfo } from "./logger.ts";
import { setFetchStatus } from "./kv.ts";
import { DOMParser, Element } from "deno_dom";
export const FEEDS: FeedConfig[] = [
  {
    name: "Hacker News",
    type: "rss",
    url: "https://hnrss.org/frontpage",
    source: "hackernews",
  },
  {
    name: "Dev.to",
    type: "rss",
    url: "https://dev.to/feed",
    source: "devto",
  },
  {
    name: "GitHub Trending",
    type: "json",
    url: "https://ghapi.huchen.dev/repositories?language=&since=daily",
    source: "github",
  },
];
const GITHUB_FALLBACK_URLS = [
  "https://ghapi.huchen.dev/repositories?language=&since=daily",
  "https://gh-trending-api.vercel.app/api/repositories?language=&since=daily",
];
async function fetchWithTimeout(url: string, timeout = 15000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (NewsAggregator/Deno)",
      },
    });
    clearTimeout(id);
    return response;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}
function generateId(source: string, identifier: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${source}:${identifier}`);
  const hash = crypto.subtle.digestSync("SHA-256", data);
  const bytes = new Uint8Array(hash);
  return Array.from(bytes).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function parseRssXML(xml: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(xml, "text/xml");
}
function getTextContent(el: Element | null, selectors: string[]): string {
  if (!el) return "";
  for (const selector of selectors) {
    const found = el.querySelector(selector);
    if (found && found.textContent?.trim()) {
      return found.textContent.trim();
    }
  }
  return "";
}
function stripHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, "text/html");
  return doc.body?.textContent?.trim() || "";
}
async function fetchRssFeed(feed: FeedConfig): Promise<Article[]> {
  try {
    logInfo(`Fetching RSS feed: ${feed.name}`, { url: feed.url });
    const response = await fetchWithTimeout(feed.url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const xmlText = await response.text();
    const doc = parseRssXML(xmlText);
    const items = doc.querySelectorAll("item, entry");
    const articles: Article[] = [];
    for (let i = 0; i < Math.min(items.length, 30); i++) {
      const item = items[i] as Element;
      const title = getTextContent(item, ["title"]);
      const link = getTextContent(item, ["link", "id", "guid"]);
      const description = getTextContent(item, [
        "description",
        "content:encoded",
        "content",
        "summary",
      ]);
      const pubDateStr = getTextContent(item, [
        "pubDate",
        "published",
        "updated",
        "dc:date",
      ]);
      const author = getTextContent(item, [
        "creator",
        "dc:creator",
        "author",
        "author > name",
      ]);
      const guid = getTextContent(item, ["guid", "id"]) || link;
      if (!title || !link) continue;
      const article: Article = {
        id: generateId(feed.source, guid),
        source: feed.source,
        title: title,
        url: link,
        summary: stripHtml(description).substring(0, 300),
        author: author,
        publishedAt: parseDate(pubDateStr),
        likes: 0,
      };
      articles.push(article);
    }
    await setFetchStatus(feed.source, true, new Date());
    logInfo(`Fetched ${articles.length} articles from ${feed.name}`);
    return articles;
  } catch (error) {
    logError(`Failed to fetch ${feed.name}`, error);
    await setFetchStatus(feed.source, false, new Date(), error instanceof Error ? error.message : String(error));
    return [];
  }
}
async function tryFetchGithubUrl(url: string): Promise<any | null> {
  try {
    const response = await fetchWithTimeout(url);
    if (!response.ok) {
      logError(`GitHub API ${url} returned HTTP ${response.status}`);
      return null;
    }
    return await response.json();
  } catch (error) {
    logError(`GitHub API ${url} failed`, error);
    return null;
  }
}
async function fetchGitHubTrending(feed: FeedConfig): Promise<Article[]> {
  try {
    logInfo(`Fetching GitHub Trending: ${feed.name}`);
    let data: any = null;
    for (const url of GITHUB_FALLBACK_URLS) {
      data = await tryFetchGithubUrl(url);
      if (data && (Array.isArray(data) || data.repositories)) {
        break;
      }
    }
    if (!data) {
      throw new Error("All GitHub Trending APIs failed");
    }
    const repos = Array.isArray(data) ? data : (data.repositories || []);
    const articles: Article[] = [];
    for (const repo of repos.slice(0, 30)) {
      const url = repo.url || repo.html_url || `https://github.com/${repo.author}/${repo.name}`;
      const article: Article = {
        id: generateId(feed.source, url),
        source: feed.source,
        title: `${repo.author || repo.owner?.login || "unknown"}/${repo.name || repo.full_name?.split("/")[1] || "repo"}`,
        url: url,
        summary: repo.description || "",
        author: repo.author || repo.owner?.login || "",
        publishedAt: new Date(),
        likes: 0,
      };
      articles.push(article);
    }
    await setFetchStatus(feed.source, true, new Date());
    logInfo(`Fetched ${articles.length} repos from ${feed.name}`);
    return articles;
  } catch (error) {
    logError(`Failed to fetch ${feed.name}`, error);
    await setFetchStatus(feed.source, false, new Date(), error instanceof Error ? error.message : String(error));
    return [];
  }
}
function parseDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  try {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) return parsed;
  } catch {
  }
  return new Date();
}
export async function fetchAllFeeds(): Promise<Article[]> {
  const results = await Promise.all(
    FEEDS.map((feed) => {
      if (feed.type === "json") {
        return fetchGitHubTrending(feed);
      }
      return fetchRssFeed(feed);
    })
  );
  return results.flat();
}
export async function fetchFeed(feed: FeedConfig): Promise<Article[]> {
  if (feed.type === "json") {
    return fetchGitHubTrending(feed);
  }
  return fetchRssFeed(feed);
}
