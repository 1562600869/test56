import { signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
interface Article {
  id: string;
  source: "hackernews" | "devto" | "github";
  title: string;
  url: string;
  summary: string;
  author: string;
  publishedAt: string;
  likes: number;
}
interface SearchBoxProps {
  initialKeyword?: string;
  activeTab?: string;
}
const searchResults = signal<Article[]>([]);
const isSearching = signal(false);
const searchCount = signal(0);
export default function SearchBox({ initialKeyword = "", activeTab = "all" }: SearchBoxProps) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialKeyword);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);
  useEffect(() => {
    if (!debouncedKeyword.trim()) {
      searchResults.value = [];
      searchCount.value = 0;
      isSearching.value = false;
      return;
    }
    isSearching.value = true;
    const params = new URLSearchParams({ q: debouncedKeyword });
    fetch(`/api/search?${params}`)
      .then((res) => res.json())
      .then((data: { articles: Article[] }) => {
        searchResults.value = data.articles;
        searchCount.value = data.articles.length;
        isSearching.value = false;
      })
      .catch(() => {
        isSearching.value = false;
      });
  }, [debouncedKeyword]);
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" && keyword.trim()) {
      const params = new URLSearchParams({ q: keyword.trim() });
      if (activeTab !== "all") {
        params.set("tab", activeTab);
      }
      window.location.href = `/?${params.toString()}`;
    }
    if (e.key === "Escape") {
      setKeyword("");
      window.location.href = `/?${activeTab !== "all" ? `tab=${activeTab}` : ""}`;
    }
  }
  function handleSearchClick() {
    if (!keyword.trim()) return;
    const params = new URLSearchParams({ q: keyword.trim() });
    if (activeTab !== "all") {
      params.set("tab", activeTab);
    }
    window.location.href = `/?${params.toString()}`;
  }
  return (
    <div class="search-box">
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <input
          type="text"
          class="search-input"
          placeholder="搜索文章标题、摘要、作者...（按 Enter 搜索）"
          value={keyword}
          onInput={(e) => setKeyword((e.target as HTMLInputElement).value)}
          onKeyDown={handleKeyDown}
        />
        {keyword.trim() && (
          <button
            onClick={handleSearchClick}
            style={{
              padding: "0 1.5rem",
              background: "var(--primary)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600",
              whiteSpace: "nowrap",
            }}
          >
            搜索
          </button>
        )}
      </div>
      {(isSearching.value || searchResults.value.length > 0 || debouncedKeyword.trim()) && (
        <div class="search-results">
          {isSearching.value
            ? "实时搜索中..."
            : debouncedKeyword.trim()
            ? `找到 ${searchCount.value} 个结果（关键词: "${debouncedKeyword}"）- 按 Enter 查看详情`
            : ""}
        </div>
      )}
    </div>
  );
}
export { searchResults };
