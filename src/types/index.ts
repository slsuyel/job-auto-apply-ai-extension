export interface Resume {
  id: string;
  name: string; // e.g. "Software Resume"
  fileName: string;
  fileType: string;
  data: string; // Base64 content of PDF
  uploadedAt: string;
}

export interface Education {
  school: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  description?: string;
}

export interface Experience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description?: string;
  current: boolean;
}

export interface CustomQA {
  id: string;
  question: string;
  answer: string;
}

export interface UserProfile {
  // Personal Info
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  
  // Links
  linkedinUrl: string;
  portfolioUrl: string;
  githubUrl: string;
  
  // Professional
  yearsOfExperience: string;
  skills: string[];
  currentCompany: string;
  currentJobTitle: string;
  salaryExpectation: string;
  noticePeriod: string;
  
  // Lists
  education: Education[];
  experience: Experience[];
  languages: string;
  
  // Legal
  workAuthorization: string; // "Yes", "No"
  visaRequirement: string; // "Yes", "No"
  
  // Custom
  customQA: CustomQA[];
  
  // Selected Resume
  activeResumeId: string | null;
  
  // AI Settings
  aiProvider: 'gemini' | 'openai' | 'custom';
  aiApiKey: string;
  aiModel: string;
  customEndpoint?: string;
}

export interface AppLog {
  id: string;
  timestamp: string;
  type: 'info' | 'warn' | 'error' | 'success';
  message: string;
  details?: any;
}

export interface JobDetails {
  title: string;
  company: string;
  platform: string;
  url: string;
  description?: string;
}
