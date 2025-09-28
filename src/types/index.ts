// Core PDF Extraction Types
export interface PDFExtractionResult {
  rawText: string;
  processedText: string;
  metadata: PDFMetadata;
  qualityMetrics: QualityMetrics;
  pageTexts?: Array<{ page: number; text: string; wordCount: number }>;
}

export interface PDFMetadata {
  fileName: string;
  fileSize: number;
  pageCount: number;
  extractionMethod: 'text' | 'ocr' | 'hybrid' | 'pdfjs-enhanced';
  processingTime: number;
  createdAt: Date;
  pagesProcessed?: number[];
}

export interface QualityMetrics {
  textQuality: number; // 0-1 score
  structureQuality: number; // 0-1 score
  confidence: number; // Overall confidence 0-1
  issuesDetected: string[];
  wordCount: number;
  readabilityScore: number;
  pagesProcessed?: number;
  avgWordsPerPage?: number;
}

// Agricultural Data Types
export interface WatershedGoal {
  id: string;
  text: string;
  category: 'water_quality' | 'habitat' | 'recreation' | 'flood_control' | 'nutrient_management' | 'erosion' | 'other';
  confidence: number;
  sourceLocation: string; // Page/section reference
  priority?: string | null; // Only if explicitly stated in document
  completionStatus?: string | null; // Only if explicitly stated in document
  targetDate?: string | null; // Extracted target completion date
  quantitativeData?: QuantitativeData;
}

export interface BestManagementPractice {
  id: string;
  name: string;
  description: string;
  category: BMPCategory;
  type?: 'structural' | 'management' | 'vegetative' | 'other'; // Enhanced BMP classification
  implementation: {
    cost?: number;
    timeline?: string;
    location?: string;
    responsible_party?: string;
    acres?: number;
    units?: string; // linear feet, acres, etc.
  };
  effectiveness?: {
    pollutant_reduction?: number;
    area_treated?: number;
    units?: string;
    target_pollutant?: string; // nitrogen, phosphorus, sediment, etc.
  };
  confidence: number;
  sourceLocation: string;
}

export type BMPCategory =
  | 'agricultural'
  | 'urban_stormwater'
  | 'forestry'
  | 'stream_restoration'
  | 'wetland_restoration'
  | 'education_outreach'
  | 'policy_regulatory'
  | 'structural'
  | 'management'
  | 'vegetative'
  | 'other';

// New Category Interfaces
export interface Goal {
  id: string;
  text: string;
  category: string;
  priority?: string;
  completionStatus?: string;
  targetDate?: string;
  confidence: number;
  sourceLocation: string;
  quantitativeData?: QuantitativeData;
}

export interface BMP {
  id: string;
  name: string;
  description: string;
  category: BMPCategory;
  type?: 'structural' | 'management' | 'vegetative' | 'other';
  implementation: {
    cost?: number;
    timeline?: string;
    location?: string;
    responsible_party?: string;
    acres?: number;
    units?: string;
  };
  effectiveness?: {
    pollutant_reduction?: number;
    area_treated?: number;
    units?: string;
    target_pollutant?: string;
  };
  confidence: number;
  sourceLocation: string;
}

export interface ImplementationActivity {
  id: string;
  activity: string;
  description: string;
  timeline: string;
  responsibleParty: string;
  cost?: number;
  priority?: 'high' | 'medium' | 'low';
  status?: 'planned' | 'in_progress' | 'completed' | 'delayed';
  associatedBMPs?: string[]; // References to BMP IDs
  confidence: number;
  sourceLocation: string;
}

export interface MonitoringMetric {
  id: string;
  parameter: string;
  description: string;
  frequency: string;
  method: string;
  location: string;
  targetValue?: number;
  unit?: string;
  baseline?: number;
  responsibleParty?: string;
  cost?: number;
  confidence: number;
  sourceLocation: string;
}

export interface OutreachActivity {
  id: string;
  activity: string;
  description: string;
  targetAudience: string;
  timeline: string;
  responsibleParty: string;
  cost?: number;
  expectedOutcome?: string;
  deliverables?: string[];
  confidence: number;
  sourceLocation: string;
}

export interface GeographicArea {
  id: string;
  name: string;
  description: string;
  areaSize?: number;
  areaUnit?: string;
  coordinates?: {
    latitude?: number;
    longitude?: number;
  };
  watershedSubunit?: string;
  priorityLevel?: 'high' | 'medium' | 'low';
  landUse?: string[];
  associatedBMPs?: string[]; // References to BMP IDs
  confidence: number;
  sourceLocation: string;
}

export interface QuantitativeData {
  value: number;
  unit: string;
  context: string;
  type: 'reduction_target' | 'cost' | 'area' | 'timeline' | 'water_quality' | 'effectiveness' | 'monitoring' | 'other';
  confidence?: number; // Confidence in the measurement
  parameter?: string; // For water quality: nitrogen, phosphorus, etc.
  location?: string; // Where the measurement was taken
  measurement_type?: 'baseline' | 'target' | 'actual' | 'other'; // Type of measurement
  bmp_type?: string; // Associated BMP type for cost data
}

// Complete Extracted Report Interface
export interface ExtractedReport {
  summary: {
    totalGoals: number;
    totalBMPs: number;
    completionRate: number;
  };
  goals: Goal[];
  bmps: BMP[];
  implementation: ImplementationActivity[];
  monitoring: MonitoringMetric[];
  outreach: OutreachActivity[];
  geographicAreas: GeographicArea[];
}

// AI Processing Types
export interface AIExtractionResult {
  goals: WatershedGoal[];
  bmps: BestManagementPractice[];
  quantitativeData: QuantitativeData[];
  implementation: ImplementationActivity[];
  monitoring: MonitoringMetric[];
  outreach: OutreachActivity[];
  geographicAreas: GeographicArea[];
  documentSummary: string;
  extractionMetadata: ExtractionMetadata;
}

export interface ExtractionMetadata {
  modelUsed: string;
  processingTime: number;
  tokenUsage: {
    prompt: number;
    completion: number;
    total: number;
  };
  confidence: number;
  qualityFlags: QualityFlag[];
}

export interface QualityFlag {
  type: 'low_confidence' | 'missing_data' | 'unclear_text' | 'potential_error';
  message: string;
  severity: 'low' | 'medium' | 'high';
  affectedItems?: string[]; // IDs of affected goals/BMPs
}

// API Response Types
export interface ExtractionAPIResponse {
  success: boolean;
  data?: {
    pdfExtraction: PDFExtractionResult;
    aiExtraction: AIExtractionResult;
    overallQuality: OverallQuality;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface OverallQuality {
  score: number; // 0-1 overall quality score
  breakdown: {
    textExtraction: number;
    dataStructuring: number;
    completeness: number;
    accuracy: number;
  };
  recommendations: string[];
  readyForProduction: boolean;
}

// UI State Types
export interface UploadState {
  isUploading: boolean;
  isProcessing: boolean;
  progress: number;
  currentStep: ProcessingStep;
  error?: string;
}

export type ProcessingStep =
  | 'idle'
  | 'uploading'
  | 'extracting_text'
  | 'processing_ai'
  | 'generating_results'
  | 'complete'
  | 'error';

// Test Configuration Types
export interface TestConfig {
  accuracyThresholds: {
    goals: number; // Minimum accuracy for goals extraction
    bmps: number; // Minimum accuracy for BMPs extraction
    overall: number; // Overall quality threshold
  };
  processingLimits: {
    maxFileSize: number; // In bytes
    maxProcessingTime: number; // In milliseconds
    maxPages: number;
  };
  aiSettings: {
    model: string;
    temperature: number;
    maxTokens: number;
  };
}

// Export format types for future use
export interface ExportData {
  watershed: {
    name?: string;
    location?: string;
    planDate?: Date;
  };
  goals: WatershedGoal[];
  bmps: BestManagementPractice[];
  metadata: {
    extractedAt: Date;
    sourceFile: string;
    qualityScore: number;
    version: string;
  };
}

export type ExportFormat = 'json' | 'csv' | 'excel' | 'pdf_report';