import { type PageProps } from "$fresh/server.ts";
export default function App({ Component }: PageProps) {
  return (
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>News Aggregator</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <header class="site-header">
          <div class="container">
            <h1><a href="/">📰 News Aggregator</a></h1>
            <p class="subtitle">聚合 Hacker News, Dev.to, GitHub Trending 的技术文章</p>
          </div>
        </header>
        <main class="main-content">
          <Component />
        </main>
        <footer class="site-footer">
          <div class="container">
            <p>Built with Deno 2.0 + Fresh Framework</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
