export type MessageIntent =
  | 'GENERAL_DENTAL_QUESTION'
  | 'APPOINTMENT_ENQUIRY'
  | 'POST_TREATMENT_CARE'
  | 'DOCTOR_CONSULTATION_REQUEST'
  | 'COMPLEX_MEDICAL_QUESTION'
  | 'EMERGENCY_CONCERN';

export interface IntentResult {
  intent: MessageIntent;
  reason: string;
  language: 'en' | 'ta';
}

export function detectLanguage(text: string): 'en' | 'ta' {
  // Unicode block for Tamil: U+0B80–U+0BFF
  return /[\u0B80-\u0BFF]/.test(text) ? 'ta' : 'en';
}

/**
 * Classifies incoming free-text messages into one of the 6 routing intents.
 * NOTE: Runs locally in DEMO MODE. In production, swap the body to call your backend LLM classifier.
 */
export function classifyIntent(text: string): IntentResult {
  const lower = text.toLowerCase();
  const language = detectLanguage(text);

  // 1. Emergency concern
  if (
    /severe bleeding|uncontrolled bleeding|can'?t breathe|difficulty breathing|high fever|swollen face|facial swelling|accident|broken jaw|knocked out tooth|emergency|அவசரம்|கடுமையான வீக்கம்|ரத்தப்போக்கு/.test(
      lower
    )
  ) {
    return {
      intent: 'EMERGENCY_CONCERN',
      reason: 'Potential urgent/emergency dental symptom detected.',
      language,
    };
  }

  // 2. Explicit doctor consultation request
  if (
    /talk to (the )?doctor|speak (with|to) (the )?doctor|speak (with|to) dr\.?|jeba|doctor contact me|call from doctor|need a doctor|consult dr|மருத்துவரிடம் பேச|டாக்டரிடம் பேச/.test(
      lower
    )
  ) {
    return {
      intent: 'DOCTOR_CONSULTATION_REQUEST',
      reason: 'Patient explicitly requested to speak with Dr. Jeba Alan.',
      language,
    };
  }

  // 3. Complex medical question (requires professional evaluation)
  if (
    /dosage|mg\b|antibiotic|painkiller|prescribe|prescription|infection spread|pus|abscess|pregnant|diabetes|heart condition|blood thinner|change my medicine|complication|still swelling after|severe pain for days|nerve damage|numbness after/.test(
      lower
    )
  ) {
    return {
      intent: 'COMPLEX_MEDICAL_QUESTION',
      reason: 'Complex medical/medication question exceeds AI safety boundaries.',
      language,
    };
  }

  // 4. Appointment enquiry
  if (
    lower === '1' ||
    lower === '2' ||
    /book an appointment|existing appointment|appointment|reschedule|schedule a visit|slot|available time/.test(
      lower
    )
  ) {
    return {
      intent: 'APPOINTMENT_ENQUIRY',
      reason: 'Patient asked about booking or viewing an appointment.',
      language,
    };
  }

  // 5. Post-treatment care
  if (
    lower === '4' ||
    /post-treatment|post treatment|after extraction|after surgery|stitches|follow-?up|recovery/.test(
      lower
    )
  ) {
    return {
      intent: 'POST_TREATMENT_CARE',
      reason: 'Patient asked about post-treatment care or follow-up.',
      language,
    };
  }

  // 6. General dental question (handled by AI assistant)
  return {
    intent: 'GENERAL_DENTAL_QUESTION',
    reason: 'General dental information enquiry suitable for AI assistant.',
    language,
  };
}
