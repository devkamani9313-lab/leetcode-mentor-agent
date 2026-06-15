// LeetCode Mentor - Chrome Extension Background Script
// Handles proxying network requests to local n8n server to bypass page CORS & Private Network Access restrictions.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'sendToWebhook') {
    console.log('Sending submission payload to local n8n server:', request.url);
    
    fetch(request.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request.payload)
    })
    .then(response => {
      if (response.ok) {
        sendResponse({ success: true });
      } else {
        console.error('Failed to send to n8n webhook. Status:', response.status);
        sendResponse({ success: false, status: response.status });
      }
    })
    .catch(error => {
      console.error('Error fetching to local n8n:', error);
      sendResponse({ success: false, error: error.message || error.toString() });
    });
    
    // Returning true keeps the sendResponse channel open for asynchronous reply
    return true;
  }
});
