import { getProfile, addLog } from '../storage';
import { generateCoverLetter, mapFieldsWithAI } from '../ai';

// Initialize the background worker
chrome.runtime.onInstalled.addListener(() => {
  addLog('info', 'Job Auto Apply AI extension installed successfully.');
});

// Listener for runtime messages
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GENERATE_COVER_LETTER') {
    // Run async inside background worker to avoid blocking
    getProfile()
      .then((profile) => {
        return generateCoverLetter(profile, message.job, message.style);
      })
      .then((coverLetter) => {
        sendResponse({ success: true, data: coverLetter });
      })
      .catch((error) => {
        addLog('error', 'Background Cover Letter generation failed', error.message);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep message channel open for sendResponse
  }

  if (message.type === 'MAP_FIELDS_AI') {
    getProfile()
      .then((profile) => {
        return mapFieldsWithAI(profile, message.fields);
      })
      .then((mappings) => {
        sendResponse({ success: true, data: mappings });
      })
      .catch((error) => {
        addLog('error', 'Background AI field mapping failed', error.message);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.type === 'LOG_EVENT') {
    addLog(message.logType, message.message, message.details)
      .then(() => sendResponse({ success: true }));
    return true;
  }
});
