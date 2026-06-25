import { UserProfile, Resume } from '../types';
import { DetectedField } from './formDetector';

export interface FillResult {
  filled: Array<{ label: string; value: string; field: string }>;
  skipped: Array<{ label: string; reason: string }>;
  warnings: string[];
}

// React/Vue form support: set value using prototype descriptors
const setInputValue = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const prototype = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  
  if (descriptor && descriptor.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  
  // Dispatch input events
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
};

const base64ToBlob = (base64: string, mimeType: string): Blob => {
  const sliceSize = 512;
  const byteCharacters = atob(base64);
  const byteArrays = [];

  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
    const slice = byteCharacters.slice(offset, offset + sliceSize);
    const byteNumbers = new Array(slice.length);
    
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    
    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }

  return new Blob(byteArrays, { type: mimeType });
};

// Check if a label resembles custom QA questions
const findCustomQAMatch = (label: string, customQA: UserProfile['customQA']): string | null => {
  if (!customQA || customQA.length === 0) return null;
  const cleanLabel = label.toLowerCase().trim();

  // Try to find direct substring matches
  for (const item of customQA) {
    const q = item.question.toLowerCase().trim();
    if (cleanLabel.includes(q) || q.includes(cleanLabel)) {
      return item.answer;
    }
  }
  return null;
};

export const fillFormFields = async (
  detectedFields: DetectedField[],
  profile: UserProfile,
  resume: Resume | null,
  aiMappings: Record<string, string | null> = {}
): Promise<FillResult> => {
  const result: FillResult = {
    filled: [],
    skipped: [],
    warnings: []
  };

  for (const field of detectedFields) {
    const el = field.element;
    const label = field.label || field.name || field.htmlId || 'Unnamed field';
    
    // Determine mapping key: either heuristics key or AI mapping key
    let key = field.predictedKey;
    if (aiMappings[field.id]) {
      key = aiMappings[field.id] as keyof UserProfile;
    }

    // 1. Check Custom Q&A first for custom/unrecognized fields
    const customAnswer = findCustomQAMatch(label, profile.customQA);
    if (customAnswer) {
      if (field.type === 'text' || field.type === 'textarea') {
        setInputValue(el as HTMLInputElement | HTMLTextAreaElement, customAnswer);
        result.filled.push({ label, value: customAnswer, field: 'Custom Q&A' });
        continue;
      } else if (field.type === 'select') {
        const select = el as HTMLSelectElement;
        let matchedVal = '';
        for (let i = 0; i < select.options.length; i++) {
          const opt = select.options[i];
          if (
            opt.value.toLowerCase() === customAnswer.toLowerCase() ||
            opt.text.toLowerCase().includes(customAnswer.toLowerCase())
          ) {
            select.selectedIndex = i;
            matchedVal = opt.value;
            break;
          }
        }
        if (matchedVal) {
          select.dispatchEvent(new Event('change', { bubbles: true }));
          result.filled.push({ label, value: matchedVal, field: 'Custom Q&A (Select)' });
          continue;
        }
      }
    }

    // 2. Handle File Uploads (Resumes)
    if (field.type === 'file') {
      const isResumeField = /resume|cv|curriculum vitae/i.test(label);
      if (isResumeField) {
        if (!resume) {
          result.skipped.push({ label, reason: 'No active resume selected in extension' });
          continue;
        }
        try {
          const mime = resume.fileType || 'application/pdf';
          const blob = base64ToBlob(resume.data, mime);
          const file = new File([blob], resume.fileName || `${resume.name}.pdf`, { type: mime });
          
          const dt = new DataTransfer();
          dt.items.add(file);
          (el as HTMLInputElement).files = dt.files;
          
          el.dispatchEvent(new Event('change', { bubbles: true }));
          result.filled.push({ label, value: resume.fileName, field: 'resume' });
        } catch (err: any) {
          result.warnings.push(`Failed to load file for ${label}: ${err?.message || err}`);
          result.skipped.push({ label, reason: 'Error converting base64 resume content' });
        }
      } else {
        result.skipped.push({ label, reason: 'File input detected but did not match resume upload name patterns' });
      }
      continue;
    }

    // If no profile key mapped, skip
    if (!key) {
      result.skipped.push({ label, reason: 'Field not matched by heuristics or AI mappings' });
      continue;
    }

    const value = profile[key];

    // If profile value is empty, skip
    if ((value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) && key !== 'fullName') {
      result.skipped.push({ label, reason: `Profile value for '${key}' is empty` });
      continue;
    }

    // 3. Text inputs & Textareas
    if (field.type === 'text' || field.type === 'textarea') {
      let textValue = '';
      
      // Handle split name fields (First Name / Last Name)
      if (key === 'fullName') {
        const isFirstName = /first\s*name|given\s*name/i.test(label);
        const isLastName = /last\s*name|family\s*name/i.test(label);
        
        if (profile.fullName) {
          const parts = profile.fullName.trim().split(/\s+/);
          if (isFirstName) {
            textValue = parts[0] || '';
          } else if (isLastName) {
            textValue = parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || '';
          } else {
            textValue = profile.fullName;
          }
        }
      } else if (key === 'skills' && Array.isArray(value)) {
        textValue = value.join(', ');
      } else if (typeof value === 'string') {
        textValue = value;
      }

      if (textValue) {
        setInputValue(el as HTMLInputElement | HTMLTextAreaElement, textValue);
        result.filled.push({ label, value: textValue, field: key });
      } else {
        result.skipped.push({ label, reason: `Value for name/skills is empty or could not be formatted` });
      }
      continue;
    }

    // 4. Select Dropdowns
    if (field.type === 'select') {
      const select = el as HTMLSelectElement;
      let targetVal = String(value).toLowerCase();
      let matchedIndex = -1;

      // Special cases for Yes/No dropdowns (Work Auth & Visa Sponsorship)
      const isYesNoDropdown = /yes|no/i.test(select.innerText);
      if (isYesNoDropdown && (key === 'workAuthorization' || key === 'visaRequirement')) {
        const isYes = targetVal === 'yes';
        for (let i = 0; i < select.options.length; i++) {
          const optText = select.options[i].text.toLowerCase();
          const optVal = select.options[i].value.toLowerCase();
          if (isYes) {
            if (/yes|authorized|eligible|allow/i.test(optText) || /yes|y|1/i.test(optVal)) {
              matchedIndex = i;
              break;
            }
          } else {
            if (/no|require|sponsor/i.test(optText) || /no|n|0/i.test(optVal)) {
              matchedIndex = i;
              break;
            }
          }
        }
      } else {
        // General text selection
        for (let i = 0; i < select.options.length; i++) {
          const optText = select.options[i].text.toLowerCase();
          const optVal = select.options[i].value.toLowerCase();
          if (optVal === targetVal || optText === targetVal || optText.includes(targetVal)) {
            matchedIndex = i;
            break;
          }
        }
      }

      if (matchedIndex !== -1) {
        select.selectedIndex = matchedIndex;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        result.filled.push({ label, value: select.options[matchedIndex].text, field: key });
      } else {
        result.skipped.push({ label, reason: `Could not match profile value '${value}' in select options` });
      }
      continue;
    }

    // 5. Radio buttons (e.g. Yes/No selections)
    if (field.type === 'radio' && field.options) {
      let targetVal = String(value).toLowerCase();
      let matchedOption = null;

      if (key === 'workAuthorization' || key === 'visaRequirement') {
        const isYes = targetVal === 'yes';
        for (const opt of field.options) {
          const optLabel = opt.label.toLowerCase();
          const optVal = opt.value.toLowerCase();
          if (isYes) {
            if (/yes|authorized|eligible|allow/i.test(optLabel) || /yes|y|1/i.test(optVal)) {
              matchedOption = opt;
              break;
            }
          } else {
            if (/no|require|sponsor/i.test(optLabel) || /no|n|0/i.test(optVal)) {
              matchedOption = opt;
              break;
            }
          }
        }
      } else {
        for (const opt of field.options) {
          if (opt.value.toLowerCase() === targetVal || opt.label.toLowerCase() === targetVal) {
            matchedOption = opt;
            break;
          }
        }
      }

      if (matchedOption && matchedOption.element) {
        matchedOption.element.checked = true;
        matchedOption.element.dispatchEvent(new Event('change', { bubbles: true }));
        matchedOption.element.dispatchEvent(new Event('click', { bubbles: true }));
        result.filled.push({ label, value: matchedOption.label, field: key });
      } else {
        result.skipped.push({ label, reason: `Could not match value '${value}' in radio options` });
      }
      continue;
    }

    // 6. Checkboxes (usually Yes/No or Terms)
    if (field.type === 'checkbox') {
      const checkbox = el as HTMLInputElement;
      let targetVal = String(value).toLowerCase();
      const isYes = targetVal === 'yes' || targetVal === 'true';

      // Check the checkbox if it matches profile Yes or work auth
      if (key === 'workAuthorization' && isYes) {
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        result.filled.push({ label, value: 'Checked', field: key });
      } else {
        result.skipped.push({ label, reason: 'Checkbox not ticked since it did not match confirmation conditions' });
      }
      continue;
    }

    // 7. Date Pickers
    if (field.type === 'date') {
      if (typeof value === 'string') {
        (el as HTMLInputElement).value = value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        result.filled.push({ label, value, field: key });
      } else {
        result.skipped.push({ label, reason: 'Invalid date string in profile' });
      }
      continue;
    }
  }

  return result;
};
