import { DOMParser, Element, HTMLDocument } from "deno_dom";
import { logError, logInfo } from "./logger.ts";
export interface ExtractResult {
  title: string;
  content: string;
  textContent: string;
}
const UNLIKELY_CANDIDATES = [
  "nav",
  "header",
  "footer",
  "aside",
  "sidebar",
  "advert",
  "ad-",
  "adsense",
  "social",
  "share",
  "comment",
  "footer",
  "menu",
  "pagination",
  "breadcrumb",
  "related",
  "tag",
  "meta",
];
const POSITIVE_SCORE = [
  "article",
  "body",
  "content",
  "entry",
  "hentry",
  "main",
  "page",
  "post",
  "text",
];
const NEGATIVE_SCORE = [
  "hidden",
  "nav",
  "navigation",
  "menu",
  "header",
  "footer",
  "sidebar",
  "aside",
  "comment",
  "footer",
];
const CLS_WHITE_LIST = [
  "article",
  "entry",
  "content",
  "post",
  "main",
  "text",
];
function getClassWeight(el: Element): number {
  let weight = 0;
  const className = el.className?.toLowerCase() || "";
  const id = el.id?.toLowerCase() || "";
  for (const pos of POSITIVE_SCORE) {
    if (className.includes(pos) || id.includes(pos)) {
      weight += 25;
    }
  }
  for (const neg of NEGATIVE_SCORE) {
    if (className.includes(neg) || id.includes(neg)) {
      weight -= 25;
    }
  }
  return weight;
}
function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}
function scoreNode(node: Element): { node: Element; score: number } {
  let score = 1;
  const tagName = node.tagName?.toLowerCase();
  if (tagName === "article") score += 50;
  if (tagName === "section") score += 25;
  if (tagName === "div") score += 5;
  if (tagName === "pre" || tagName === "code" || tagName === "blockquote") score += 25;
  if (tagName === "h1" || tagName === "h2" || tagName === "h3") score += 10;
  if (tagName === "nav" || tagName === "aside" || tagName === "footer" || tagName === "header") score -= 50;
  score += getClassWeight(node);
  const text = node.textContent?.trim() || "";
  const wordCount = countWords(text);
  if (wordCount > 200) score += Math.min(50, Math.floor(wordCount / 10));
  const pCount = node.querySelectorAll("p").length;
  score += pCount * 5;
  return { node, score };
}
function removeUnlikelyNodes(doc: HTMLDocument): void {
  const nodes = doc.querySelectorAll("div, section, aside, nav, header, footer");
  for (const node of nodes) {
    const className = (node as Element).className?.toLowerCase() || "";
    const id = (node as Element).id?.toLowerCase() || "";
    const combined = `${id} ${className}`;
    for (const candidate of UNLIKELY_CANDIDATES) {
      if (combined.includes(candidate)) {
        if (!CLS_WHITE_LIST.some((w) => combined.includes(w))) {
          try {
            (node as Element).parentNode?.removeChild(node as Element);
          } catch {
          }
          break;
        }
      }
    }
  }
}
function extractTitle(doc: HTMLDocument, originalTitle: string): string {
  const h1 = doc.querySelector("h1");
  if (h1?.textContent?.trim()) {
    return h1.textContent.trim();
  }
  const articleTitle = doc.querySelector(".entry-title, .post-title, .article-title, [itemprop='headline']");
  if (articleTitle?.textContent?.trim()) {
    return articleTitle.textContent.trim();
  }
  return originalTitle;
}
function findBestCandidate(doc: HTMLDocument): Element | null {
  const candidates: { node: Element; score: number }[] = [];
  const nodes = doc.querySelectorAll("div, article, section");
  for (const node of nodes) {
    const el = node as Element;
    const scored = scoreNode(el);
    if (scored.score > 0) {
      candidates.push(scored);
    }
  }
  if (candidates.length === 0) {
    return null;
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].node;
}
function cleanContent(element: Element): Element {
  const cloned = element.cloneNode(true) as Element;
  const toRemove: string[] = ["script", "style", "noscript", "iframe", "nav", "aside", "header", "footer"];
  for (const tag of toRemove) {
    const elements = cloned.querySelectorAll(tag);
    for (const el of elements) {
      try {
        (el as Element).parentNode?.removeChild(el as Element);
      } catch {
      }
    }
  }
  const emptyTags = cloned.querySelectorAll("p, div, span");
  for (const el of emptyTags) {
    const text = (el as Element).textContent?.trim() || "";
    if (text.length < 5) {
      try {
        (el as Element).parentNode?.removeChild(el as Element);
      } catch {
      }
    }
  }
  return cloned;
}
function convertToHTML(element: Element): string {
  const innerHTML = element.innerHTML || "";
  let html = innerHTML;
  html = html.replace(/\s+/g, " ").trim();
  html = html.replace(/<\/*(script|style|noscript|iframe|meta|link)[^>]*>/gi, "");
  return html;
}
export async function extractContent(url: string, originalTitle: string): Promise<ExtractResult> {
  try {
    logInfo("Extracting content", { url });
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; NewsAggregator/1.0)",
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const title = extractTitle(doc, originalTitle);
    removeUnlikelyNodes(doc);
    let bestCandidate = findBestCandidate(doc);
    if (!bestCandidate) {
      const body = doc.querySelector("body");
      if (!body) {
        return { title, content: "", textContent: "" };
      }
      bestCandidate = body;
    }
    const cleaned = cleanContent(bestCandidate);
    const contentHtml = convertToHTML(cleaned);
    const textContent = cleaned.textContent?.trim() || "";
    return {
      title,
      content: contentHtml,
      textContent,
    };
  } catch (error) {
    logError("Failed to extract content", error, { url });
    return {
      title: originalTitle,
      content: "",
      textContent: "",
    };
  }
}
