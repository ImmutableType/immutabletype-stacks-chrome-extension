// ImmutableType Stacks Extension - Complete Architecture
// Focus: Local storage bookmarking with clean export

// Allowed domains for future integration (if needed)
const ALLOWED_DOMAINS = ['https://immutabletype.com', 'http://localhost:3000'];

// Initialize when popup opens
document.addEventListener('DOMContentLoaded', async () => {
  await initializeExtension();
  setupEventListeners();
});

async function initializeExtension() {
  try {
    await loadCurrentPageInfo();
    await loadSavedArticles();
    setupCommunicationListener();
  } catch (error) {
    console.error('Initialization error:', error);
    showStatusMessage('Failed to initialize extension', 'error');
  }
}

function setupEventListeners() {
  // Save current page
  document.getElementById('save-btn')?.addEventListener('click', saveCurrentPage);
  
  // Visit site button
  document.getElementById('visit-site-btn')?.addEventListener('click', openImmutableType);
  
  // Queue management
  document.getElementById('clear-queue-btn')?.addEventListener('click', clearQueue);
  document.getElementById('export-queue-btn')?.addEventListener('click', exportQueue);
}

// Load current page metadata
async function loadCurrentPageInfo() {
  try {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    
    // Check for restricted pages
    if (!tab.url.startsWith('http')) {
      document.getElementById('page-title').textContent = 'Extension pages not supported';
      document.getElementById('page-domain').textContent = 'Cannot save system pages';
      document.getElementById('save-btn').disabled = true;
      return;
    }
    
    // Update basic info
    document.getElementById('page-title').textContent = tab.title || 'Untitled';
    document.getElementById('page-domain').textContent = new URL(tab.url).hostname;
    document.getElementById('page-favicon').src = tab.favIconUrl || '';
    
    // Enable save button
    document.getElementById('save-btn').disabled = false;
    
  } catch (error) {
    console.error('Error loading page info:', error);
    document.getElementById('page-title').textContent = 'Error loading page';
    document.getElementById('page-domain').textContent = 'Please try refreshing';
    document.getElementById('save-btn').disabled = true;
  }
}

// Extract page description via content script
async function extractPageDescription(tabId) {
  try {
    const result = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // Try multiple methods to get description
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && metaDesc.content) {
          return metaDesc.content.substring(0, 200);
        }
        
        const ogDesc = document.querySelector('meta[property="og:description"]');
        if (ogDesc && ogDesc.content) {
          return ogDesc.content.substring(0, 200);
        }
        
        // Fallback: first paragraph
        const firstP = document.querySelector('p');
        if (firstP && firstP.textContent) {
          return firstP.textContent.substring(0, 200);
        }
        
        return 'No description available';
      }
    });
    
    return result[0]?.result || 'No description available';
  } catch (error) {
    // Silently handle restricted pages
    if (error.message.includes('cannot be scripted') || 
        error.message.includes('extensions gallery')) {
      return 'Description not available on this page';
    }
    console.error('Error extracting description:', error);
    return 'No description available';
  }
}

// Save current page to queue
async function saveCurrentPage() {
  const saveBtn = document.getElementById('save-btn');
  const feedback = document.getElementById('save-feedback');
  
  // Decode HTML entities helper
  function decodeHtmlEntities(text) {
    if (!text) return text;
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }
  
  try {
    // Update UI to show saving
    saveBtn.disabled = true;
    saveBtn.querySelector('.btn-text').textContent = 'Stacking...';
    saveBtn.querySelector('.btn-spinner').classList.remove('hidden');
    
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    
    // Create article object
    const article = {
      id: generateId(),
      title: decodeHtmlEntities(tab.title) || 'Untitled',
      url: tab.url,
      description: await extractPageDescription(tab.id),
      domain: new URL(tab.url).hostname,
      favicon: tab.favIconUrl || `https://www.google.com/s2/favicons?domain=${new URL(tab.url).hostname}&sz=32`,
      timestamp: Date.now(),
      status: 'queued'
    };
    
    // Get existing articles
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    // Check for duplicates
    const exists = articles.find(a => a.url === article.url);
    if (exists) {
      showFeedback('Already in your stack!', 'error');
      return;
    }
    
    // Add to queue
    articles.unshift(article); // Add to beginning
    await chrome.storage.local.set({ articleQueue: articles });
    
    // Update UI
    showFeedback('Added to your stack!', 'success');
    await loadSavedArticles();
    
    // Update badge
    await chrome.runtime.sendMessage({ 
      action: 'UPDATE_BADGE', 
      count: articles.length 
    });
    
  } catch (error) {
    console.error('Error saving article:', error);
    showFeedback('Failed to save: ' + error.message, 'error');
  } finally {
    // Reset button
    saveBtn.disabled = false;
    saveBtn.querySelector('.btn-text').textContent = 'Stack it';
    saveBtn.querySelector('.btn-spinner').classList.add('hidden');
  }
}

// Load and display saved articles
async function loadSavedArticles() {
  try {
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    displayArticles(articles);
  } catch (error) {
    console.error('Error loading articles:', error);
    showStatusMessage('Failed to load articles', 'error');
  }
}

// Display articles in the queue
function displayArticles(articles) {
  const historyList = document.getElementById('history-list');
  const historyCount = document.getElementById('history-count');
  const headerBadge = document.getElementById('header-badge');
  
  historyCount.textContent = articles.length.toString();
  headerBadge.textContent = articles.length.toString();
  
  if (articles.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
          </svg>
        </div>
        <p class="empty-title">Your stack is empty</p>
        <p class="empty-subtitle">Start saving pages, social posts, PDFs, and links you want to keep</p>
      </div>
    `;
    return;
  }
  
  historyList.innerHTML = articles.map(article => {
    const timeAgo = getTimeAgo(article.timestamp);
    const cleanTitle = article.title.replace(/[<>&"']/g, function(match) {
      const escapes = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' };
      return escapes[match];
    });
    const cleanDomain = article.domain.replace(/[<>&"']/g, function(match) {
      const escapes = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' };
      return escapes[match];
    });
    
    return `
      <div class="article-card" data-url="${article.url}">
        <img src="${article.favicon}" alt="" class="card-favicon" 
     onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0iI2YyZjRmNyIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiNmMmY0ZjciLz48L3N2Zz4='">
        <div class="card-content">
          <div class="card-title">${cleanTitle}</div>
          <div class="card-meta">
            <span class="card-domain">${cleanDomain}</span>
            <span class="card-time">${timeAgo}</span>
          </div>
        </div>
        <button class="card-remove" data-id="${article.id}" title="Remove from stack">&times;</button>
      </div>
    `;
  }).join('');
  
  // Add click listeners
  historyList.querySelectorAll('.article-card').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('card-remove')) {
        e.stopPropagation();
        removeArticle(e.target.dataset.id);
      } else {
        chrome.tabs.create({ url: item.dataset.url });
      }
    });
  });
}

// Remove article from queue
async function removeArticle(id) {
  try {
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    const updated = articles.filter(a => a.id !== id);
    await chrome.storage.local.set({ articleQueue: updated });
    
    displayArticles(updated);
    showStatusMessage('Removed from stack', 'success');
    
    // Update badge
    await chrome.runtime.sendMessage({ 
      action: 'UPDATE_BADGE', 
      count: updated.length 
    });
    
  } catch (error) {
    console.error('Error removing article:', error);
    showStatusMessage('Failed to remove', 'error');
  }
}

// Clear entire queue
async function clearQueue() {
  if (!confirm('Are you sure you want to clear your entire stack?')) {
    return;
  }
  
  try {
    await chrome.storage.local.set({ articleQueue: [] });
    displayArticles([]);
    showStatusMessage('Stack cleared', 'success');
    
    // Update badge
    await chrome.runtime.sendMessage({ 
      action: 'UPDATE_BADGE', 
      count: 0 
    });
    
  } catch (error) {
    console.error('Error clearing stack:', error);
    showStatusMessage('Failed to clear stack', 'error');
  }
}

// Copy formatted stack to clipboard
async function exportQueue() {
  try {
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    if (articles.length === 0) {
      showStatusMessage('No items to copy', 'error');
      return;
    }
    
    // Format articles for clipboard
    const formattedText = formatArticlesForClipboard(articles);
    
    // Copy to clipboard
    await navigator.clipboard.writeText(formattedText);
    
    showStatusMessage(`Copied ${articles.length} articles to clipboard`, 'success');
    
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    showStatusMessage('Failed to copy to clipboard', 'error');
  }
}

// Format articles for sharing
function formatArticlesForClipboard(articles) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  
  let formatted = `My ImmutableType Stacks - ${dateStr}\n\n`;
  
  articles.forEach((article, index) => {
    formatted += `• ${article.title} - ${article.domain}\n`;
    if (article.description && article.description !== 'No description available') {
      formatted += `  "${article.description}"\n`;
    }
    formatted += `  ${article.url}\n\n`;
  });
  
  return formatted.trim();
}

// Open ImmutableType website
function openImmutableType() {
  chrome.tabs.create({ url: 'https://immutabletype.com' });
}

// Setup communication listener for website integration
function setupCommunicationListener() {
  // Listen for messages from allowed domains
  window.addEventListener('message', async (event) => {
    // Verify origin
    if (!ALLOWED_DOMAINS.includes(event.origin)) {
      console.warn('Ignored message from unauthorized origin:', event.origin);
      return;
    }
    
    if (event.data.type === 'REQUEST_QUEUE') {
      await handleQueueRequest(event);
    }
  });
}

// Handle queue data requests from website
async function handleQueueRequest(event) {
  try {
    // Ask user for permission
    const userApproved = confirm(
      `${event.origin} wants to access your saved articles stack. Allow?`
    );
    
    if (!userApproved) {
      event.source.postMessage({
        type: 'QUEUE_RESPONSE',
        error: 'User denied access'
      }, event.origin);
      return;
    }
    
    // Get queue data
    const result = await chrome.storage.local.get(['articleQueue']);
    const articles = result.articleQueue || [];
    
    // Send response
    event.source.postMessage({
      type: 'QUEUE_RESPONSE',
      success: true,
      articles: articles,
      count: articles.length
    }, event.origin);
    
    showStatusMessage('Stack data shared with website', 'success');
    
  } catch (error) {
    console.error('Error handling queue request:', error);
    event.source.postMessage({
      type: 'QUEUE_RESPONSE',
      error: 'Failed to retrieve stack data'
    }, event.origin);
  }
}

// Utility functions
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getTimeAgo(timestamp) {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function showFeedback(message, type = 'info') {
  const feedback = document.getElementById('save-feedback');
  feedback.textContent = message;
  feedback.className = `feedback ${type}`;
  feedback.classList.remove('hidden');
  
  setTimeout(() => {
    feedback.classList.add('hidden');
  }, 3000);
}

function showStatusMessage(message, type = 'info') {
  const status = document.getElementById('status-message');
  status.textContent = message;
  status.className = `status ${type}`;
  status.classList.remove('hidden');
  
  setTimeout(() => {
    status.classList.add('hidden');
  }, 2000);
}