// Read-only LinkedIn feed scraper. This file only ever *reads* the DOM - it
// never dispatches clicks, submits forms, or otherwise interacts with
// LinkedIn. Its sole job is answering a GET_CURRENT_POST message from the
// side panel with whatever is currently the most visible/focused post.
//
// LinkedIn ships atomic/hashed CSS classes (e.g. "f42d3fc1", "_20e3c592")
// that are regenerated per build and carry no meaning, so class-name
// selectors are NOT reliable here. Extraction is built around attributes
// that have to stay stable for functional/accessibility reasons instead:
// data-testid, href patterns (/in/, /company/), and aria-label. Legacy
// semantic class selectors are kept only as a last-resort fallback in case
// an older LinkedIn build still serves them.

export interface ExtractedPost {
  author: string;
  authorHeadline: string;
  postText: string;
  hashtags: string[];
  postType: "text" | "image" | "carousel" | "video" | "unknown";
  likes: number | null;
  comments: number | null;
}

const POST_TEXT_SELECTOR = "[data-testid='expandable-text-box']";

const PROFILE_LINK_SELECTOR = "a[href*='/in/'], a[href*='/company/']";

const LEGACY_POST_CONTAINER_SELECTORS = [
  "div.feed-shared-update-v2",
  "div.occludable-update",
  "div[data-urn*='urn:li:activity']",
  "div[data-id*='urn:li:activity']",
];

const LEGACY_TEXT_SELECTORS = [".update-components-text", ".feed-shared-text"];

const LEGACY_AUTHOR_SELECTORS = [
  ".update-components-actor__name",
  ".feed-shared-actor__name",
  "span.feed-shared-actor__name",
];

// When a post is opened in LinkedIn's detail modal/lightbox (clicking a post,
// "expanding" it from the feed), it renders inside one of these overlay
// containers, stacked on top of (but not replacing) the feed behind it.
const MODAL_CONTAINER_SELECTORS = ["[role='dialog']", ".artdeco-modal", ".artdeco-modal__content"];

function isElementVisible(el: Element): boolean {
  const htmlEl = el as HTMLElement;
  if (htmlEl.offsetParent === null && getComputedStyle(htmlEl).position !== "fixed") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/** True if the given element is what actually renders at its own center
 * point - i.e. it isn't hidden behind a modal backdrop or another overlay. */
function isUnoccluded(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  const cx = Math.min(Math.max(rect.left + rect.width / 2, 0), window.innerWidth - 1);
  const cy = Math.min(Math.max(rect.top + rect.height / 2, 0), window.innerHeight - 1);
  const topElement = document.elementFromPoint(cx, cy);
  if (!topElement) return false;
  return el.contains(topElement) || topElement.contains(el);
}

/** Like textContent, but treats <br> as a line break instead of nothing -
 * LinkedIn post bodies separate paragraphs with <br><br> rather than <p>
 * tags, so plain textContent runs paragraphs together with no spacing. */
function elementToPlainText(el: Element): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  return (clone.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

function queryFirstPlainText(root: Element, selectors: string[]): string {
  for (const selector of selectors) {
    const el = root.querySelector(selector);
    if (el) {
      const text = elementToPlainText(el);
      if (text) return text;
    }
  }
  return "";
}

/** Reads a person/company name off a profile link - the href pattern and
 * aria-label are far more stable than LinkedIn's hashed styling classes. */
function extractNameFromProfileLink(root: Element): string {
  const link = root.querySelector<HTMLAnchorElement>(PROFILE_LINK_SELECTOR);
  if (!link) return "";

  const ariaLabel = link.getAttribute("aria-label");
  if (ariaLabel) {
    const cleaned = ariaLabel
      .replace(/^View:?\s*/i, "")
      .replace(/['’]s\s+(profile|page).*$/i, "")
      .trim();
    if (cleaned) return cleaned;
  }

  const text = elementToPlainText(link);
  return text || "";
}

function parseCount(text: string): number | null {
  const match = text.replace(/,/g, "").match(/([\d.]+)\s*(K|M)?/i);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (Number.isNaN(value)) return null;
  const suffix = match[2]?.toUpperCase();
  if (suffix === "K") return Math.round(value * 1_000);
  if (suffix === "M") return Math.round(value * 1_000_000);
  return Math.round(value);
}

/** Scans aria-labels within root for reaction/comment counts - aria-labels
 * have to stay human-readable for screen readers, so they survive CSS class
 * hashing/rewrites that break className-based scraping. */
function findCountByAriaLabel(root: Element, kind: "reaction|like" | "comment"): number | null {
  const pattern =
    kind === "comment"
      ? /([\d.,]+\s*[KM]?)\s*comments?/i
      : /([\d.,]+\s*[KM]?)\s*(reactions?|likes?)/i;

  const candidates = root.querySelectorAll<HTMLElement>("[aria-label]");
  for (const el of Array.from(candidates)) {
    const label = el.getAttribute("aria-label") || "";
    const match = label.match(pattern);
    if (match) return parseCount(match[1]);
  }
  return null;
}

function detectPostType(root: Element): ExtractedPost["postType"] {
  if (root.querySelector("video, [data-test-id='video-player']")) return "video";
  const carouselIndicators = root.querySelectorAll(
    ".carousel-container, .document-s-container, li.carousel-slide, [data-test-id='carousel']"
  );
  if (carouselIndicators.length > 0) return "carousel";
  if (root.querySelector("img")) return "image";
  if (root.querySelector(POST_TEXT_SELECTOR) || root.querySelector(LEGACY_TEXT_SELECTORS.join(","))) {
    return "text";
  }
  return "unknown";
}

/** Given a post's text box, climbs up the DOM until it finds an ancestor
 * that also contains a profile link - i.e. the smallest wrapper that spans
 * both "who posted this" and "what they wrote", which is a good proxy for
 * the post card boundary regardless of what LinkedIn names its classes. */
function findPostCardFromTextBox(textBox: Element): Element {
  let el: Element = textBox;
  for (let i = 0; i < 10 && el.parentElement; i++) {
    el = el.parentElement;
    if (el.querySelector(PROFILE_LINK_SELECTOR)) {
      return el;
    }
  }
  return el;
}

function findAllPostElements(): Element[] {
  const seen = new Set<Element>();

  document.querySelectorAll(POST_TEXT_SELECTOR).forEach((textBox) => {
    seen.add(findPostCardFromTextBox(textBox));
  });

  for (const selector of LEGACY_POST_CONTAINER_SELECTORS) {
    document.querySelectorAll(selector).forEach((el) => seen.add(el));
  }

  return Array.from(seen);
}

function findOpenModalPost(): Element | null {
  for (const modalSelector of MODAL_CONTAINER_SELECTORS) {
    const modals = document.querySelectorAll(modalSelector);
    for (const modal of Array.from(modals)) {
      if (!isElementVisible(modal)) continue;

      const textBox = modal.querySelector(POST_TEXT_SELECTOR);
      if (textBox) return findPostCardFromTextBox(textBox);

      for (const postSelector of LEGACY_POST_CONTAINER_SELECTORS) {
        const post = modal.querySelector(postSelector);
        if (post) return post;
      }
      // Some detail views render the post's pieces directly inside the modal
      // without a distinct nested card wrapper - fall back to the modal
      // content itself so extraction still has something to read.
      if (modal.querySelector(LEGACY_TEXT_SELECTORS.join(","))) {
        return modal;
      }
    }
  }
  return null;
}

/** Ranks visible feed posts by on-screen area and returns the best candidate
 * that (a) isn't covered by a modal/overlay and (b) actually has extractable
 * text - LinkedIn virtualizes off-screen posts, so the single "most visible"
 * one is sometimes still a lightweight placeholder. */
function findCurrentlyVisibleFeedPost(): Element | null {
  const viewportHeight = window.innerHeight;

  const candidates = findAllPostElements()
    .map((post) => {
      const rect = post.getBoundingClientRect();
      const visibleTop = Math.max(rect.top, 0);
      const visibleBottom = Math.min(rect.bottom, viewportHeight);
      const visibleHeight = visibleBottom - visibleTop;
      return { post, visibleArea: visibleHeight > 0 ? visibleHeight * rect.width : 0 };
    })
    .filter((c) => c.visibleArea > 0)
    .sort((a, b) => b.visibleArea - a.visibleArea);

  for (const { post } of candidates) {
    if (!isUnoccluded(post)) continue;
    if (post.querySelector(POST_TEXT_SELECTOR) || post.querySelector(LEGACY_TEXT_SELECTORS.join(","))) {
      return post;
    }
  }

  return candidates[0]?.post ?? null;
}

function findCurrentPost(): Element | null {
  return findOpenModalPost() ?? findCurrentlyVisibleFeedPost();
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\p{L}0-9_]+/gu);
  return matches ? Array.from(new Set(matches)) : [];
}

function extractPostData(root: Element): ExtractedPost {
  const author = extractNameFromProfileLink(root) || queryFirstPlainText(root, LEGACY_AUTHOR_SELECTORS);

  const authorHeadline = queryFirstPlainText(root, [
    ".update-components-actor__description",
    ".feed-shared-actor__description",
  ]);

  const postText = queryFirstPlainText(root, [POST_TEXT_SELECTOR, ...LEGACY_TEXT_SELECTORS]);

  let likes = findCountByAriaLabel(root, "reaction|like");
  let comments = findCountByAriaLabel(root, "comment");

  if (likes === null || comments === null) {
    const socialCountsText = queryFirstPlainText(root, [
      ".social-details-social-counts",
      "[data-test-id='social-actions__reaction-count']",
    ]);
    if (likes === null) {
      const likesMatch = socialCountsText.match(/([\d.,]+\s*[KM]?)\s*(reactions?|likes?)/i);
      likes = likesMatch ? parseCount(likesMatch[1]) : null;
    }
    if (comments === null) {
      const commentsMatch = socialCountsText.match(/([\d.,]+\s*[KM]?)\s*comments?/i);
      comments = commentsMatch ? parseCount(commentsMatch[1]) : null;
    }
  }

  return {
    author,
    authorHeadline,
    postText,
    hashtags: extractHashtags(postText),
    postType: detectPostType(root),
    likes,
    comments,
  };
}

// Temporary diagnostics: logs exactly what the scraper sees so any remaining
// selector mismatches can be fixed from real data instead of guesswork. Safe
// to leave on - it only reads/logs, never touches the page.
const DEBUG = true;

function debugLog(chosen: Element | null, modalFound: boolean, extracted: ExtractedPost | null) {
  if (!DEBUG) return;
  console.group("[AI Comment Assistant] GET_CURRENT_POST debug");
  console.log("expandable-text-box matches:", document.querySelectorAll(POST_TEXT_SELECTOR).length);
  console.log("open modal detected:", modalFound);
  console.log("chosen element:", chosen);
  if (chosen) {
    console.log("chosen element outerHTML (first 2000 chars):", chosen.outerHTML.slice(0, 2000));
  }
  console.log("extracted result:", extracted);
  console.groupEnd();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "GET_CURRENT_POST") return undefined;

  try {
    const modalPost = findOpenModalPost();
    const post = modalPost ?? findCurrentlyVisibleFeedPost();
    if (!post) {
      debugLog(null, Boolean(modalPost), null);
      sendResponse({ error: "No LinkedIn post found on screen. Scroll to a post and try again." });
      return true;
    }
    const extracted = extractPostData(post);
    debugLog(post, Boolean(modalPost), extracted);
    sendResponse({ post: extracted });
  } catch (err) {
    sendResponse({ error: err instanceof Error ? err.message : "Failed to read the post." });
  }

  return true;
});
