import { logInfo, logWarn, logError } from "./logger.ts";
import { fetchAllFeeds } from "./feeds.ts";
import { saveArticles } from "./kv.ts";
const isDenoDeploy = Deno.env.get("DENO_DEPLOYMENT_ID") !== undefined;
if (!isDenoDeploy) {
  logWarn("Not running in Deno Deploy, Cron tasks disabled (use manual fetch task)");
} else {
  Deno.cron("Fetch RSS feeds", "0 * * * *", async () => {
    logInfo("Running scheduled RSS fetch...");
    try {
      const articles = await fetchAllFeeds();
      if (articles.length > 0) {
        await saveArticles(articles);
        logInfo(`Saved ${articles.length} articles from scheduled fetch`);
      } else {
        logWarn("No articles fetched - using cached data");
      }
    } catch (error) {
      logError("Scheduled fetch failed", error);
    }
  });
  logInfo("Cron task scheduled for every hour");
}
