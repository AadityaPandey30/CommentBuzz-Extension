// Service worker: the only job here is opening the side panel when the
// toolbar icon is clicked. This extension never automates LinkedIn actions -
// there is intentionally no code here (or anywhere) that clicks, likes,
// comments, or posts on the user's behalf.

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
});
