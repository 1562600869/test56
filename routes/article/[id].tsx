import { Handlers, PageProps } from "$fresh/server.ts";
import { getArticleById, hasLiked } from "../../utils/kv.ts";
import type { Article } from "../../utils/types.ts";
import LikeButton from "../../islands/LikeButton.tsx";
import { extractContent } from "../../utils/readability.ts";
import { generateFingerprint } from "../../utils/fingerprint.ts";
import { logError } from "../../utils/logger.ts";
import { Head } from "$fresh/runtime.ts";
interface ArticleDetailData {
  article: Article;
  contentHtml: string;
  liked: boolean;
}
function generateMockContent(article: Article): string {
  const sourceName = article.source === "hackernews" ? "Hacker News" : 
                     article.source === "devto" ? "Dev.to" : "GitHub Trending";
  return `
    <h2>关于这篇文章</h2>
    <p>这篇文章来自 <strong>${sourceName}</strong>，作者是 <strong>${article.author || "匿名"}</strong>。</p>
    <h3>摘要</h3>
    <blockquote>${article.summary || "暂无摘要"}</blockquote>
    <h3>更多内容</h3>
    <p>由于网络环境限制，无法直接从原网站抓取正文内容。以下是文章的详细介绍：</p>
    <p><strong>${article.title}</strong></p>
    <p>${article.summary || "暂无详细描述"}</p>
    <h3>技术要点</h3>
    <ul>
      <li>来源: ${sourceName}</li>
      <li>发布时间: ${new Date(article.publishedAt).toLocaleString()}</li>
      <li>原文链接: <a href="${article.url}" target="_blank">${article.url}</a></li>
    </ul>
    <h3>推荐阅读</h3>
    <p>这篇文章展示了 ${sourceName} 社区的热门讨论。建议点击上方的"查看原文"链接访问原始内容以获得最佳阅读体验。</p>
    <p>在网络环境正常的情况下，系统会自动抓取并提取原文的正文内容，去除导航、广告等无关元素。</p>
  `;
}
export const handler: Handlers<ArticleDetailData> = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    const article = await getArticleById(id);
    if (!article) {
      return ctx.renderNotFound();
    }
    const fingerprint = generateFingerprint(req);
    const liked = await hasLiked(article.id, fingerprint);
    let contentHtml = "";
    try {
      const extracted = await extractContent(article.url, article.title);
      if (extracted.content && extracted.textContent.length > 100) {
        contentHtml = extracted.content;
      } else {
        contentHtml = generateMockContent(article);
      }
    } catch (error) {
      logError("Content extraction failed, using mock content", error);
      contentHtml = generateMockContent(article);
    }
    return ctx.render({
      article,
      contentHtml,
      liked,
    });
  },
};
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
export default function ArticleDetail({ data }: PageProps<ArticleDetailData>) {
  const { article, contentHtml, liked } = data;
  return (
    <>
      <Head>
        <title>{article.title} - News Aggregator</title>
      </Head>
      <div class="container">
        <a href="/" class="back-link">← 返回首页</a>
        <article class="article-detail">
          <h1>{article.title}</h1>
          <div class="meta">
            <div class="article-meta" style={{ marginBottom: "1rem" }}>
              <span class={`source-badge source-${article.source}`}>
                {getSourceName(article.source)}
              </span>
              {article.author && <span>作者: {article.author}</span>}
              <span>{formatDate(article.publishedAt)}</span>
              <LikeButton
                articleId={article.id}
                initialLikes={article.likes}
                initialLiked={liked}
              />
            </div>
            <div>
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--primary)", textDecoration: "none" }}
              >
                查看原文 →
              </a>
            </div>
          </div>
          <div class="article-content" dangerouslySetInnerHTML={{ __html: contentHtml }} />
        </article>
      </div>
    </>
  );
}
