document.addEventListener('DOMContentLoaded', () => {
  const chatIdInput = document.getElementById('chatId');
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const statusDiv = document.getElementById('status');

  // Load saved settings
  chrome.storage.local.get(['chatId', 'deepseekApiKey'], (result) => {
    if (result.chatId) {
      chatIdInput.value = result.chatId;
    }
    if (result.deepseekApiKey) {
      apiKeyInput.value = result.deepseekApiKey;
    }
  });

  // Save settings
  saveBtn.addEventListener('click', () => {
    const chatId = chatIdInput.value.trim();
    const deepseekApiKey = apiKeyInput.value.trim();

    if (!chatId || !deepseekApiKey) {
      showStatus('Please fill in both fields.', 'error');
      return;
    }

    chrome.storage.local.set({
      chatId: chatId,
      deepseekApiKey: deepseekApiKey
    }, () => {
      showStatus('Settings saved successfully!', 'success');
    });
  });

  function showStatus(text, type) {
    statusDiv.textContent = text;
    statusDiv.className = `status-msg ${type}`;
    
    // Hide status message after 3 seconds
    setTimeout(() => {
      statusDiv.style.opacity = '0';
      setTimeout(() => {
        statusDiv.textContent = '';
        statusDiv.className = 'status-msg';
        statusDiv.style.opacity = '1';
      }, 300);
    }, 3000);
  }
});
