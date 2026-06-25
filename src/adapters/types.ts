import { JobDetails } from '../types';

export interface JobSiteAdapter {
  name: string;
  canHandle(url: string): boolean;
  extractJobDetails(doc: Document, url: string): JobDetails;
}
