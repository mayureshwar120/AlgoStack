/**
 * AlgoStack LeetCode Companion - Background Service Worker (Manifest V3)
 */

chrome.runtime.onInstalled.addListener(() => {
  console.log('[AlgoStack Extension] Background service worker initialized');
});

// Detect tab navigation events on LeetCode
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === 'complete') {
    if (tab.url && tab.url.includes('leetcode.com/problems/')) {
      chrome.tabs.sendMessage(tabId, { type: 'URL_CHANGED', url: tab.url }).catch(() => {
        // Tab might not have content script injected yet or tab closed; ignore
      });
    }
  }
});
