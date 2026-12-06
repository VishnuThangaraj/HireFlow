export interface LinkedApplicationSummary {
  id: string;
  company: string;
  jobTitle: string;
}

export interface ResumeItem {
  id: string;
  userId: string;
  name: string;
  originalFilename: string;
  mimeType: string;
  format: string;
  bytes: number;
  fileUrl: string;
  usageCount: number;
  linkedApplications: LinkedApplicationSummary[];
  createdAt: string;
  updatedAt: string;
}
