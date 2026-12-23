import type { IntakeStepKey, PatientDraft, PatientRecord, TriageAssessment, UrgencyLevel } from '../types/patient';

export const HERO_IMAGE_URL = '/src/assets/images/clinic_welcome_hero_1798017130398.jpg';
export const DESK_IMAGE_URL = '/src/assets/images/intake_desk_ambient_1798017129892.jpg';

export const STORAGE_KEYS = {
  theme: 'clearcare_theme',
  textSize: 'clearcare_text_size',
  draft: 'clearcare_draft_v1',
  records: 'clearcare_records_v1',
  triage: 'clearcare_triage_v1',
} as const;

export const STEP_ORDER: IntakeStepKey[] = [
  'identity',
  'contact',
  'visit',
  'medical',
  'insurance',
];

export const STEP_META: Record<Exclude<IntakeStepKey, 'review'>, { label: string; shortLabel: string; description: string }> = {
  identity: {
    label: 'Personal details',
    shortLabel: 'Personal',
    description: 'Your legal name, preferred name, date of birth, and language.',
  },
  contact: {
    label: 'Contact & emergency',
    shortLabel: 'Contact',
    description: 'How our care team can reach you and someone we can notify if needed.',
  },
  visit: {
    label: 'Reason for visit',
    shortLabel: 'Visit',
    description: 'Tell us what brings you in today, any symptoms, and how long they have lasted.',
  },
  medical: {
    label: 'Medical background',
    shortLabel: 'Medical',
    description: 'Allergies, current medications, existing conditions, and accessibility needs.',
  },
  insurance: {
    label: 'Coverage & consent',
    shortLabel: 'Coverage',
    description: 'Your insurance details or self-pay preference, followed by consent.',
  },
};

export function calculateCompletion(draft: PatientDraft): {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingEssential: string[];
} {
  const checks: Array<{ ok: boolean; label: string; essential?: boolean }> = [
    { ok: draft.fullName.trim().length >= 2, label: 'Full legal name', essential: true },
    { ok: Boolean(draft.dateOfBirth), label: 'Date of birth', essential: true },
    { ok: draft.phone.trim().length >= 7, label: 'Mobile phone', essential: true },
    { ok: draft.email.trim().includes('@'), label: 'Email address' },
    { ok: draft.emergencyContactName.trim().length >= 2, label: 'Emergency contact' },
    { ok: draft.reasonForVisit.trim().length >= 3, label: 'Reason for visit', essential: true },
    { ok: draft.symptomDuration.trim().length >= 2, label: 'Duration / timing' },
    { ok: draft.allergies.trim().length >= 2, label: 'Allergies (or none)' },
    { ok: draft.currentMedications.trim().length >= 2, label: 'Medications (or none)' },
    {
      ok:
        draft.insuranceType === 'self-pay' ||
        (draft.insuranceType === 'insured' && draft.insuranceProvider.trim().length >= 2),
      label: 'Coverage choice',
    },
    { ok: draft.consentToTreat && draft.consentToPrivacy, label: 'Consent checkboxes', essential: true },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const missingEssential = checks.filter((c) => c.essential && !c.ok).map((c) => c.label);
  return {
    percent: Math.round((completedCount / totalCount) * 100),
    completedCount,
    totalCount,
    missingEssential,
  };
}

export function generateConfirmationCode(): string {
  const digits = Math.floor(10000 + Math.random() * 90000);
  return `CC-${digits}`;
}

export function buildDeterministicTriage(draft: PatientDraft): TriageAssessment {
  const combined = `${draft.reasonForVisit} ${draft.symptoms}`.toLowerCase();
  const urgentKeywords = ['chest pain', 'can\'t breathe', 'shortness of breath', 'stroke', 'unconscious', 'severe bleeding', 'suicid', 'anaphylaxis'];
  if (urgentKeywords.some((k) => combined.includes(k))) {
    return {
      urgency: 'urgent',
      recommendedDepartment: 'Emergency Care Triage',
      reasoning: 'Reported symptoms may need immediate emergency evaluation.',
      redFlagNotice: 'If you are experiencing severe chest pain, trouble breathing, or another life-threatening emergency, please call 911 or go to the nearest emergency room immediately.',
    };
  }

  const priorityKeywords = ['fever', 'infection', 'sprain', 'burn', 'migraine', 'vomiting', 'rash', 'swelling', 'dizz', 'acute'];
  if (draft.painLevel >= 7 || priorityKeywords.some((k) => combined.includes(k))) {
    return {
      urgency: 'priority',
      recommendedDepartment: 'Same-Day Urgent Clinic',
      reasoning: 'Symptom severity or pain level suggests a prompt same-day assessment.',
      redFlagNotice: null,
    };
  }

  if (combined.includes('eye') || combined.includes('vision')) {
    return {
      urgency: 'routine',
      recommendedDepartment: 'Ophthalmology & Vision',
      reasoning: 'Routed based on your stated reason for visit.',
      redFlagNotice: null,
    };
  }

  if (combined.includes('skin') || combined.includes('eczema') || combined.includes('mole')) {
    return {
      urgency: 'routine',
      recommendedDepartment: 'Dermatology Clinic',
      reasoning: 'Routed based on your stated reason for visit.',
      redFlagNotice: null,
    };
  }

  if (combined.includes('heart') || combined.includes('palpitation') || combined.includes('blood pressure')) {
    return {
      urgency: 'priority',
      recommendedDepartment: 'Cardiology Outpatient',
      reasoning: 'Cardiovascular concerns are routed to our cardiology desk for timely scheduling.',
      redFlagNotice: null,
    };
  }

  return {
    urgency: 'routine',
    recommendedDepartment: 'Primary Care & Family Medicine',
    reasoning: 'General consultation and preventive visits begin with Primary Care.',
    redFlagNotice: null,
  };
}

export function getUrgencyPresentation(urgency: UrgencyLevel): {
  label: string;
  classes: string;
  description: string;
} {
  if (urgency === 'urgent') {
    return {
      label: 'Urgent attention',
      classes: 'text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#2a1212] border-[#fecaca] dark:border-[#7f1d1d]',
      description: 'Needs immediate medical evaluation.',
    };
  }
  if (urgency === 'priority') {
    return {
      label: 'Priority same-day',
      classes: 'text-[#b45309] dark:text-[#fcd34d] bg-[#fffbeb] dark:bg-[#271c0a] border-[#fde68a] dark:border-[#78350f]',
      description: 'Recommended for an expedited clinic slot.',
    };
  }
  return {
    label: 'Routine visit',
    classes: 'text-[#15803d] dark:text-[#86efac] bg-[#ecfdf5] dark:bg-[#0c231a] border-[#bbf7d0] dark:border-[#14532d]',
    description: 'Standard outpatient scheduling.',
  };
}

export function formatReadableDate(iso: string): string {
  if (!iso) return 'Not provided';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function createSampleDraft(): PatientDraft {
  return {
    fullName: 'Maya Patel',
    preferredName: 'Maya',
    dateOfBirth: '1991-04-12',
    sexAssigned: 'Female',
    preferredLanguage: 'English',
    phone: '(555) 234-8891',
    email: 'maya.patel@example.com',
    address: '418 Alder Grove Ave, Apt 3B, Portland, OR 97205',
    emergencyContactName: 'Rohan Patel',
    emergencyContactRelation: 'Brother',
    emergencyContactPhone: '(555) 234-9940',
    reasonForVisit: 'Persistent dry cough and mild fatigue',
    symptoms: 'Dry cough mostly at night, mild sore throat, slight fatigue',
    symptomDuration: '6 days',
    painLevel: 3,
    visitPreference: 'Morning (8:00 AM – 11:30 AM)',
    allergies: 'Penicillin (mild rash)',
    currentMedications: 'Vitamin D3 2000 IU daily',
    medicalConditions: 'Mild seasonal asthma',
    accessibilityNeeds: 'None',
    insuranceType: 'insured',
    insuranceProvider: 'PacificCare Health PPO',
    policyNumber: 'PCH-88492014',
    groupNumber: 'GRP-4021',
    subscriberName: 'Maya Patel',
    consentToTreat: true,
    consentToPrivacy: true,
  };
}

export function loadSavedRecords(): PatientRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.records);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PatientRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveRecordsToStorage(records: PatientRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function generateQrMatrix(seed: string, size = 13): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const border = r === 0 || r === 4 || c === 0 || c === 4;
        const center = r === 2 && c === 2;
        matrix[r0 + r][c0 + c] = border || center;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 5);
  placeFinder(size - 5, 0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= size - 6;
      const inBottomLeft = r >= size - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
      matrix[r][c] = (hash >>> 0) % 2 === 0;
    }
  }
  return matrix;
}
