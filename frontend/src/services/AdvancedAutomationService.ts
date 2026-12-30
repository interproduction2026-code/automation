import { CustomerRecord } from '../data/crmDemoData';
import { DemoAppointment, DemoFollowUpSchedule } from '../lib/demoStore';

export type MessageLanguage = 'English' | 'Tamil' | 'Tanglish';

export interface WaitlistEntry {
  id: string;
  customerName: string;
  mobile: string;
  preferredTime: string;
  language: MessageLanguage;
  optedIn: boolean;
  notified: boolean;
}

export interface ExecutionLogEntry {
  id: string;
  automationName: string;
  recipient: string;
  status: 'SUCCESS' | 'FAILED' | 'RETRYING';
  attempts: number;
  maxRetries: number;
  message: string;
  timestamp: string;
}

export interface VisualWorkflow {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  delay: string;
  action: string;
  enabled: boolean;
}

export const LANGUAGE_TEMPLATES: Record<MessageLanguage, { checkup: string; slotOpen: string; review: string }> = {
  English: {
    checkup: 'Hello {{name}}, we noticed it has been a while since your last visit to SHINE ARK Dental Clinic. Book your routine checkup today!',
    slotOpen: 'Good news, {{name}}! An appointment slot ({{time}}) just opened at SHINE ARK Dental Clinic. Reply CONFIRM to reserve it.',
    review: 'Thank you for the wonderful feedback, {{name}}! Would you mind sharing a quick review for SHINE ARK Dental Clinic?',
  },
  Tamil: {
    checkup: 'வணக்கம் {{name}}, நீங்கள் SHINE ARK Dental Clinic-க்கு வந்து நீண்ட நாட்கள் ஆகின்றன. உங்கள் வழக்கமான பல் பரிசோதனைக்கு இன்றே முன்பதிவு செய்யுங்கள்!',
    slotOpen: 'நற்செய்தி {{name}}! SHINE ARK Dental Clinic-இல் {{time}} மணிக்கு ஒரு அப்பாயிண்ட்மெண்ட் ஸ்லாட் காலியாக உள்ளது. முன்பதிவு செய்ய CONFIRM என பதில் அளிக்கவும்.',
    review: 'உங்கள் நல்ல கருத்துக்கு நன்றி, {{name}}! SHINE ARK Dental Clinic குறித்து ஒரு சிறிய ரிவ்யூ பகிர முடியுமா?',
  },
  Tanglish: {
    checkup: 'Vanakkam {{name}}, neenga SHINE ARK Dental Clinic-ku vandhu romba naal aachu. Unga routine checkup-ku innaike book pannunga!',
    slotOpen: 'Good news {{name}}! SHINE ARK Dental Clinic-la {{time}} slot ippo open aagiyirukku. Reserve panna CONFIRM nu reply pannunga.',
    review: 'Unga positive feedback-ku romba nandri, {{name}}! SHINE ARK Dental Clinic-ku oru quick review poduveengala?',
  },
};

export const INITIAL_WAITLIST: WaitlistEntry[] = [
  { id: 'wl_1', customerName: 'Arjun Subramanian', mobile: '+91 98000 00101', preferredTime: '11:00 AM', language: 'English', optedIn: true, notified: false },
  { id: 'wl_2', customerName: 'Meera Krishnan', mobile: '+91 98000 00102', preferredTime: '04:30 PM', language: 'Tamil', optedIn: true, notified: false },
  { id: 'wl_3', customerName: 'Karthik Rajan', mobile: '+91 98000 00103', preferredTime: '02:30 PM', language: 'Tanglish', optedIn: true, notified: false },
  { id: 'wl_4', customerName: 'Divya Nair', mobile: '+91 98000 00104', preferredTime: '10:00 AM', language: 'English', optedIn: false, notified: false },
];

export const INITIAL_WORKFLOWS: VisualWorkflow[] = [
  {
    id: 'wf_1',
    name: 'Cancelled Slot → Waitlist Recovery',
    trigger: 'Appointment Cancelled',
    condition: 'Waitlist customer opted-in',
    delay: 'Immediate',
    action: 'Send slot-available WhatsApp alert',
    enabled: true,
  },
  {
    id: 'wf_2',
    name: 'Inactive Customer Win-Back',
    trigger: 'No visit > 90 days',
    condition: 'Customer opted-in (promotional)',
    delay: '1 day',
    action: 'Send localized checkup invite',
    enabled: true,
  },
  {
    id: 'wf_3',
    name: 'Negative Feedback Escalation',
    trigger: 'Feedback received',
    condition: 'Rating ≤ 3 or negative tone',
    delay: 'Immediate',
    action: 'Create Admin Alert task',
    enabled: true,
  },
];

export const ADVANCED_STORAGE_KEYS = {
  waitlist: 'shine_ark_waitlist_v1',
  workflows: 'shine_ark_workflows_v1',
  logs: 'shine_ark_exec_logs_v1',
  paused: 'shine_ark_adv_paused_v1',
};

export function findInactiveCustomers(customers: CustomerRecord[], daysThreshold: number): CustomerRecord[] {
  const cutoff = Date.now() - daysThreshold * 86400000;
  return customers.filter((c) => {
    if (!c.lastVisit) return false;
    return new Date(`${c.lastVisit}T00:00:00`).getTime() < cutoff;
  });
}

export function detectSmartReply(text: string): 'CONFIRM' | 'CANCEL' | 'RESCHEDULE' | 'NONE' {
  const upper = text.trim().toUpperCase();
  if (upper.includes('CONFIRM')) return 'CONFIRM';
  if (upper.includes('CANCEL')) return 'CANCEL';
  if (upper.includes('RESCHEDULE')) return 'RESCHEDULE';
  return 'NONE';
}

export function analyzeFeedback(text: string, rating: number): 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' {
  const lower = text.toLowerCase();
  if (rating <= 3 || /pain|bad|delay|wait|rude|unhappy|worst|issue|problem/.test(lower)) return 'NEGATIVE';
  if (rating >= 4 || /great|good|happy|excellent|friendly|clean|love|thank/.test(lower)) return 'POSITIVE';
  return 'NEUTRAL';
}

export function buildMorningReport(params: {
  patientsCount: number;
  customersCount: number;
  appointments: DemoAppointment[];
  followUps: DemoFollowUpSchedule[];
  escalationsCount: number;
  activeAutomations: number;
}): string {
  const today = new Date().toISOString().slice(0, 10);
  const pending = params.appointments.filter((a) => a.status === 'REQUESTED').length;
  const confirmed = params.appointments.filter((a) => a.status === 'APPROVED').length;
  const pendingFollowUps = params.followUps.reduce(
    (s, f) => s + f.steps.filter((st) => st.status === 'PENDING' || st.status === 'SENT').length,
    0
  );
  return (
    `Daily Morning Clinic Report — ${today}\n` +
    `SHINE ARK Dental Clinic (DEMO MODE)\n\n` +
    `• Total Patients: ${params.patientsCount}\n` +
    `• CRM Customers: ${params.customersCount}\n` +
    `• Pending Appointment Approvals: ${pending}\n` +
    `• Confirmed Appointments: ${confirmed}\n` +
    `• Open Post-Treatment Follow-ups: ${pendingFollowUps}\n` +
    `• Pending Doctor Escalations: ${params.escalationsCount}\n` +
    `• Active Automations: ${params.activeAutomations}`
  );
}
