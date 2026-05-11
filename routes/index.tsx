import { Handlers, PageProps } from "$fresh/server.ts";
import { getAllArticles, getArticlesBySource, hasLiked, searchArticles } from "../utils/kv.ts";
import type { Article } from "../utils/types.ts";
import SearchBox from "../islands/SearchBox.tsx";
import LikeButton from "../islands/LikeButton.tsx";
import { generateFingerprint } from "../utils/fingerprint.ts";
interface HomeData {
  articles: Article[];
  activeTab: string;
  initialKeyword: string;
  likedArticles: Set<string>;
  feedStatuses: Record<string, { success: boolean; timestamp: Date } | null>;
  isSearchResult: boolean;
}
export const handler: Handlers<HomeData> = {
  async GET(req, ctx) {
    const url = new URL(req.url);
    const activeTab = url.searchParams.get("tab") || "all";
    const initialKeyword = url.searchParams.get("q") || "";
    let articles: Article[] = [];
    let isSearchResult = false;
    if (initialKeyword.trim()) {
      articles = await searchArticles(initialKeyword.trim());
      if (activeTab !== "all") {
        articles = articles.filter((a) => a.source === activeTab);
      }
      isSearchResult = true;
    } else {
      if (activeTab === "all") {
        articles = await getAllArticles(100);
      } else {
        articles = await getArticlesBySource(activeTab, 100);
      }
    }
    const fingerprint = generateFingerprint(req);
    const likedArticles = new Set<string>();
    for (const article of articles) {
      if (await hasLiked(article.id, fingerprint)) {
        likedArticles.add(article.id);
      }
    }
    const feedStatuses: Record<string, { success: boolean; timestamp: Date } | null> = {};
    const { getFetchStatus } = await import("../utils/kv.ts");
    feedStatuses.hackernews = await getFetchStatus("hackernews");
    feedStatuses.devto = await getFetchStatus("devto");
    feedStatuses.github = await getFetchStatus("github");
    return ctx.render({
      articles,
      activeTab,
      initialKeyword,
      likedArticles,
      feedStatuses,
      isSearchResult,
    });
  },
};
const TABS = [
  { id: "all", name: "全部" },
  { id: "hackernews", name: "Hacker News" },
  { id: "devto", name: "Dev.to" },
  { id: "github", name: "GitHub Trending" },
];
function getSourceName(source: string): string {
  switch (source) {
    case "hackernews":
      return "Hacker News";
    case "devto":
      return "Dev.to";
    case "github":
      return "GitHub";
    default:
      return source;
  }
}
function formatDate(date: Date): string {
  return new Date(date).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export default function Home({ data }: PageProps<HomeData>) {
  const { articles, activeTab, initialKeyword, likedArticles, feedStatuses, isSearchResult } = data;
  return (
    <div class="container">
      <SearchBox initialKeyword={initialKeyword} activeTab={activeTab} />
      <div class="tabs">
        {TABS.map((tab) => (
          <a
            href={`/?tab=${tab.id}${initialKeyword ? `&q=${encodeURIComponent(initialKeyword)}` : ""}`}
            class={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
          >
            {tab.name}
            {tab.id !== "all" && feedStatuses[tab.id] && !feedStatuses[tab.id]?.success && (
              <span style={{ marginLeft: "0.5rem", fontSize: "0.75rem", opacity: "0.7" }}>
                (使用缓存)
              </span>
            )}
          </a>
        ))}
      </div>
      {isSearchResult && (
        <div style={{ marginBottom: "1rem", padding: "0.75rem 1rem", background: "#e3f2fd", borderRadius: "8px", color: "#1565c0" }}>
          🔍 搜索结果：关键词 "<strong>{initialKeyword}</strong>"，共找到 <strong>{articles.length}</strong> 篇文章
        </div>
      )}
      {articles.length === 0 ? (
        <div class="no-content">
          <p>{isSearchResult ? `没有找到与 "${initialKeyword}" 相关的文章` : "暂无文章"}</p>
          <p style={{ marginTop: "1rem", fontSize: "0.875rem", opacity: "0.7" }}>
            {isSearchResult ? "试试其他关键词，或切换到不同的 Tab" : "首次运行需要先执行 <code>deno task fetch</code> 或 <code>deno task seed</code>"}
          </p>
        </div>
      ) : (
        <div class="article-list">
          {articles.map((article) => (
            <article class="article-card" key={article.id}>
              <div class="article-header">
                <a href={`/article/${article.id}`} class="article-title">
                  {article.title}
                </a>
                <LikeButton
                  articleId={article.id}
                  initialLikes={article.likes}
                  initialLiked={likedArticles.has(article.id)}
                />
              </div>
              <div class="article-meta">
                <span class={`source-badge source-${article.source}`}>
                  {getSourceName(article.source)}
                </span>
                {article.author && <span>作者: {article.author}</span>}
                <span>{formatDate(article.publishedAt)}</span>
              </div>
              {article.summary && (
                <p class="article-summary">{article.summary}</p>
              )}
              <div class="article-footer">
                <a href={article.url} target="_blank" rel="noopener noreferrer" class="article-link">
                  查看原文 →
                </a>
                <a href={`/article/${article.id}`} class="article-link">
                  阅读全文 →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
