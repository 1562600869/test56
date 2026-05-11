import { fetchAllFeeds } from "../utils/feeds.ts";
import { saveArticles } from "../utils/kv.ts";
import { logInfo, logError } from "../utils/logger.ts";
logInfo("Starting RSS fetch loop (every hour)...");
async function runFetch() {
  try {
    logInfo("Fetching RSS feeds...");
    const articles = await fetchAllFeeds();
    if (articles.length > 0) {
      await saveArticles(articles);
      logInfo(`Saved ${articles.length} articles`);
    } else {
      logInfo("No new articles fetched");
    }
  } catch (error) {
    logError("Fetch failed", error);
  }
}
await runFetch();
setInterval(async () => {
  await runFetch();
}, 60 * 60 * 1000);
