export type FileType = 'image' | 'pdf' | 'docx' | 'excel' | 'other';

export interface DomainCounts {
  total: number;
  image: number;
  pdf: number;
  docx: number;
  excel: number;
  other: number;
}

export interface DomainInfo {
  id: string;
  folder: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  counts: DomainCounts;
}

export interface EvidenceItem {
  id: string;
  domainId: string;
  domainTitle: string;
  fileName: string;
  title: string;
  extension: string;
  sizeBytes: number;
  modifiedDate: string;
  source: 'local' | 'cloud';
  fileType: FileType;
  assetUrl: string;
  thumbUrl?: string;
  dimensions?: string;
  optimizedBytes?: number;
  pageCount?: number;
  extractedText?: string;
  extractedTables?: string[][][];
  description?: string;
  participant?: string;
  driveUrl?: string;
  driveFileId?: string;
}

export interface BebrasStudent {
  index: string;
  name: string;
  grade: string;
  track: string;
}

export interface MawhibaStudent {
  index: string;
  name: string;
  classification: string;
  otherScale: string;
}

export interface PortfolioMetadata {
  schoolName: string;
  directorate: string;
  principal: string;
  coordinator: string;
  academicYear: string;
  driveFolderUrl: string;
  sheetsUrl: string;
}

export interface PortfolioSummary {
  totalDomains: number;
  totalSourceFiles: number;
  totalIndexedItems: number;
  totalBytes: number;
  imageCount: number;
  pdfCount: number;
  docxCount: number;
  bebrasStudentsCount: number;
  mawhibaStudentsCount: number;
  totalGiftedStudents: number;
}

export interface PortfolioManifest {
  generatedAt: string;
  metadata: PortfolioMetadata;
  summary: PortfolioSummary;
  domains: DomainInfo[];
  rosters: {
    bebras: BebrasStudent[];
    mawhiba: MawhibaStudent[];
  };
  items: EvidenceItem[];
}
