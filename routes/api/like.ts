import { Handlers } from "$fresh/server.ts";
import { addLike, hasLiked } from "../../utils/kv.ts";
import { generateFingerprint } from "../../utils/fingerprint.ts";
import { logError } from "../../utils/logger.ts";
export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json();
      const { articleId } = body;
      if (!articleId) {
        return new Response(JSON.stringify({ error: "articleId required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }
      const fingerprint = generateFingerprint(req);
      const alreadyLiked = await hasLiked(articleId, fingerprint);
      if (alreadyLiked) {
        const likes = await (await import("../../utils/kv.ts")).getLikeCount(articleId);
        return new Response(JSON.stringify({ likes }), {
          headers: { "Content-Type": "application/json" },
        });
      }
      const likes = await addLike(articleId, fingerprint);
      return new Response(JSON.stringify({ likes }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      logError("Like API error", error);
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
