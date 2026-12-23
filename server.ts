import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function getErrorPayload(err: unknown): { status: number; message: string } {
  const raw = err as { status?: number; message?: string; error?: { message?: string; code?: number } };
  const status = raw?.status || raw?.error?.code || 500;
  const rawMsg = raw?.error?.message || raw?.message || 'Unexpected server error.';

  if (status === 401 || status === 403 || rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'The assistant service key is unavailable or invalid. Check the key configured in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'The assistant has reached its temporary request limit. Please wait a moment and try again.',
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'Assistant API key is not configured in Settings > Secrets. You can still complete registration using the Classic Form.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg.length > 240 ? 'Unable to reach the registration assistant right now. Please try again.' : rawMsg,
  };
}

function safeJsonParse<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function pickNonEmptyStringFields(obj: Record<string, unknown> | undefined): Record<string, string | number> {
  const allowedStringKeys = new Set([
    'fullName',
    'preferredName',
    'dateOfBirth',
    'sexAssigned',
    'preferredLanguage',
    'phone',
    'email',
    'address',
    'emergencyContactName',
    'emergencyContactRelation',
    'emergencyContactPhone',
    'reasonForVisit',
    'symptoms',
    'symptomDuration',
    'visitPreference',
    'allergies',
    'currentMedications',
    'medicalConditions',
    'accessibilityNeeds',
    'insuranceType',
    'insuranceProvider',
    'policyNumber',
    'groupNumber',
    'subscriberName',
  ]);
  const clean: Record<string, string | number> = {};
  if (!obj || typeof obj !== 'object') return clean;

  for (const [k, v] of Object.entries(obj)) {
    if (k === 'painLevel' && typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10) {
      clean[k] = Math.round(v);
    } else if (allowedStringKeys.has(k) && typeof v === 'string') {
      const trimmed = v.trim();
      if (trimmed.length > 0 && trimmed.length <= 500) {
        if (k === 'insuranceType') {
          const lower = trimmed.toLowerCase();
          if (lower.includes('self')) clean[k] = 'self-pay';
          else if (lower.includes('insur')) clean[k] = 'insured';
        } else {
          clean[k] = trimmed;
        }
      }
    }
  }
  return clean;
}

const app = express();
app.use(express.json({ limit: '10mb' }));

app.post('/api/intake/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      message?: string;
      history?: Array<{ role: string; text: string }>;
      currentDraft?: Record<string, unknown>;
    };

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message before sending.' });
      return;
    }

    const recentHistory = Array.isArray(body?.history)
      ? body.history.slice(-10).map((m) => `${m.role === 'assistant' ? 'Agent' : 'Patient'}: ${String(m.text || '').slice(0, 600)}`).join('\n')
      : '';

    const draftJson = JSON.stringify(body?.currentDraft || {});

    const systemInstruction = `You are ClearCare's calm, empathetic, intelligent patient registration agent.
Your role is to help patients complete their clinic intake smoothly through natural conversation.

Guidelines:
- Keep every reply warm, plain-language, reassuring, and concise (2 to 4 short sentences max).
- Ask at most 1 or 2 gentle follow-up questions focused on the next missing essential detail in this natural order: identity (full name, date of birth) -> contact (phone, email, emergency contact) -> visit & symptoms (reason for visit, symptoms, duration, pain level 0-10) -> medical history (allergies, current medications, existing conditions) -> coverage (insured provider/member ID or self-pay).
- Extract every factual registration field stated or clearly implied in the patient's latest message into extractedFields. Use empty string "" or omit fields that were NOT provided in this message so you never overwrite existing values with guesses.
- Normalize dates to YYYY-MM-DD when the patient provides a full date of birth (month, day, year).
- Always assess intake routing urgency cautiously:
  - "urgent": severe chest pain, trouble breathing, stroke signs, uncontrolled bleeding, fainting, anaphylaxis, suicidal crisis. Populate redFlagNotice clearly advising calling 911 / local emergency services immediately.
  - "priority": high fever, worsening acute infection, moderate-severe injury, acute pain >= 7/10, persistent vomiting/dehydration.
  - "routine": check-ups, refills, mild symptoms, chronic follow-ups.
- Never diagnose conditions or prescribe treatments. Frame recommendedDepartment as intake routing assistance.
- Provide 2 to 4 short, clickable suggestedQuickReplies matching the exact question you just asked (e.g. "No known allergies", "Self-pay", "Morning visit", "About 3 days").
- Never include markdown formatting, bullet lists, or emojis inside reply.`;

    const prompt = `Current saved draft fields:\n${draftJson}\n\nRecent conversation:\n${recentHistory || '(First patient message)'}\n\nLatest patient message:\n${message}`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            extractedFields: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                preferredName: { type: 'string' },
                dateOfBirth: { type: 'string' },
                sexAssigned: { type: 'string' },
                preferredLanguage: { type: 'string' },
                phone: { type: 'string' },
                email: { type: 'string' },
                address: { type: 'string' },
                emergencyContactName: { type: 'string' },
                emergencyContactRelation: { type: 'string' },
                emergencyContactPhone: { type: 'string' },
                reasonForVisit: { type: 'string' },
                symptoms: { type: 'string' },
                symptomDuration: { type: 'string' },
                painLevel: { type: 'number' },
                visitPreference: { type: 'string' },
                allergies: { type: 'string' },
                currentMedications: { type: 'string' },
                medicalConditions: { type: 'string' },
                accessibilityNeeds: { type: 'string' },
                insuranceType: { type: 'string' },
                insuranceProvider: { type: 'string' },
                policyNumber: { type: 'string' },
                groupNumber: { type: 'string' },
                subscriberName: { type: 'string' },
              },
            },
            triageAssessment: {
              type: 'object',
              properties: {
                urgency: { type: 'string', enum: ['routine', 'priority', 'urgent'] },
                recommendedDepartment: { type: 'string' },
                reasoning: { type: 'string' },
                redFlagNotice: { type: 'string' },
              },
              required: ['urgency', 'recommendedDepartment', 'reasoning'],
            },
            suggestedQuickReplies: {
              type: 'array',
              items: { type: 'string' },
            },
            nextStep: {
              type: 'string',
              enum: ['identity', 'contact', 'visit', 'medical', 'insurance', 'review'],
            },
          },
          required: ['reply', 'extractedFields', 'suggestedQuickReplies', 'nextStep'],
        },
      },
    });

    const parsed = safeJsonParse<{
      reply?: string;
      extractedFields?: Record<string, unknown>;
      triageAssessment?: {
        urgency?: 'routine' | 'priority' | 'urgent';
        recommendedDepartment?: string;
        reasoning?: string;
        redFlagNotice?: string;
      };
      suggestedQuickReplies?: string[];
      nextStep?: string;
    }>(interaction.output_text, {});

    if (!parsed.reply) {
      res.status(502).json({ error: 'The assistant returned an incomplete response. Please try sending your message again.' });
      return;
    }

    const validSteps = new Set(['identity', 'contact', 'visit', 'medical', 'insurance', 'review']);
    const nextStep = parsed.nextStep && validSteps.has(parsed.nextStep) ? parsed.nextStep : 'identity';

    const triage = parsed.triageAssessment?.recommendedDepartment
      ? {
          urgency: parsed.triageAssessment.urgency || 'routine',
          recommendedDepartment: String(parsed.triageAssessment.recommendedDepartment).slice(0, 80),
          reasoning: String(parsed.triageAssessment.reasoning || '').slice(0, 240),
          redFlagNotice:
            parsed.triageAssessment.redFlagNotice && parsed.triageAssessment.redFlagNotice.trim().length > 0
              ? parsed.triageAssessment.redFlagNotice.trim().slice(0, 300)
              : null,
        }
      : null;

    res.json({
      reply: parsed.reply,
      extractedFields: pickNonEmptyStringFields(parsed.extractedFields),
      triageAssessment: triage,
      suggestedQuickReplies: Array.isArray(parsed.suggestedQuickReplies)
        ? parsed.suggestedQuickReplies.filter((s) => typeof s === 'string' && s.trim()).slice(0, 4)
        : [],
      nextStep,
    });
  } catch (err) {
    const payload = getErrorPayload(err);
    res.status(payload.status).json({ error: payload.message });
  }
});

app.post('/api/intake/scan-document', async (req: Request, res: Response) => {
  try {
    const body = req.body as { imageBase64?: string; mimeType?: string };
    const rawBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim() : '';

    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!rawBase64 || !allowedMimes.has(mimeType)) {
      res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP image of an ID or insurance card.' });
      return;
    }

    const base64Data = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
    if (base64Data.length > 9_000_000) {
      res.status(400).json({ error: 'Image is too large. Please upload a photo smaller than 6 MB.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: 'Carefully extract any clearly readable patient registration details from this document (health insurance card or photo ID). Never invent or guess unreadable fields—leave unreadable fields blank. Format dates as YYYY-MM-DD when full date is visible.',
        },
      ],
      system_instruction:
        'You are a careful medical intake document reader. Extract only visibly legible text fields. Set documentType to "insurance_card", "photo_id", or "unknown". Provide a brief plain-language confidenceNote summarizing what was readable or blurry.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            documentType: { type: 'string', enum: ['insurance_card', 'photo_id', 'unknown'] },
            confidenceNote: { type: 'string' },
            extractedFields: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                dateOfBirth: { type: 'string' },
                address: { type: 'string' },
                phone: { type: 'string' },
                insuranceProvider: { type: 'string' },
                policyNumber: { type: 'string' },
                groupNumber: { type: 'string' },
                subscriberName: { type: 'string' },
              },
            },
          },
          required: ['documentType', 'confidenceNote', 'extractedFields'],
        },
      },
    });

    const parsed = safeJsonParse<{
      documentType?: 'insurance_card' | 'photo_id' | 'unknown';
      confidenceNote?: string;
      extractedFields?: Record<string, unknown>;
    }>(interaction.output_text, {});

    const cleanFields = pickNonEmptyStringFields(parsed.extractedFields);
    if (parsed.documentType === 'insurance_card' && cleanFields.insuranceProvider) {
      cleanFields.insuranceType = 'insured';
    }

    res.json({
      documentType: parsed.documentType || 'unknown',
      confidenceNote: parsed.confidenceNote || 'Review the extracted values carefully before applying them.',
      extractedFields: cleanFields,
    });
  } catch (err) {
    const payload = getErrorPayload(err);
    res.status(payload.status).json({ error: payload.message });
  }
});

app.post('/api/intake/summarize', async (req: Request, res: Response) => {
  try {
    const body = req.body as { patient?: Record<string, unknown>; triage?: Record<string, unknown> };
    if (!body?.patient || typeof body.patient !== 'object') {
      res.status(400).json({ error: 'Patient registration details are required.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Generate a calm, practical pre-visit summary and preparation checklist for this completed patient registration.\n\nPatient Details:\n${JSON.stringify(body.patient)}\n\nInitial Intake Routing:\n${JSON.stringify(body.triage || {})}`,
      system_instruction:
        'You prepare concise, accurate intake handoff summaries for ClearCare clinic reception. Do not diagnose or prescribe. Produce: patientChecklist (3 to 4 brief actionable items to bring or do before arrival), clinicianBrief (2 to 3 crisp neutral sentences summarizing reason for visit, duration, allergies, medications, and relevant history), estimatedCheckInMinutes (realistic integer between 5 and 25), and arrivalInstructions (1 warm sentence).',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            patientChecklist: { type: 'array', items: { type: 'string' } },
            clinicianBrief: { type: 'string' },
            estimatedCheckInMinutes: { type: 'integer' },
            arrivalInstructions: { type: 'string' },
          },
          required: ['patientChecklist', 'clinicianBrief', 'estimatedCheckInMinutes', 'arrivalInstructions'],
        },
      },
    });

    const parsed = safeJsonParse<{
      patientChecklist?: string[];
      clinicianBrief?: string;
      estimatedCheckInMinutes?: number;
      arrivalInstructions?: string;
    }>(interaction.output_text, {});

    if (!parsed.clinicianBrief) {
      res.status(502).json({ error: 'Unable to generate intake summary right now.' });
      return;
    }

    res.json({
      patientChecklist: Array.isArray(parsed.patientChecklist) ? parsed.patientChecklist.slice(0, 5) : [],
      clinicianBrief: parsed.clinicianBrief,
      estimatedCheckInMinutes:
        typeof parsed.estimatedCheckInMinutes === 'number' && parsed.estimatedCheckInMinutes > 0
          ? Math.min(45, Math.max(5, Math.round(parsed.estimatedCheckInMinutes)))
          : 10,
      arrivalInstructions: parsed.arrivalInstructions || 'Please arrive 10 minutes before your scheduled appointment time.',
    });
  } catch (err) {
    const payload = getErrorPayload(err);
    res.status(payload.status).json({ error: payload.message });
  }
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClearCare server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ClearCare server:', err);
  process.exit(1);
});
