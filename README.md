# Job Auto Apply AI (Chrome Extension Manifest V3)

A production-ready Chrome Extension designed to automatically fill job application forms using saved profiles and intelligent AI mapping.

## Overview
**Job Auto Apply AI** simplifies the job application process by scanning application forms on supported platforms, identifying inputs using regular expression heuristics and a batch AI prediction engine, and autofilling them with a single click.

It is designed with a **privacy-first** approach: all user data, resumes, custom questions, and execution logs remain locally on the user's browser, utilizing `chrome.storage.local` and `chrome.storage.sync`. AI requests are executed securely via the background service worker to bypass page Content Security Policies (CSPs).

---

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Chrome Extension Environment
        Popup[React Popup UI] <-->|chrome.runtime| Background[Background Service Worker]
        Options[React Options Dashboard] <-->|chrome.runtime| Background
        
        Background <-->|chrome.storage| LocalStorage[(chrome.storage.local / sync)]
        Background -->|fetch / CORS bypass| AI[Gemini / OpenAI API]
    end

    subgraph Web Page Environment
        ContentScript[Content Script] <-->|chrome.runtime| Background
        ContentScript <-->|Read / Write DOM| JobForm[Job Application Form]
        JobForm -->|React / Vue / Angular| DOMEvents[Framework Dispatch Events]
    end

    Popup -->|Trigger FILL_FORM| ContentScript
    ContentScript -->|1. Detect Fields| JobForm
    ContentScript -->|2. Request AI Mapping| Background
    Background -->|3. Infer Mappings| AI
    ContentScript -->|4. Dispatch Values| DOMEvents
```

---

## Folder Structure
```text
src/
 ├── adapters/         # Platform-specific parsers (LinkedIn, Indeed, Lever, etc.)
 │    ├── index.ts     # Adapter router and Generic fallback implementation
 │    └── types.ts     # Adapter type definitions
 ├── ai/               # AI mapping and cover letter prompts & APIs
 │    └── index.ts     # Gemini/OpenAI interface
 ├── background/       # Background service worker (CORS bypass and lifecycles)
 │    └── index.ts     
 ├── content/          # Content script interacting with active tab DOM
 │    └── index.ts     
 ├── components/       # Shared UI components
 ├── hooks/            # Reusable React hooks
 ├── storage/          # Storage wrappers for chrome.storage / localStorage fallback
 │    └── index.ts     
 ├── types/            # Global TypeScript definitions
 │    └── index.ts     
 ├── utils/            # Core processing utilities
 │    ├── formDetector.ts  # DOM input scanners and label matchers
 │    └── formFiller.ts    # Event triggers, split name mapping, file uploaders
 └── index.css         # Styling system (Tailwind directives & Outfit typography)
```

---

## Installation Guide
To load and run this extension in Google Chrome locally:

1. **Clone or Download the Project**: Place the code files in a folder on your system.
2. **Build the Production Bundle**:
   - Ensure you have [Node.js](https://nodejs.org/) installed.
   - Install dependencies:
     ```bash
     npm install
     ```
   - Build the extension:
     ```bash
     npm run build
     ```
   - This creates a `dist/` directory containing the bundled, production-ready assets, background script, content script, icons, and `manifest.json`.
3. **Load in Chrome**:
   - Open Google Chrome and navigate to `chrome://extensions/`.
   - Enable **Developer mode** (toggle in the top-right corner).
   - Click the **Load unpacked** button in the top-left.
   - Select the **`dist/`** folder created by the build command.
   - The extension "Job Auto Apply AI" is now active in your extension bar!

---

## Development Guide

### Adding a New Job Site Adapter
New adapters are highly modular. To add support for a new site (e.g., `CustomJobBoard`):
1. Open [src/adapters/index.ts](file:///c:/Users/pb/Desktop/extension/src/adapters/index.ts).
2. Create and export a new adapter implementing `JobSiteAdapter`:
   ```typescript
   export const CustomJobBoardAdapter: JobSiteAdapter = {
     name: 'CustomBoard',
     canHandle: (url) => url.includes('customboard.com'),
     extractJobDetails: (doc, url) => {
       const title = doc.querySelector('.custom-job-title')?.textContent || 'Job Title';
       const company = doc.querySelector('.custom-company')?.textContent || 'Company';
       const description = doc.querySelector('.custom-body')?.textContent || '';
       return { title, company, platform: 'CustomBoard', url, description };
     }
   };
   ```
3. Add the adapter to the `ALL_ADAPTERS` list:
   ```diff
   const ALL_ADAPTERS: JobSiteAdapter[] = [
     LinkedInAdapter,
     IndeedAdapter,
     ...
  +  CustomJobBoardAdapter
   ];
   ```

### Form Value Setter Trick (React/Vue/Angular State Binding)
Modern frameworks track changes through virtual DOM models. Setting `input.value = "val"` directly will bypass their internal bindings, resulting in blank submissions. 
To resolve this, the extension uses native descriptor overrides:
```typescript
const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
descriptor.set.call(element, value);
element.dispatchEvent(new Event('input', { bubbles: true }));
```

---

## Security & Privacy Constraints
- **Self-Authentication**: The extension **never** stores credentials for job portals and **never** bypasses login or login walls. Users must log in manually.
- **Security Protections**: The extension does **not** bypass or solve CAPTCHAs or evade Cloudflare/anti-bot systems.
- **User-Initiated Action**: Autofilling only happens when the user clicks the "Autofill" button.
- **ToS Compliance**: The extension fills inputs matching user settings page-by-page. It does not perform crawling, background submissions, or script-run spam.

---
## Future Improvements
1. **Resume AI Matcher**: Auto-select the best fitting resume from the database by prompting Gemini with the scraped job description and matching skills.
2. **Field Verification Highlights**: Color-code filled fields in green, and required/unfilled fields in yellow to guide user manual reviews before clicking submit.
3. **Custom Q&A Learning**: Automatically remember answers filled by the user for novel questions, saving them directly to the Custom QA list.

---

## Developer Info
**Suyel Haque**  
*Frontend Developer*  
- **Email**: slsuyel@gmail.com  
- **Phone**: +8801722597565  
- **Portfolio**: [suyel.vercel.app](https://suyel.vercel.app)  
- **LinkedIn**: [linkedin.com/in/slsuyel](https://linkedin.com/in/slsuyel)  
- **GitHub**: [github.com/slsuyel](https://github.com/slsuyel)  
- **Location**: Dhaka, Bangladesh  
