// Update badge when a highlight is made
chrome.runtime.onMessage.addListener((message, sender) => {
  // accept both old "UPDATE_COUNT" and new "UPDATE_BADGE"
  if (message.type === 'UPDATE_COUNT' || message.type === 'UPDATE_BADGE') {
    const count =
      typeof message.count === 'number' ? message.count : message.count ?? 0;
    const countText = count > 0 ? count.toString() : '';

    chrome.action.setBadgeText({
      text: countText,
      tabId: sender.tab?.id,
    });
    chrome.action.setBadgeBackgroundColor({
      color: '#4688F1',
      tabId: sender.tab?.id,
    });
  }
});

// Setup Context Menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'highlight-selection',
    title: 'Highlight Selected Text',
    contexts: ['selection'],
  });
});

// Handle Context Menu Click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'highlight-selection' && tab?.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_HIGHLIGHT' });
  }
});
