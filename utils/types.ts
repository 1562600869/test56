export interface Article {
  id: string;
  source: "hackernews" | "devto" | "github";
  title: string;
  url: string;
  summary: string;
  author: string;
  publishedAt: Date;
  likes: number;
  content?: string;
}
export interface FeedConfig {
  name: string;
  type: "rss" | "json";
  url: string;
  source: "hackernews" | "devto" | "github";
}
