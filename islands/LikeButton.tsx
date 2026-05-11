import { signal } from "@preact/signals";
import { useState } from "preact/hooks";
interface LikeButtonProps {
  articleId: string;
  initialLikes: number;
  initialLiked: boolean;
}
export default function LikeButton({
  articleId,
  initialLikes,
  initialLiked,
}: LikeButtonProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initialLiked);
  const [loading, setLoading] = useState(false);
  async function handleClick() {
    if (loading || liked) return;
    setLoading(true);
    try {
      const response = await fetch("/api/like", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ articleId }),
      });
      if (response.ok) {
        const data = await response.json();
        setLikes(data.likes);
        setLiked(true);
      }
    } catch (error) {
      console.error("Like failed:", error);
    } finally {
      setLoading(false);
    }
  }
  return (
    <button
      class={`like-btn ${liked ? "liked" : ""}`}
      onClick={handleClick}
      disabled={loading || liked}
    >
      <span>{liked ? "❤️" : "🤍"}</span>
      <span>{likes}</span>
    </button>
  );
}
