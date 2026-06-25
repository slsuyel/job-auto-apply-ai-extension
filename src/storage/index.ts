import { UserProfile, Resume, AppLog } from '../types';

const isExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.storage;

export const defaultProfile: UserProfile = {
  fullName: '',
  email: '',
  phone: '',
  country: '',
  city: '',
  address: '',
  linkedinUrl: '',
  portfolioUrl: '',
  githubUrl: '',
  yearsOfExperience: '',
  skills: [],
  currentCompany: '',
  currentJobTitle: '',
  salaryExpectation: '',
  noticePeriod: '',
  education: [],
  experience: [],
  languages: '',
  workAuthorization: 'Yes',
  visaRequirement: 'No',
  customQA: [],
  activeResumeId: null,
  aiProvider: 'gemini',
  aiApiKey: '',
  aiModel: 'gemini-1.5-flash',
  customEndpoint: ''
};

export const getProfile = async (): Promise<UserProfile> => {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['profile'], (result) => {
        resolve({ ...defaultProfile, ...(result.profile || {}) });
      });
    });
  } else {
    const val = localStorage.getItem('profile');
    return val ? { ...defaultProfile, ...JSON.parse(val) } : defaultProfile;
  }
};

export const saveProfile = async (profile: UserProfile): Promise<void> => {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.sync.set({ profile }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('profile', JSON.stringify(profile));
  }
};

export const getResumes = async (): Promise<Resume[]> => {
  if (isExtension) {
    return new Promise((resolve) => {
      // Use local storage for larger file data
      chrome.storage.local.get(['resumes'], (result) => {
        resolve(result.resumes || []);
      });
    });
  } else {
    const val = localStorage.getItem('resumes');
    return val ? JSON.parse(val) : [];
  }
};

export const saveResumes = async (resumes: Resume[]): Promise<void> => {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ resumes }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('resumes', JSON.stringify(resumes));
  }
};

export const getLogs = async (): Promise<AppLog[]> => {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['logs'], (result) => {
        resolve(result.logs || []);
      });
    });
  } else {
    const val = localStorage.getItem('logs');
    return val ? JSON.parse(val) : [];
  }
};

export const addLog = async (
  type: AppLog['type'],
  message: string,
  details?: any
): Promise<void> => {
  const newLog: AppLog = {
    id: Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toISOString(),
    type,
    message,
    details
  };

  const currentLogs = await getLogs();
  // Keep last 200 logs
  const updatedLogs = [newLog, ...currentLogs].slice(0, 200);

  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ logs: updatedLogs }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('logs', JSON.stringify(updatedLogs));
  }
};

export const clearLogs = async (): Promise<void> => {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ logs: [] }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('logs', '[]');
  }
};
