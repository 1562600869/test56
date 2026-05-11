import { fetchAllFeeds } from "../utils/feeds.ts";
import { saveArticles } from "../utils/kv.ts";
import { logInfo, logError } from "../utils/logger.ts";
logInfo("Starting manual RSS fetch...");
try {
  const articles = await fetchAllFeeds();
  if (articles.length > 0) {
    await saveArticles(articles);
    logInfo(`Successfully saved ${articles.length} articles`);
  } else {
    logInfo("No articles fetched");
  }
  Deno.exit(0);
} catch (error) {
  logError("Manual fetch failed", error);
  Deno.exit(1);
}
