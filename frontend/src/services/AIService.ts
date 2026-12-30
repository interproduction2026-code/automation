import { answerDentalQuestionLocal } from './DentalKnowledgeService';
import { IntentResult } from './IntentClassificationService';

export interface AIResponse {
  text: string;
  provider: 'mock-local' | 'backend-llm';
  isVerifiedDoctor: false;
  summary: string;
}

/**
 * Modular, provider-replaceable AI service.
 *
 * Security note: API keys are NEVER placed in frontend code.
 * In production, set `VITE_AI_ENDPOINT` to a backend route (e.g., `/api/ai/chat`)
 * that calls OpenAI / Gemini / Anthropic using server-side env vars.
 * Currently operates transparently in MOCK AI MODE for the local prototype.
 */
export async function generateAIResponse(
  message: string,
  intentResult: IntentResult
): Promise<AIResponse> {
  const answer = answerDentalQuestionLocal(message, intentResult.language);
  const summary =
    intentResult.language === 'ta'
      ? `Tamil dental enquiry: "${message.slice(0, 80)}"`
      : `Patient asked (${intentResult.intent}): "${message.slice(0, 80)}"`;

  return {
    text: answer,
    provider: 'mock-local',
    isVerifiedDoctor: false,
    summary,
  };
}
