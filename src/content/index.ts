import { extractJobDetails } from '../adapters';
import { detectFields } from '../utils/formDetector';
import { fillFormFields } from '../utils/formFiller';
import { getProfile, getResumes } from '../storage';

// Listen for messages from the popup or background scripts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'SCRAPE_JOB_DETAILS') {
    try {
      const details = extractJobDetails(document, window.location.href);
      sendResponse({ success: true, data: details });
    } catch (err: any) {
      sendResponse({ success: false, error: err.message });
    }
    return true;
  }

  if (message.type === 'DETECT_FIELDS') {
    try {
      const fields = detectFields(document);
      // Strip element node references before sending to avoid serialization issues
      const serializableFields = fields.map(f => ({
        id: f.id,
        type: f.type,
        label: f.label,
        placeholder: f.placeholder,
        name: f.name,
        htmlId: f.htmlId,
        required: f.required,
        predictedKey: f.predictedKey,
        options: f.options?.map(o => ({ label: o.label, value: o.value }))
      }));
      sendResponse({ success: true, data: serializableFields });
    } catch (err: any) {
      sendResponse({ success: false, error: err.message });
    }
    return true;
  }

  if (message.type === 'FILL_FORM') {
    handleFormFill()
      .then(res => sendResponse({ success: true, data: res }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleFormFill() {
  const profile = await getProfile();
  const resumes = await getResumes();
  
  // Find active resume
  const activeResume = resumes.find(r => r.id === profile.activeResumeId) || null;
  
  // Scan DOM
  const fields = detectFields(document);
  
  chrome.runtime.sendMessage({
    type: 'LOG_EVENT',
    logType: 'info',
    message: `Autofill triggered. Detected ${fields.length} inputs.`,
    details: fields.map(f => ({ label: f.label, type: f.type, required: f.required }))
  });

  // Extract unrecognized fields for AI mapping
  const unrecognizedFields = fields
    .filter(f => !f.predictedKey && f.type !== 'file')
    .map(f => ({
      id: f.id,
      label: f.label,
      placeholder: f.placeholder,
      name: f.name,
      type: f.type
    }));

  let aiMappings: Record<string, string | null> = {};

  // Request AI mapping if there are unrecognized fields and API Key is configured
  if (unrecognizedFields.length > 0 && profile.aiApiKey) {
    chrome.runtime.sendMessage({
      type: 'LOG_EVENT',
      logType: 'info',
      message: `Analyzing ${unrecognizedFields.length} custom fields with AI Mapping Engine.`
    });

    try {
      const aiResponse = await new Promise<any>((resolve, reject) => {
        chrome.runtime.sendMessage(
          { type: 'MAP_FIELDS_AI', fields: unrecognizedFields },
          (response) => {
            if (chrome.runtime.lastError) {
              reject(chrome.runtime.lastError);
            } else {
              resolve(response);
            }
          }
        );
      });

      if (aiResponse && aiResponse.success) {
        aiMappings = aiResponse.data;
        chrome.runtime.sendMessage({
          type: 'LOG_EVENT',
          logType: 'success',
          message: 'AI mapped fields successfully.',
          details: aiMappings
        });
      } else {
        chrome.runtime.sendMessage({
          type: 'LOG_EVENT',
          logType: 'warn',
          message: `AI mapping failed: ${aiResponse?.error || 'Unknown error'}. Falling back to default heuristics.`
        });
      }
    } catch (err: any) {
      chrome.runtime.sendMessage({
        type: 'LOG_EVENT',
        logType: 'warn',
        message: `Network error connecting to AI mapping: ${err.message}`
      });
    }
  }

  // Execute form fill
  const fillResult = await fillFormFields(fields, profile, activeResume, aiMappings);

  // Send detailed logs back to core extension
  fillResult.filled.forEach(f => {
    chrome.runtime.sendMessage({
      type: 'LOG_EVENT',
      logType: 'success',
      message: `Filled "${f.label}" with profile field [${f.field}]`,
      details: { value: f.value }
    });
  });

  fillResult.skipped.forEach(s => {
    chrome.runtime.sendMessage({
      type: 'LOG_EVENT',
      logType: 'info',
      message: `Skipped "${s.label}"`,
      details: { reason: s.reason }
    });
  });

  fillResult.warnings.forEach(w => {
    chrome.runtime.sendMessage({
      type: 'LOG_EVENT',
      logType: 'warn',
      message: `Warning: ${w}`
    });
  });

  return fillResult;
}
