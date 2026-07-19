import type { ExtractedPost } from "./types";

/** Asks the content script running in the active tab for the currently
 * visible LinkedIn post. Throws if the active tab isn't LinkedIn or no post
 * is on screen. */
export async function getCurrentPost(): Promise<ExtractedPost> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    throw new Error("No active tab found.");
  }
  if (!tab.url?.includes("linkedin.com")) {
    throw new Error("Open a LinkedIn feed or post first.");
  }

  const response = await chrome.tabs.sendMessage(tab.id, { type: "GET_CURRENT_POST" }).catch(() => {
    throw new Error("Couldn't reach the LinkedIn page. Try reloading it.");
  });

  if (response?.error) {
    throw new Error(response.error);
  }
  if (!response?.post) {
    throw new Error("No post detected on screen.");
  }

  return response.post as ExtractedPost;
}
