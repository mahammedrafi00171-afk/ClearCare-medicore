export type UrgencyLevel = 'routine' | 'priority' | 'urgent';

export type IntakeStepKey =
  | 'identity'
  | 'contact'
  | 'visit'
  | 'medical'
  | 'insurance'
  | 'review';

export type WorkspaceMode = 'agent' | 'form' | 'scan';

export type ActivePage = 'register' | 'pass' | 'records' | 'help';

export type TextSizeOption = 'standard' | 'large' | 'xlarge';

export interface PatientDraft {
  fullName: string;
  preferredName: string;
  dateOfBirth: string;
  sexAssigned: string;
  preferredLanguage: string;
  phone: string;
  email: string;
  address: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  reasonForVisit: string;
  symptoms: string;
  symptomDuration: string;
  painLevel: number;
  visitPreference: string;
  allergies: string;
  currentMedications: string;
  medicalConditions: string;
  accessibilityNeeds: string;
  insuranceType: 'insured' | 'self-pay' | '';
  insuranceProvider: string;
  policyNumber: string;
  groupNumber: string;
  subscriberName: string;
  consentToTreat: boolean;
  consentToPrivacy: boolean;
}

export interface TriageAssessment {
  urgency: UrgencyLevel;
  recommendedDepartment: string;
  reasoning: string;
  redFlagNotice: string | null;
}

export interface IntakeSummary {
  patientChecklist: string[];
  clinicianBrief: string;
  estimatedCheckInMinutes: number;
  arrivalInstructions: string;
}

export interface PatientRecord extends PatientDraft {
  id: string;
  confirmationCode: string;
  submittedAt: string;
  triage: TriageAssessment;
  summary: IntakeSummary | null;
  status: 'Confirmed' | 'Checked In' | 'Awaiting Review';
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
  extractedKeys?: string[];
  error?: boolean;
}

export interface AgentChatResponse {
  reply: string;
  extractedFields: Partial<PatientDraft>;
  triageAssessment: TriageAssessment | null;
  suggestedQuickReplies: string[];
  nextStep: IntakeStepKey;
}

export interface DocumentScanResult {
  documentType: 'insurance_card' | 'photo_id' | 'unknown';
  confidenceNote: string;
  extractedFields: Partial<PatientDraft>;
}

export const EMPTY_DRAFT: PatientDraft = {
  fullName: '',
  preferredName: '',
  dateOfBirth: '',
  sexAssigned: '',
  preferredLanguage: 'English',
  phone: '',
  email: '',
  address: '',
  emergencyContactName: '',
  emergencyContactRelation: '',
  emergencyContactPhone: '',
  reasonForVisit: '',
  symptoms: '',
  symptomDuration: '',
  painLevel: 0,
  visitPreference: 'First available',
  allergies: '',
  currentMedications: '',
  medicalConditions: '',
  accessibilityNeeds: '',
  insuranceType: '',
  insuranceProvider: '',
  policyNumber: '',
  groupNumber: '',
  subscriberName: '',
  consentToTreat: false,
  consentToPrivacy: false,
};

export const FIELD_LABELS: Partial<Record<keyof PatientDraft, string>> = {
  fullName: 'Full legal name',
  preferredName: 'Preferred name',
  dateOfBirth: 'Date of birth',
  sexAssigned: 'Sex assigned at birth',
  preferredLanguage: 'Preferred language',
  phone: 'Mobile phone',
  email: 'Email address',
  address: 'Home address',
  emergencyContactName: 'Emergency contact',
  emergencyContactRelation: 'Contact relationship',
  emergencyContactPhone: 'Emergency phone',
  reasonForVisit: 'Reason for visit',
  symptoms: 'Current symptoms',
  symptomDuration: 'Duration',
  painLevel: 'Pain level (0–10)',
  visitPreference: 'Appointment preference',
  allergies: 'Allergies',
  currentMedications: 'Current medications',
  medicalConditions: 'Existing conditions',
  accessibilityNeeds: 'Accessibility needs',
  insuranceType: 'Coverage type',
  insuranceProvider: 'Insurance provider',
  policyNumber: 'Member / Policy ID',
  groupNumber: 'Group number',
  subscriberName: 'Primary subscriber',
};
