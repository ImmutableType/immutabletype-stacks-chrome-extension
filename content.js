// Buffalo Chrome Extension - Content Script
// Only run on localhost:3000
if (window.location.origin === 'http://localhost:3000') {
  // Listen for messages from the website
  window.addEventListener('message', async (event) => {
    // Only handle messages from the same origin
    if (event.origin !== window.location.origin) return;
    
    if (event.data.type === 'REQUEST_QUEUE' && event.data.source === 'website') {
      try {
        // Get articles from extension storage
        const result = await chrome.storage.local.get(['articleQueue']);
        const articles = result.articleQueue || [];
        
        // Send response back to website
        window.postMessage({
          type: 'QUEUE_RESPONSE',
          success: true,
          articles: articles,
          count: articles.length,
          source: 'extension'
        }, window.location.origin);
        
      } catch (error) {
        console.error('Error getting queue:', error);
        
        window.postMessage({
          type: 'QUEUE_RESPONSE',
          success: false,
          error: error.message,
          source: 'extension'
        }, window.location.origin);
      }
    }
  });
}