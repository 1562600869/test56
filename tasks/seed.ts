import { saveArticles, setFetchStatus } from "../utils/kv.ts";
import type { Article } from "../utils/types.ts";
import { logInfo, logError } from "../utils/logger.ts";
const MOCK_ARTICLES: Article[] = [
  {
    id: "hn-001",
    source: "hackernews",
    title: "Show HN: I built a real-time collaborative editor in 500 lines of code",
    url: "https://github.com/demo/collab-editor",
    summary: "一个使用 WebSocket 和 CRDT 实现的极简协作编辑器，支持多人实时编辑、冲突自动解决。代码简洁易懂，适合学习实时同步协议。",
    author: "techfounder",
    publishedAt: new Date(Date.now() - 1000 * 60 * 30),
    likes: 42,
  },
  {
    id: "hn-002",
    source: "hackernews",
    title: "Why I switched from React to Preact for production",
    url: "https://blog.example.com/react-to-preact",
    summary: "在大型生产项目中切换到 Preact 的经验分享：体积减少 70%，性能提升 30%，生态兼容完美。",
    author: "reactdev",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    likes: 128,
  },
  {
    id: "hn-003",
    source: "hackernews",
    title: "Ask HN: What's your favorite database in 2026?",
    url: "https://news.ycombinator.com/item?id=123456",
    summary: "发起关于数据库选择的讨论：关系型 vs NoSQL，新兴数据库如 DuckDB、MotherDuck 的使用场景。",
    author: "dba_enthusiast",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
    likes: 89,
  },
  {
    id: "hn-004",
    source: "hackernews",
    title: "Deno 2.0 正式发布：性能提升 2 倍",
    url: "https://deno.com/blog/deno-2",
    summary: "Deno 2.0 带来了全新的 JS 运行时优化、内置 KV 数据库、更好的 npm 兼容性。",
    author: "denoteam",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 8),
    likes: 256,
  },
  {
    id: "dev-001",
    source: "devto",
    title: "Building a Full-Stack App with Deno and Fresh",
    url: "https://dev.to/example/deno-fresh-app",
    summary: "一步步教你使用 Deno 2.0 + Fresh 框架构建现代 Web 应用，包括 SSR、Islands 架构、KV 存储等最佳实践。",
    author: "deno_lover",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 1),
    likes: 56,
  },
  {
    id: "dev-002",
    source: "devto",
    title: "TypeScript 高级技巧：类型体操实战",
    url: "https://dev.to/example/typescript-tricks",
    summary: "分享 10 个实用的 TypeScript 高级技巧，包括条件类型、模板字面量类型、映射类型等。",
    author: "ts_master",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
    likes: 178,
  },
  {
    id: "dev-003",
    source: "devto",
    title: "从零实现一个简易版 Redis",
    url: "https://dev.to/example/build-redis",
    summary: "使用 Go 语言从零实现一个支持 SET/GET/EXPIRE 的简化版 Redis，深入理解网络编程和数据结构。",
    author: "golang_ninja",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 6),
    likes: 89,
  },
  {
    id: "dev-004",
    source: "devto",
    title: "Web 性能优化：从 5 秒到 1 秒的实战经历",
    url: "https://dev.to/example/perf-optimization",
    summary: "记录了一个电商网站从 5 秒加载时间优化到 1 秒以内的完整过程，包括代码分割、图片优化、缓存策略等。",
    author: "perf_engineer",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 10),
    likes: 234,
  },
  {
    id: "gh-001",
    source: "github",
    title: "facebook/react",
    url: "https://github.com/facebook/react",
    summary: "A declarative, efficient, and flexible JavaScript library for building user interfaces.",
    author: "facebook",
    publishedAt: new Date(Date.now() - 1000 * 60 * 15),
    likes: 0,
  },
  {
    id: "gh-002",
    source: "github",
    title: "vercel/next.js",
    url: "https://github.com/vercel/next.js",
    summary: "The React Framework for the Web",
    author: "vercel",
    publishedAt: new Date(Date.now() - 1000 * 60 * 45),
    likes: 0,
  },
  {
    id: "gh-003",
    source: "github",
    title: "denoland/deno",
    url: "https://github.com/denoland/deno",
    summary: "A modern runtime for JavaScript and TypeScript.",
    author: "denoland",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    likes: 0,
  },
  {
    id: "gh-004",
    source: "github",
    title: "tailwindlabs/tailwindcss",
    url: "https://github.com/tailwindlabs/tailwindcss",
    summary: "A utility-first CSS framework for rapid UI development",
    author: "tailwindlabs",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
    likes: 0,
  },
  {
    id: "gh-005",
    source: "github",
    title: "microsoft/vscode",
    url: "https://github.com/microsoft/vscode",
    summary: "Visual Studio Code",
    author: "microsoft",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 7),
    likes: 0,
  },
  {
    id: "gh-006",
    source: "github",
    title: "torvalds/linux",
    url: "https://github.com/torvalds/linux",
    summary: "Linux kernel source tree",
    author: "torvalds",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
    likes: 0,
  },
];
logInfo("Seeding database with mock data...");
try {
  await saveArticles(MOCK_ARTICLES);
  const sources = ["hackernews", "devto", "github"];
  for (const source of sources) {
    await setFetchStatus(source, true, new Date());
  }
  logInfo(`Successfully seeded ${MOCK_ARTICLES.length} articles`);
  logInfo("Sources initialized: Hacker News, Dev.to, GitHub Trending");
  Deno.exit(0);
} catch (error) {
  logError("Seeding failed", error);
  Deno.exit(1);
}
