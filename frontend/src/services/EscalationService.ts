export type EscalationStatus = 'PENDING' | 'REVIEWING' | 'RESPONDED' | 'COMPLETED';

export interface DoctorEscalation {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  createdAt: string;
  originalQuestion: string;
  aiSummary: string;
  reason: string;
  status: EscalationStatus;
  doctorResponse?: string;
  respondedAt?: string;
  conversationSnapshot: { direction: 'INBOUND' | 'OUTBOUND'; body: string; timestamp: string }[];
}

export const DOCTOR_ESCALATION_ACK =
  'Of course! We understand that you’d like to speak with our doctor.\n\nYour request has been forwarded to Dr. Jeba Alan.\n\nOur clinic team will get back to you shortly. Thank you for contacting SHINE ARK Dental Clinic.';

export function formatDoctorVerifiedReply(responseText: string): string {
  return `Dr. Jeba Alan has reviewed your request.\n\nHere is the response from our clinic:\n\n${responseText.trim()}\n\nThank you for choosing SHINE ARK Dental Clinic.`;
}

export function createEscalationRecord(params: {
  patientId: string;
  patientName: string;
  patientPhone: string;
  originalQuestion: string;
  reason: string;
  conversationSnapshot: { direction: 'INBOUND' | 'OUTBOUND'; body: string; timestamp: string }[];
}): DoctorEscalation {
  return {
    id: `esc_${Date.now()}`,
    patientId: params.patientId,
    patientName: params.patientName,
    patientPhone: params.patientPhone,
    createdAt: new Date().toISOString(),
    originalQuestion: params.originalQuestion,
    aiSummary: `Patient enquiry escalated to Dr. Jeba Alan — "${params.originalQuestion.slice(0, 120)}"`,
    reason: params.reason,
    status: 'PENDING',
    conversationSnapshot: params.conversationSnapshot.slice(-8),
  };
}
