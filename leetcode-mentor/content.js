// LeetCode Mentor - Chrome Extension Content Script

// IMPORTANT: Replace this with your actual n8n webhook URL
const N8N_WEBHOOK_URL = 'http://localhost:5678/webhook-test/leetcode-mentor';

console.log('🤖 LeetCode Mentor Extension is active and watching for NEW submissions...');

// This flag ensures we only scrape if the user actually submitted code
let isActivelySubmitting = false;

// 1. Arm the scraper when the user clicks the "Submit" button
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!target) return;

  const text = target.textContent?.trim();
  const innerText = target.innerText?.trim();

  // Check if click was on or inside the Submit button
  const isSubmitText = text === 'Submit' || innerText === 'Submit';
  const hasSubmitAttr = target.getAttribute('data-e2e-locator') === 'console-submit-button' ||
    target.closest('[data-e2e-locator="console-submit-button"]');

  if (isSubmitText || hasSubmitAttr) {
    console.log('🔘 Submit button clicked! Arming LeetCode Mentor scraper...');
    isActivelySubmitting = true;
  }
}, true); // Capture phase ensures LeetCode's internals can't block our listener


// 2. Watch the page for result changes
const observer = new MutationObserver(() => {
  const resultElement = document.querySelector('[data-e2e-locator="submission-result"]');
  if (!resultElement) return;

  const statusText = resultElement.textContent?.trim() || '';

  // Backup trigger: If we missed the click, but see "Pending", arm the scraper
  if (statusText === 'Pending' || statusText === 'Judging') {
    if (!isActivelySubmitting) {
      console.log('⏳ Judging state detected! Arming scraper...');
      isActivelySubmitting = true;
    }
    return;
  }

  // 3. If it says "Accepted" AND we are actively submitting, trigger the scrape!
  if (statusText.includes('Accepted') && isActivelySubmitting) {

    console.log('✅ New Submission Accepted! Scraping solution details...');

    // Disarm immediately so it ONLY FIRES EXACTLY ONCE
    isActivelySubmitting = false;

    try {
      // Scrape Slug
      const pathParts = window.location.pathname.split('/');
      const slug = pathParts[2] || 'unknown-problem';

      // Scrape Code
      let code = '';
      const lineElements = document.querySelectorAll('.view-line');
      const cmLines = document.querySelectorAll('.cm-line');

      if (lineElements.length > 0) {
        code = Array.from(lineElements).map(line => line.textContent).join('\n');
      } else if (cmLines.length > 0) {
        code = Array.from(cmLines).map(line => line.textContent).join('\n');
      } else {
        code = document.querySelector('.view-lines')?.textContent ||
          document.querySelector('.cm-content')?.textContent || '';
      }

      // Scrape Runtime and Memory
      let runtime = 'N/A';
      let memory = 'N/A';

      const allElements = document.querySelectorAll('div, span, p');
      for (const el of allElements) {
        const text = el.innerText || el.textContent || '';

        const rtMatch = text.match(/Runtime[\s\S]*?(\d+\s*ms)/i);
        if (rtMatch && runtime === 'N/A') runtime = rtMatch[1].trim();

        const memMatch = text.match(/Memory[\s\S]*?([\d\.]+\s*MB)/i);
        if (memMatch && memory === 'N/A') memory = memMatch[1].trim();

        if (runtime !== 'N/A' && memory !== 'N/A') break;
      }

      // Retrieve Chat ID and API Key from storage
      chrome.storage.local.get(['chatId', 'deepseekApiKey'], (result) => {
        const chatId = result.chatId;
        const deepseekApiKey = result.deepseekApiKey;

        if (!chatId || !deepseekApiKey) {
          console.warn('⚠️ LeetCode Mentor: Please click the extension icon to set your Telegram Chat ID and DeepSeek API Key.');
          return;
        }

        const payload = {
          slug: slug,
          code: code,
          runtime: runtime,
          memory: memory,
          chatId: chatId,
          deepseekApiKey: deepseekApiKey,
          timestamp: new Date().toISOString()
        };

        console.log('Sending payload to n8n webhook:', { ...payload, deepseekApiKey: '***hidden***' });

        if (N8N_WEBHOOK_URL === 'YOUR_N8N_WEBHOOK_URL') {
          console.warn('⚠️ N8N_WEBHOOK_URL is still set to placeholder! Please update it in content.js.');
          return;
        }

        // Send to n8n via background script to bypass page CORS / Localhost Private Network Access blocking
        console.log('📤 Sending payload to background worker to bypass CORS...');
        chrome.runtime.sendMessage({
          action: 'sendToWebhook',
          url: N8N_WEBHOOK_URL,
          payload: payload
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('❌ Extension messaging error:', chrome.runtime.lastError.message);
          } else if (response && response.success) {
            console.log('🚀 Successfully sent solution to n8n webhook via background worker!');
          } else {
            console.error('❌ Failed to send solution to n8n via background worker:', response ? (response.error || `Status: ${response.status}`) : 'No response');
          }
        });
      });

    } catch (error) {
      console.error('❌ Error scraping LeetCode submission:', error);
    }
  }
});

// Start observing
observer.observe(document.body, { childList: true, subtree: true });
