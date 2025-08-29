// Buffalo Chrome Extension - Background Service Worker
// Handles badge updates and external communication

// Handle external messages from websites
chrome.runtime.onMessageExternal.addListener((request, sender, sendResponse) => {
  if (request.type === 'REQUEST_QUEUE') {
    handleQueueRequest(sendResponse);
    return true; // Keep message channel open for async response
  }
});

// Handle internal messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'UPDATE_BADGE') {
    updateBadge(request.count);
    sendResponse({ success: true });
  }
});

// Handle queue request from external websites
async function handleQueueRequest(sendResponse) {
  try {
    // Get queue data from storage
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    // Send response back to website
    sendResponse({
      success: true,
      articles: articles,
      count: articles.length
    });
    
  } catch (error) {
    console.error('Error handling queue request:', error);
    sendResponse({
      success: false,
      error: error.message
    });
  }
}

// Update badge with article count
function updateBadge(count) {
  const text = count > 0 ? count.toString() : '';
  const color = count > 0 ? '#8B4513' : '#666';
  
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

// Initialize badge on startup
chrome.runtime.onStartup.addListener(async () => {
  const result = await chrome.storage.local.get(['articleQueue']);
  const articles = result.articleQueue || [];
  updateBadge(articles.length);
});

// Initialize badge on install
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.storage.local.set({ articleQueue: [] });
    updateBadge(0);
  } else {
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    updateBadge(articles.length);
  }
});