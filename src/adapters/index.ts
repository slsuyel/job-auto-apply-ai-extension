import { JobSiteAdapter } from './types';
import { JobDetails } from '../types';

// Helper to clean up strings
const cleanText = (text?: string | null): string => {
  if (!text) return '';
  return text.replace(/\s+/g, ' ').trim();
};

export const LinkedInAdapter: JobSiteAdapter = {
  name: 'LinkedIn',
  canHandle: (url) => url.includes('linkedin.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('.job-details-jobs-unified-top-card__job-title')?.textContent ||
      doc.querySelector('.jobs-unified-top-card__job-title')?.textContent ||
      doc.querySelector('h1')?.textContent
    );
    
    const company = cleanText(
      doc.querySelector('.job-details-jobs-unified-top-card__company-name')?.textContent ||
      doc.querySelector('.jobs-unified-top-card__company-name')?.textContent ||
      doc.querySelector('.jobs-description__header-company-name')?.textContent
    );

    const description = cleanText(
      doc.querySelector('#job-details')?.textContent ||
      doc.querySelector('.jobs-description__content')?.textContent ||
      doc.querySelector('.jobs-box__html-content')?.textContent
    );

    return { title, company, platform: 'LinkedIn', url, description };
  }
};

export const IndeedAdapter: JobSiteAdapter = {
  name: 'Indeed',
  canHandle: (url) => url.includes('indeed.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('.jobsearch-JobInfoHeader-title')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const company = cleanText(
      doc.querySelector('[data-company-name="true"]')?.textContent ||
      doc.querySelector('.jobsearch-JobInfoHeader-companyNameLink')?.textContent ||
      doc.querySelector('.jobsearch-CompanyReview--heading')?.textContent
    );

    const description = cleanText(
      doc.querySelector('#jobDescriptionText')?.textContent ||
      doc.querySelector('.jobsearch-JobComponent-description')?.textContent
    );

    return { title, company, platform: 'Indeed', url, description };
  }
};

export const GreenhouseAdapter: JobSiteAdapter = {
  name: 'Greenhouse',
  canHandle: (url) => url.includes('boards.greenhouse.io'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('.app-title')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const companyElement = doc.querySelector('.company-name') || doc.querySelector('#header h1');
    let company = '';
    if (companyElement) {
      company = cleanText(companyElement.textContent);
      // Greenhouse company titles often say "at CompanyName" or "CompanyName Jobs"
      if (company.toLowerCase().startsWith('at ')) {
        company = company.substring(3).trim();
      }
    }

    const description = cleanText(
      doc.querySelector('#content')?.textContent ||
      doc.querySelector('#main')?.textContent
    );

    return { title, company, platform: 'Greenhouse', url, description };
  }
};

export const LeverAdapter: JobSiteAdapter = {
  name: 'Lever',
  canHandle: (url) => url.includes('jobs.lever.co'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('.posting-header h2')?.textContent ||
      doc.querySelector('h2')?.textContent
    );

    // Lever usually has company name in the logo alt attribute or header links
    const companyLogo = doc.querySelector('.main-header-logo img') as HTMLImageElement;
    let company = companyLogo ? companyLogo.alt : '';
    if (!company) {
      const headerLogoLink = doc.querySelector('.main-header-logo a');
      company = cleanText(headerLogoLink?.textContent || '');
    }
    if (!company) {
      // Parse from title "Lever - Job Title"
      const docTitle = doc.title;
      if (docTitle.includes('-')) {
        company = docTitle.split('-')[0].trim();
      }
    }

    const description = cleanText(
      doc.querySelector('.section-wrapper .section:nth-child(2)')?.textContent ||
      doc.querySelector('.content')?.textContent ||
      doc.body.textContent
    );

    return { title, company, platform: 'Lever', url, description };
  }
};

export const AshbyAdapter: JobSiteAdapter = {
  name: 'Ashby',
  canHandle: (url) => url.includes('ashbyhq.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('h1')?.textContent ||
      doc.querySelector('[class*="jobTitle"]')?.textContent
    );

    let company = '';
    const logoImg = doc.querySelector('img[class*="companyLogo"]') as HTMLImageElement;
    if (logoImg && logoImg.alt) {
      company = logoImg.alt;
    }
    if (!company) {
      // Check window/document title
      const docTitle = doc.title;
      if (docTitle.includes('-')) {
        company = docTitle.split('-')[0].trim();
      }
    }

    const description = cleanText(
      doc.querySelector('[class*="jobDescription"]')?.textContent ||
      doc.body.textContent
    );

    return { title, company, platform: 'Ashby', url, description };
  }
};

export const WorkableAdapter: JobSiteAdapter = {
  name: 'Workable',
  canHandle: (url) => url.includes('workable.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('[data-testid="job-title"]')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const company = cleanText(
      doc.querySelector('[data-testid="company-name"]')?.textContent ||
      doc.querySelector('[class*="companyName"]')?.textContent
    );

    const description = cleanText(
      doc.querySelector('[data-testid="job-description"]')?.textContent ||
      doc.querySelector('[data-id="job-description"]')?.textContent
    );

    return { title, company, platform: 'Workable', url, description };
  }
};

export const SmartRecruitersAdapter: JobSiteAdapter = {
  name: 'SmartRecruiters',
  canHandle: (url) => url.includes('smartrecruiters.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('#job-title')?.textContent ||
      doc.querySelector('.job-title')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const company = cleanText(
      doc.querySelector('#company-name')?.textContent ||
      doc.querySelector('.company-name')?.textContent
    );

    const description = cleanText(
      doc.querySelector('.job-sections')?.textContent ||
      doc.querySelector('.job-details')?.textContent
    );

    return { title, company, platform: 'SmartRecruiters', url, description };
  }
};

export const BambooHRAdapter: JobSiteAdapter = {
  name: 'BambooHR',
  canHandle: (url) => url.includes('bamboohr.com'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('.BambooHR-Layout-Title')?.textContent ||
      doc.querySelector('h2')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const company = cleanText(
      doc.querySelector('.BambooHR-Layout-Company')?.textContent ||
      doc.title.split('-')[0]
    );

    const description = cleanText(
      doc.querySelector('.jobs-description')?.textContent ||
      doc.body.textContent
    );

    return { title, company, platform: 'BambooHR', url, description };
  }
};

export const WellfoundAdapter: JobSiteAdapter = {
  name: 'Wellfound',
  canHandle: (url) => url.includes('wellfound.com') || url.includes('angel.co'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('h1[class*="jobTitle"]')?.textContent ||
      doc.querySelector('h1')?.textContent
    );

    const company = cleanText(
      doc.querySelector('h2[class*="companyName"]')?.textContent ||
      doc.querySelector('[class*="companyHeader"] h1')?.textContent
    );

    const description = cleanText(
      doc.querySelector('[class*="jobDescription"]')?.textContent ||
      doc.querySelector('.job-description')?.textContent
    );

    return { title, company, platform: 'Wellfound', url, description };
  }
};

export const YCombinatorAdapter: JobSiteAdapter = {
  name: 'Y Combinator',
  canHandle: (url) => url.includes('workatastartup.com') || url.includes('ycombinator.com/jobs'),
  extractJobDetails: (doc, url) => {
    const title = cleanText(
      doc.querySelector('h1')?.textContent ||
      doc.querySelector('.job-title')?.textContent
    );

    const company = cleanText(
      doc.querySelector('.company-name')?.textContent ||
      doc.querySelector('h1')?.parentElement?.querySelector('div')?.textContent ||
      doc.title.split('-')[0]
    );

    const description = cleanText(
      doc.querySelector('.job-description')?.textContent ||
      doc.querySelector('.description')?.textContent
    );

    return { title, company, platform: 'Y Combinator', url, description };
  }
};

export const GenericAdapter: JobSiteAdapter = {
  name: 'Generic Site',
  canHandle: () => true, // Match anything as a fallback
  extractJobDetails: (doc, url) => {
    // Attempt general title scraping
    const titleVal = doc.querySelector('h1')?.textContent || doc.title;
    
    // Heuristic: Check if page title contains "at" or "-" to extract company and title
    let title = cleanText(titleVal);
    let company = '';

    const pageTitle = doc.title;
    if (pageTitle.includes(' at ')) {
      const parts = pageTitle.split(' at ');
      title = cleanText(parts[0]);
      company = cleanText(parts[1]?.split('|')[0]?.split('-')[0]);
    } else if (pageTitle.includes(' - ')) {
      const parts = pageTitle.split(' - ');
      // Usually "Company - Job Title" or "Job Title - Company"
      // Check if first part contains job indicator words
      const jobWords = ['developer', 'engineer', 'manager', 'designer', 'analyst', 'specialist', 'frontend', 'backend', 'fullstack', 'lead', 'senior'];
      const firstPartIsJob = jobWords.some(w => parts[0].toLowerCase().includes(w));
      if (firstPartIsJob) {
        title = cleanText(parts[0]);
        company = cleanText(parts[1]);
      } else {
        company = cleanText(parts[0]);
        title = cleanText(parts[1]);
      }
    } else {
      // Just check common company selectors
      const companyMeta = doc.querySelector('meta[property="og:site_name"]') || doc.querySelector('meta[name="author"]');
      if (companyMeta) {
        company = cleanText((companyMeta as HTMLMetaElement).content);
      }
    }

    // Try to scrape main text/article for description
    const description = cleanText(
      doc.querySelector('[id*="description"]')?.textContent ||
      doc.querySelector('[class*="description"]')?.textContent ||
      doc.querySelector('article')?.textContent ||
      doc.querySelector('main')?.textContent ||
      doc.body.textContent
    );

    return {
      title: title || 'Job Title',
      company: company || 'Company',
      platform: 'Web Form',
      url,
      description
    };
  }
};

const ALL_ADAPTERS: JobSiteAdapter[] = [
  LinkedInAdapter,
  IndeedAdapter,
  GreenhouseAdapter,
  LeverAdapter,
  AshbyAdapter,
  WorkableAdapter,
  SmartRecruitersAdapter,
  BambooHRAdapter,
  WellfoundAdapter,
  YCombinatorAdapter
];

export const getAdapterForUrl = (url: string): JobSiteAdapter => {
  const adapter = ALL_ADAPTERS.find(a => a.canHandle(url));
  return adapter || GenericAdapter;
};

export const extractJobDetails = (doc: Document, url: string): JobDetails => {
  const adapter = getAdapterForUrl(url);
  return adapter.extractJobDetails(doc, url);
};
