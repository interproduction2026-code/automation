import { DoctorEscalation } from '../services/EscalationService';

export interface DemoPatient {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  status: 'NEW' | 'EXISTING';
  whatsappOptIn: boolean;
  internalNotes?: string;
  createdAt: string;
}

export interface DemoAppointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  preferredDate: string;
  preferredTime: string;
  reason: string;
  patientStatus?: 'NEW' | 'EXISTING';
  treatmentCategory?: string;
  notes?: string;
  status: 'REQUESTED' | 'APPROVED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  source: 'whatsapp_simulator' | 'dashboard';
  thankYouSent?: boolean;
  createdAt: string;
}

export interface DemoTreatment {
  id: string;
  patientName: string;
  title: string;
  type: string;
  isSurgery: boolean;
  doctorName: string;
  performedAt: string;
}

export interface DemoFollowUpStep {
  id: string;
  week: number;
  label: string;
  messagePrompt: string;
  status: 'PENDING' | 'SENT' | 'RESPONDED';
  sentAt?: string;
  patientResponse?: string;
}

export interface DemoFollowUpSchedule {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  title: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  steps: DemoFollowUpStep[];
}

export interface DemoMessage {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  body: string;
  timestamp: string;
  options?: string[];
  tag?: string;
  senderType?: 'AI' | 'DOCTOR' | 'SYSTEM';
}

export interface DemoTemplate {
  id: string;
  name: string;
  category: string;
  status: string;
  bodyText: string;
}

export interface DemoRule {
  id: string;
  name: string;
  description: string;
  trigger: string;
  isActive: boolean;
}

export interface DemoNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type BookingFlowState =
  | { step: 'IDLE' }
  | { step: 'ASK_NAME' }
  | { step: 'ASK_PHONE'; name: string }
  | { step: 'ASK_DATE'; name: string; phone: string }
  | { step: 'ASK_TIME'; name: string; phone: string; date: string }
  | { step: 'ASK_REASON'; name: string; phone: string; date: string; time: string }
  | { step: 'CONFIRM'; name: string; phone: string; date: string; time: string; reason: string }
  | { step: 'SUBMITTED'; appointmentId: string }
  | { step: 'DOCTOR_REVIEW' };

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export interface DemoStore {
  patients: DemoPatient[];
  appointments: DemoAppointment[];
  treatments: DemoTreatment[];
  followUps: DemoFollowUpSchedule[];
  escalations: DoctorEscalation[];
  messages: DemoMessage[];
  templates: DemoTemplate[];
  rules: DemoRule[];
  notifications: DemoNotification[];
  bookingFlow: BookingFlowState;
  welcomeSent: boolean;
}

const STORAGE_KEY = 'shine_ark_demo_store_v5';

export const STAGE1_WELCOME_TEXT =
  'Hello! Welcome to SHINE ARK Dental Clinic. How can we help you today?';

export const WELCOME_TEXT =
  'Hello! Welcome to SHINE ARK Dental Clinic. How can we help you today?';

export const WELCOME_OPTIONS = [
  'Book an Appointment',
  'Explore Dental Treatments',
  'Clinic Timings & Location',
  'Talk to Our Team',
];

function nowIso() {
  return new Date().toISOString();
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createInitialDemoStore(): DemoStore {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000).toISOString().slice(0, 10);
  const nextWeek = new Date(today.getTime() + 5 * 86400000).toISOString().slice(0, 10);

  return {
    patients: [
      {
        id: 'pat_1',
        fullName: 'Rohan Kulkarni',
        phone: '+91 98765 43210',
        email: 'rohan.k@example.com',
        status: 'EXISTING',
        whatsappOptIn: true,
        createdAt: nowIso(),
      },
      {
        id: 'pat_3',
        fullName: 'Vishal Hrithik',
        phone: '+91 98765 43212',
        email: 'vishal.h@example.com',
        status: 'NEW',
        whatsappOptIn: true,
        createdAt: nowIso(),
      },
      {
        id: 'pat_2',
        fullName: 'Ananya Deshmukh',
        phone: '+91 98765 43211',
        email: 'ananya.d@example.com',
        status: 'NEW',
        whatsappOptIn: true,
        createdAt: nowIso(),
      },
    ],
    appointments: [
      {
        id: 'apt_3',
        patientId: 'pat_3',
        patientName: 'Vishal Hrithik',
        patientPhone: '+91 98765 43212',
        preferredDate: tomorrow,
        preferredTime: '02:30 PM',
        reason: 'General dental consultation',
        status: 'REQUESTED',
        source: 'dashboard',
        createdAt: nowIso(),
      },
      {
        id: 'apt_1',
        patientId: 'pat_2',
        patientName: 'Ananya Deshmukh',
        patientPhone: '+91 98765 43211',
        preferredDate: tomorrow,
        preferredTime: '11:00 AM',
        reason: 'Molar sensitivity check-up',
        status: 'REQUESTED',
        source: 'whatsapp_simulator',
        createdAt: nowIso(),
      },
      {
        id: 'apt_2',
        patientId: 'pat_1',
        patientName: 'Rohan Kulkarni',
        patientPhone: '+91 98765 43210',
        preferredDate: nextWeek,
        preferredTime: '04:30 PM',
        reason: 'Post-extraction review',
        status: 'APPROVED',
        source: 'dashboard',
        createdAt: nowIso(),
      },
    ],
    treatments: [
      {
        id: 'tr_1',
        patientName: 'Rohan Kulkarni',
        title: 'Lower Wisdom Tooth Extraction',
        type: 'SURGERY',
        isSurgery: true,
        doctorName: 'Dr. Jeba Alan',
        performedAt: new Date(today.getTime() - 3 * 86400000).toISOString(),
      },
    ],
    followUps: [
      {
        id: 'fu_1',
        patientId: 'pat_1',
        patientName: 'Rohan Kulkarni',
        patientPhone: '+91 98765 43210',
        title: '4-Week Post-Surgery Recovery Plan',
        status: 'IN_PROGRESS',
        steps: [
          {
            id: 'step_1',
            week: 1,
            label: 'Week 1: Recovery Check-in',
            messagePrompt:
              'Hi Rohan, this is your Week 1 recovery check-in from SHINE ARK Dental Clinic. How are you feeling? Are you experiencing any discomfort?',
            status: 'PENDING',
          },
          {
            id: 'step_2',
            week: 2,
            label: 'Week 2: Dental Hygiene Check-in',
            messagePrompt:
              'Hi Rohan, checking in for Week 2! Are you able to follow your brushing and gentle dental-care instructions comfortably?',
            status: 'PENDING',
          },
          {
            id: 'step_3',
            week: 3,
            label: 'Week 3: Progress Check-in',
            messagePrompt:
              'Hi Rohan, this is your Week 3 progress check-in. Everything healing smoothly? Reply if you need assistance from our clinic team.',
            status: 'PENDING',
          },
          {
            id: 'step_4',
            week: 4,
            label: 'Week 4: Prescribed Appointment Reminder',
            messagePrompt:
              'Hi Rohan, this is a friendly reminder to confirm your Week 4 follow-up appointment at SHINE ARK Dental Clinic.',
            status: 'PENDING',
          },
        ],
      },
    ],
    escalations: [
      {
        id: 'esc_demo_1',
        patientId: 'pat_1',
        patientName: 'Rohan Kulkarni',
        patientPhone: '+91 98765 43210',
        createdAt: nowIso(),
        originalQuestion: 'I still have mild swelling on day 3 after wisdom tooth extraction. Can I speak with Dr. Jeba Alan?',
        aiSummary: 'Post-extraction patient asking about mild swelling on day 3 and requesting Dr. Jeba Alan.',
        reason: 'Patient explicitly requested to speak with Dr. Jeba Alan.',
        status: 'PENDING',
        conversationSnapshot: [
          {
            direction: 'INBOUND',
            body: 'I still have mild swelling on day 3 after wisdom tooth extraction. Can I speak with Dr. Jeba Alan?',
            timestamp: nowIso(),
          },
        ],
      },
    ],
    messages: [],
    templates: [
      {
        id: 'tpl_1',
        name: 'welcome_menu',
        category: 'WELCOME',
        status: 'APPROVED',
        bodyText: WELCOME_TEXT,
      },
      {
        id: 'tpl_2',
        name: 'appointment_confirmed',
        category: 'APPOINTMENT',
        status: 'APPROVED',
        bodyText:
          'Good news! Your appointment request at SHINE ARK Dental Clinic has been confirmed. Please arrive 10 minutes early.',
      },
      {
        id: 'tpl_3',
        name: 'post_visit_thank_you',
        category: 'POST_VISIT',
        status: 'APPROVED',
        bodyText:
          'Thank you for visiting SHINE ARK Dental Clinic today! We hope you had a comfortable experience. Reply anytime if you need assistance.',
      },
    ],
    rules: [
      {
        id: 'rule_1',
        name: 'Welcome Menu Auto-Reply',
        description: 'Send the welcome message with 4 interactive options on the first incoming message.',
        trigger: 'INCOMING_MESSAGE',
        isActive: true,
      },
      {
        id: 'rule_2',
        name: 'Appointment Request Acknowledgement',
        description: 'Collect name, date, and time and save appointment requests for staff approval.',
        trigger: 'APPOINTMENT_REQUESTED',
        isActive: true,
      },
      {
        id: 'rule_3',
        name: 'Post-Visit Thank You',
        description: 'Automatically send a thank-you message in the simulator when staff marks a visit completed.',
        trigger: 'VISIT_COMPLETED',
        isActive: true,
      },
      {
        id: 'rule_4',
        name: 'Post-Surgery 4-Week Follow-Ups',
        description: 'Send Week 1–4 recovery, hygiene, progress, and reminder check-ins.',
        trigger: 'SCHEDULED_FOLLOWUP',
        isActive: true,
      },
    ],
    notifications: [
      {
        id: 'notif_1',
        title: 'New appointment request',
        message: 'Ananya Deshmukh requested an appointment for tomorrow at 11:00 AM.',
        isRead: false,
        createdAt: nowIso(),
      },
    ],
    bookingFlow: { step: 'IDLE' },
    welcomeSent: false,
  };
}

export function loadDemoStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDemoStore();
    return JSON.parse(raw) as DemoStore;
  } catch {
    return createInitialDemoStore();
  }
}

export function saveDemoStore(store: DemoStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function resetDemoStore(): DemoStore {
  const fresh = createInitialDemoStore();
  saveDemoStore(fresh);
  return fresh;
}

export function processIncomingCustomerMessage(store: DemoStore, text: string): DemoStore {
  const trimmed = text.trim();
  if (!trimmed) return store;

  const inbound: DemoMessage = {
    id: uid('msg'),
    direction: 'INBOUND',
    body: trimmed,
    timestamp: nowIso(),
  };

  let next: DemoStore = {
    ...store,
    messages: [...store.messages, inbound],
  };

  const reply = (body: string, options?: string[], tag?: string) => {
    next = {
      ...next,
      messages: [
        ...next.messages,
        {
          id: uid('msg'),
          direction: 'OUTBOUND',
          body,
          timestamp: nowIso(),
          options,
          tag,
        },
      ],
    };
  };

  const lower = trimmed.toLowerCase();

  // Stage 2: Customer sends "Hi" (or "menu" / "main menu" / "restart") -> Second greeting + 4 interactive options
  if (!next.welcomeSent || lower === 'hi' || lower === 'hello' || lower === 'menu' || lower === 'main menu' || lower === 'restart') {
    next.welcomeSent = true;
    next.bookingFlow = { step: 'IDLE' };
    reply(WELCOME_TEXT, WELCOME_OPTIONS, 'Welcome Menu');
    return next;
  }

  // Handle active Appointment Booking state machine
  if (next.bookingFlow.step === 'ASK_NAME') {
    next.bookingFlow = { step: 'ASK_DATE', name: trimmed, phone: '' };
    reply(
      `Thanks, ${trimmed}! What is your preferred appointment date? (e.g. 2026-12-30 or Tomorrow)`,
      undefined,
      'Appointment Automation'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_DATE') {
    const { name } = next.bookingFlow;
    next.bookingFlow = { step: 'ASK_TIME', name, phone: '', date: trimmed };
    reply(
      `Got it (${trimmed}). What preferred time works best for you?`,
      ['10:00 AM', '11:30 AM', '02:30 PM', '05:00 PM'],
      'Appointment Automation'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_TIME') {
    const { name, date } = next.bookingFlow;
    const phone = '+91 90000 ' + String(Math.floor(10000 + Math.random() * 89999));

    const existingPatient = next.patients.find(
      (p) => p.fullName.toLowerCase() === name.toLowerCase()
    );
    const patientId = existingPatient ? existingPatient.id : uid('pat');

    if (!existingPatient) {
      next.patients = [
        {
          id: patientId,
          fullName: name,
          phone,
          status: 'NEW',
          whatsappOptIn: true,
          createdAt: nowIso(),
        },
        ...next.patients,
      ];
    }

    const newApt: DemoAppointment = {
      id: uid('apt'),
      patientId,
      patientName: name,
      patientPhone: existingPatient?.phone || phone,
      preferredDate: date,
      preferredTime: trimmed,
      reason: 'WhatsApp Demo Booking',
      status: 'REQUESTED',
      source: 'whatsapp_simulator',
      createdAt: nowIso(),
    };

    next.appointments = [newApt, ...next.appointments];
    next.notifications = [
      {
        id: uid('notif'),
        title: 'New demo appointment request',
        message: `${name} requested ${date} at ${trimmed} via WhatsApp Simulator.`,
        isRead: false,
        createdAt: nowIso(),
      },
      ...next.notifications,
    ];
    next.bookingFlow = { step: 'IDLE' };

    reply(
      `Appointment Request Summary:\n• Patient: ${name}\n• Preferred Date: ${date}\n• Preferred Time: ${trimmed}\n• Status: Pending staff approval\n\nThank you! Our clinic staff has been notified and will confirm shortly.`,
      ['Main Menu'],
      'Saved to Demo Appointments'
    );
    return next;
  }

  // Handle interactive menu choices (buttons or numbered text)
  if (lower === '1' || lower.includes('book an appointment') || lower.includes('book')) {
    next.bookingFlow = { step: 'ASK_NAME' };
    reply(
      "Great! Let's request your appointment.\nPlease enter the patient's full name:",
      undefined,
      'Appointment Automation'
    );
    return next;
  }

  if (lower === '2' || lower.includes('existing appointment')) {
    const active = next.appointments
      .slice(0, 3)
      .map((a) => `• ${a.patientName}: ${a.preferredDate} at ${a.preferredTime} (${a.status})`)
      .join('\n');
    reply(
      `Please share your appointment details (name or phone), or review our latest demo bookings:\n${active || 'No appointments found.'}`,
      ['Main Menu'],
      'Appointment Lookup'
    );
    return next;
  }

  if (lower === '3' || lower.includes('treatment') || lower.includes('dental queries')) {
    reply(
      'Shine RK Dental Clinic enquiry categories:\n• General Checkups & Cleaning\n• Fillings & Root Canal Care\n• Dental Implants & Extractions\n• Orthodontics & Cosmetic Care\n\nNote: This demo assistant does not provide medical diagnoses. Would you like to book a consultation?',
      ['🦷 Book an Appointment', 'Main Menu'],
      'Treatment & Dental Queries'
    );
    return next;
  }

  if (lower === '4' || lower.includes('post-treatment') || lower.includes('care')) {
    reply(
      'Post-Treatment Care & Follow-Up Support:\n• Follow the personalized instructions provided by your dentist.\n• Week 1–4 recovery check-ins are tracked in the Follow-up Scheduler.\n• If you have discomfort or need urgent assistance, our clinic team will follow up directly.',
      ['🦷 Book an Appointment', 'Main Menu'],
      'Post-Treatment Care'
    );
    return next;
  }

  // Default fallback
  reply(
    'Thanks for your message! Our demo assistant can help with any of the options below (or type "menu"):',
    WELCOME_OPTIONS,
    'Auto-Reply'
  );
  return next;
}
