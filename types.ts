
export enum ThreatLevel {
  SAFE = 'SAFE',
  SUSPICIOUS = 'SUSPICIOUS',
  CRITICAL = 'CRITICAL'
}

export interface SecurityLayer {
  id: number;
  name: string;
  icon: string;
  status: 'PENDING' | 'SCANNING' | 'COMPLETED' | 'FAILED';
  result?: string;
  threatDetected: boolean;
  scoreContribution: number;
  details?: string;
}

export interface LayerAnalysis {
  layerId: number;
  threatDetected: boolean;
  details: string;
}

export interface ScanResult {
  overallScore: number;
  confidenceScore: number;
  threatLevel: string; 
  summary: string;
  summaryHindi: string;
  recommendation: string;
  recommendationHindi: string;
  detectedThreats: string[];
  impactSimulator: string[];
  nextActions: string[];
  layerResults: LayerAnalysis[];
  comparison?: {
    current: string;
    official: string;
    label: string;
    isSafe: boolean;
  }[];
}

export interface AnalysisPayload {
  url: string;
  textContent: string;
  emailContent: string;
  imageAltText: string;
  base64Image?: string;
}
