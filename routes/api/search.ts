import { Handlers } from "$fresh/server.ts";
import { searchArticles } from "../../utils/kv.ts";
export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const keyword = url.searchParams.get("q") || "";
    if (!keyword.trim()) {
      return new Response(JSON.stringify({ articles: [] }), {
        headers: { "Content-Type": "application/json" },
      });
    }
    const articles = await searchArticles(keyword);
    return new Response(JSON.stringify({ articles }), {
      headers: { "Content-Type": "application/json" },
    });
  },
};
