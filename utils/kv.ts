import type { Article } from "./types.ts";
const kv = await Deno.openKv();
export const getKv = () => kv;
export async function saveArticles(articles: Article[]): Promise<void> {
  const tx = kv.atomic();
  for (const article of articles) {
    tx.set(["articles", article.id], article);
    tx.set(["articles_by_source", article.source, article.publishedAt.getTime()], article.id);
    tx.set(["articles_by_date", article.publishedAt.getTime()], article.id);
  }
  await tx.commit();
}
export async function getArticleById(id: string): Promise<Article | null> {
  const result = await kv.get<Article>(["articles", id]);
  return result.value;
}
export async function getArticlesBySource(source: string, limit = 50): Promise<Article[]> {
  const iter = kv.list<string>(
    { prefix: ["articles_by_source", source] },
    { reverse: true, limit }
  );
  const articles: Article[] = [];
  for await (const entry of iter) {
    const article = await getArticleById(entry.value);
    if (article) articles.push(article);
  }
  return articles;
}
export async function getAllArticles(limit = 100): Promise<Article[]> {
  const iter = kv.list<string>(
    { prefix: ["articles_by_date"] },
    { reverse: true, limit }
  );
  const articles: Article[] = [];
  for await (const entry of iter) {
    const article = await getArticleById(entry.value);
    if (article) articles.push(article);
  }
  return articles;
}
export async function addLike(articleId: string, fingerprint: string): Promise<number> {
  const likeKey = ["likes", articleId, fingerprint];
  const existingLike = await kv.get<boolean>(likeKey);
  if (existingLike.value) {
    const article = await getArticleById(articleId);
    return article?.likes ?? 0;
  }
  const article = await getArticleById(articleId);
  if (!article) return 0;
  article.likes = (article.likes || 0) + 1;
  const tx = kv.atomic();
  tx.set(likeKey, true);
  tx.set(["articles", articleId], article);
  await tx.commit();
  return article.likes;
}
export async function hasLiked(articleId: string, fingerprint: string): Promise<boolean> {
  const result = await kv.get<boolean>(["likes", articleId, fingerprint]);
  return !!result.value;
}
export async function getLikeCount(articleId: string): Promise<number> {
  const article = await getArticleById(articleId);
  return article?.likes ?? 0;
}
export async function setFetchStatus(source: string, success: boolean, timestamp: Date, error?: string): Promise<void> {
  await kv.set(["fetch_status", source], {
    success,
    timestamp,
    error,
  });
}
export async function getFetchStatus(source: string): Promise<{ success: boolean; timestamp: Date; error?: string } | null> {
  const result = await kv.get(["fetch_status", source]);
  return result.value;
}
export async function searchArticles(keyword: string): Promise<Article[]> {
  const articles = await getAllArticles(200);
  const lowerKeyword = keyword.toLowerCase();
  return articles.filter(
    (a) =>
      a.title.toLowerCase().includes(lowerKeyword) ||
      a.summary.toLowerCase().includes(lowerKeyword) ||
      a.author.toLowerCase().includes(lowerKeyword)
  );
}
