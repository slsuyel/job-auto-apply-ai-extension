import { UserProfile } from '../types';

export interface DetectedField {
  id: string; // Generated page-unique ID
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  type: 'text' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'file' | 'date';
  label: string;
  placeholder: string;
  name: string;
  htmlId: string;
  required: boolean;
  predictedKey: keyof UserProfile | null;
  options?: Array<{ label: string; value: string; element?: HTMLInputElement }>;
}

export const getLabelText = (el: HTMLElement): string => {
  // 1. Label tag with "for" matching el.id
  if (el.id) {
    const labelEl = document.querySelector(`label[for="${el.id}"]`);
    if (labelEl && labelEl.textContent) {
      return labelEl.textContent.trim();
    }
  }

  // 2. Parent label tag
  let parent = el.parentElement;
  while (parent) {
    if (parent.tagName === 'LABEL') {
      const clone = parent.cloneNode(true) as HTMLElement;
      const inputs = clone.querySelectorAll('input, select, textarea');
      inputs.forEach(i => i.remove());
      return clone.textContent?.trim() || '';
    }
    parent = parent.parentElement;
  }

  // 3. aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) {
    return ariaLabel.trim();
  }

  // 4. aria-labelledby
  const ariaLabelledBy = el.getAttribute('aria-labelledby');
  if (ariaLabelledBy) {
    const labelEl = document.getElementById(ariaLabelledBy);
    if (labelEl && labelEl.textContent) {
      return labelEl.textContent.trim();
    }
  }

  // 5. Placeholder
  const placeholder = el.getAttribute('placeholder');
  if (placeholder) {
    return placeholder.trim();
  }

  // 6. Nearby preceding text sibling
  const prev = el.previousElementSibling;
  if (prev && prev.textContent && prev.textContent.length < 80) {
    return prev.textContent.trim();
  }

  // 7. Check sibling node text before the element
  const parentNode = el.parentNode;
  if (parentNode) {
    const siblings = Array.from(parentNode.childNodes);
    const index = siblings.indexOf(el);
    if (index > 0) {
      const prevNode = siblings[index - 1];
      if (prevNode && prevNode.nodeType === Node.TEXT_NODE && prevNode.textContent && prevNode.textContent.trim().length < 80) {
        return prevNode.textContent.trim();
      }
    }
  }

  // 8. Name attribute
  const name = el.getAttribute('name');
  if (name) {
    return name.trim();
  }

  return '';
};

export const predictFieldKey = (label: string, name: string, placeholder: string): keyof UserProfile | null => {
  const text = `${label} ${name} ${placeholder}`.toLowerCase();
  
  if (/email|e-mail/.test(text)) return 'email';
  if (/linkedin/.test(text)) return 'linkedinUrl';
  if (/github/.test(text)) return 'githubUrl';
  if (/portfolio|website|personal site|homepage/.test(text)) return 'portfolioUrl';
  if (/phone|telephone|mobile|contact number|cell|sms/.test(text)) return 'phone';
  
  if (/full name|fullname|your name/.test(text)) return 'fullName';
  if (/first name|firstname|given name/.test(text)) return 'fullName'; // We can fill First Name or Full Name
  if (/last name|lastname|family name/.test(text)) return 'fullName';
  
  if (/country/.test(text)) return 'country';
  if (/city|town/.test(text)) return 'city';
  if (/address|street/.test(text)) return 'address';
  
  if (/years of experience|experience years|total experience|how many years/.test(text)) return 'yearsOfExperience';
  if (/skills|technologies|tools/.test(text)) return 'skills';
  
  if (/current company|current employer|employer/.test(text)) return 'currentCompany';
  if (/current job|current title|job title|current position/.test(text)) return 'currentJobTitle';
  
  if (/salary|expectation|compensation|expected salary/.test(text)) return 'salaryExpectation';
  if (/notice period|notice|availability/.test(text)) return 'noticePeriod';
  if (/languages|languages spoken/.test(text)) return 'languages';
  
  if (/authorized to work|work authorization|work permit|legally authorized/.test(text)) return 'workAuthorization';
  if (/visa sponsorship|sponsorship|require sponsorship|visa requirement/.test(text)) return 'visaRequirement';
  
  return null;
};

export const detectFields = (root: Document | HTMLElement = document): DetectedField[] => {
  const detected: DetectedField[] = [];
  const inputs = root.querySelectorAll('input, textarea, select');
  
  inputs.forEach((element, idx) => {
    const el = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    
    // Ignore hidden inputs, submit buttons, reset buttons
    const typeAttr = el.getAttribute('type')?.toLowerCase() || '';
    if (
      typeAttr === 'hidden' ||
      typeAttr === 'submit' ||
      typeAttr === 'button' ||
      typeAttr === 'reset' ||
      typeAttr === 'image'
    ) {
      return;
    }

    const label = getLabelText(el);
    const placeholder = el.getAttribute('placeholder') || '';
    const name = el.getAttribute('name') || '';
    const htmlId = el.id || '';
    const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true';
    
    let type: DetectedField['type'] = 'text';
    if (el.tagName === 'TEXTAREA') {
      type = 'textarea';
    } else if (el.tagName === 'SELECT') {
      type = 'select';
    } else if (typeAttr === 'radio') {
      type = 'radio';
    } else if (typeAttr === 'checkbox') {
      type = 'checkbox';
    } else if (typeAttr === 'file') {
      type = 'file';
    } else if (typeAttr === 'date') {
      type = 'date';
    }

    const predictedKey = predictFieldKey(label, name, placeholder);
    
    const fieldId = `field_${idx}_${htmlId || name || Math.random().toString(36).substring(2, 5)}`;
    
    const fieldData: DetectedField = {
      id: fieldId,
      element: el,
      type,
      label,
      placeholder,
      name,
      htmlId,
      required,
      predictedKey
    };

    // If select, load options
    if (type === 'select') {
      const select = el as HTMLSelectElement;
      fieldData.options = Array.from(select.options).map(opt => ({
        label: opt.text.trim(),
        value: opt.value
      }));
    }

    detected.push(fieldData);
  });

  // Group radio buttons by name so they don't appear as separate individual fields,
  // but rather as one field with multiple options
  const finalDetected: DetectedField[] = [];
  const radioGroups: Record<string, DetectedField> = {};

  detected.forEach(field => {
    if (field.type === 'radio' && field.name) {
      if (!radioGroups[field.name]) {
        radioGroups[field.name] = {
          ...field,
          options: []
        };
        finalDetected.push(radioGroups[field.name]);
      }
      radioGroups[field.name].options!.push({
        label: field.label || field.element.value || 'Option',
        value: field.element.value,
        element: field.element as HTMLInputElement
      });
    } else {
      finalDetected.push(field);
    }
  });

  return finalDetected;
};
