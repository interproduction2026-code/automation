import { classifyIntent } from './IntentClassificationService';
import { lookupDentalAnswer } from './DentalKnowledgeService';
import {
  DOCTOR_ESCALATION_ACK,
  createEscalationRecord,
} from './EscalationService';
import { createDoctorEscalationNotification } from './DoctorNotificationService';
import {
  DemoAppointment,
  DemoMessage,
  DemoStore,
  WELCOME_OPTIONS,
  WELCOME_TEXT,
  normalizePhone,
} from '../lib/demoStore';

function nowIso() {
  return new Date().toISOString();
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Simplified conversational state machine:
 * - General Conversation (`IDLE`)
 * - Appointment Collection (`ASK_NAME` -> `ASK_PHONE` -> `ASK_DATE` -> `ASK_TIME` -> `ASK_REASON`)
 * - Appointment Confirmation (`CONFIRM`)
 * - Appointment Submitted (`SUBMITTED` — stops booking flow completely!)
 * - Doctor Review Requested (`DOCTOR_REVIEW`)
 */
export function processIncomingMessage(store: DemoStore, text: string): DemoStore {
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

  const reply = (
    body: string,
    options?: string[],
    tag?: string,
    senderType: 'AI' | 'DOCTOR' | 'SYSTEM' = 'SYSTEM'
  ) => {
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
          senderType,
        },
      ],
    };
  };

  const lower = trimmed.toLowerCase();

  // Universal welcome: ANY initial message (Hi, Hello, Hey, Good morning, random text, punctuation)
  // triggers the exact same welcome message & 4 quick-reply options — only once per new session
  // or when the user explicitly taps Main Menu / types "menu".
  const isQuickReply =
    lower === '1' ||
    lower === '2' ||
    lower === '3' ||
    lower === '4' ||
    lower.includes('book an appointment') ||
    lower.includes('explore dental treatments') ||
    lower.includes('clinic timings') ||
    lower.includes('talk to our team') ||
    lower.includes('book another') ||
    lower.includes('new appointment');

  if ((!next.welcomeSent && !isQuickReply) || lower === 'menu' || lower === 'main menu' || lower === 'restart') {
    next.welcomeSent = true;
    next.bookingFlow = { step: 'IDLE' };
    reply(WELCOME_TEXT, WELCOME_OPTIONS, 'Universal Welcome', 'SYSTEM');
    return next;
  }

  // Handle already-submitted state so booking questions NEVER repeat
  if (next.bookingFlow.step === 'SUBMITTED') {
    const wantsNewBooking =
      lower.includes('book another') ||
      lower.includes('new appointment') ||
      lower === 'book an appointment' ||
      lower === '1';

    if (!wantsNewBooking) {
      if (/^(ok|okay|thanks|thank you|yes|great|done|got it|cool|bye)\b/.test(lower)) {
        reply(
          'You’re welcome! Your appointment request is already submitted and pending review by our clinic team. Feel free to ask any dental question or tap Main Menu anytime.',
          ['Main Menu'],
          'Appointment Submitted',
          'SYSTEM'
        );
        return next;
      }
      // Fall through to general AI / escalation routing without restarting booking
      next.bookingFlow = { step: 'IDLE' };
    }
  }

  // Appointment Collection (simplified 5-step flow)
  if (next.bookingFlow.step === 'ASK_NAME') {
    next.bookingFlow = { step: 'ASK_PHONE', name: trimmed };
    reply(
      `Thanks, ${trimmed}! What is your WhatsApp / mobile number?`,
      undefined,
      'Appointment Collection',
      'SYSTEM'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_PHONE') {
    const { name } = next.bookingFlow;
    next.bookingFlow = { step: 'ASK_DATE', name, phone: trimmed };
    reply(
      'What is your preferred appointment date? (e.g. Tomorrow or YYYY-MM-DD)',
      undefined,
      'Appointment Collection',
      'SYSTEM'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_DATE') {
    const { name, phone } = next.bookingFlow;
    const normalizedDate =
      lower === 'tomorrow'
        ? new Date(Date.now() + 86400000).toISOString().slice(0, 10)
        : trimmed;
    next.bookingFlow = { step: 'ASK_TIME', name, phone, date: normalizedDate };
    reply(
      `What time works best on ${normalizedDate}?`,
      ['10:00 AM', '11:30 AM', '02:30 PM', '05:00 PM'],
      'Appointment Collection',
      'SYSTEM'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_TIME') {
    const { name, phone, date } = next.bookingFlow;
    next.bookingFlow = { step: 'ASK_REASON', name, phone, date, time: trimmed };
    reply(
      'Briefly, what is the reason for your visit?',
      ['General Checkup', 'Tooth Pain / Sensitivity', 'Cleaning', 'Follow-up Visit'],
      'Appointment Collection',
      'SYSTEM'
    );
    return next;
  }

  if (next.bookingFlow.step === 'ASK_REASON') {
    const { name, phone, date, time } = next.bookingFlow;
    next.bookingFlow = { step: 'CONFIRM', name, phone, date, time, reason: trimmed };
    reply(
      `Please confirm your appointment details:\n• Patient: ${name}\n• Mobile: ${phone}\n• Date: ${date}\n• Time: ${time}\n• Reason: ${trimmed}`,
      ['Confirm', 'Cancel Booking'],
      'Appointment Confirmation',
      'SYSTEM'
    );
    return next;
  }

  if (next.bookingFlow.step === 'CONFIRM') {
    if (lower.includes('cancel') || lower === 'no') {
      next.bookingFlow = { step: 'IDLE' };
      reply(
        'Your booking request was cancelled. Let us know if you need anything else.',
        ['Main Menu'],
        'Booking Cancelled',
        'SYSTEM'
      );
      return next;
    }

    if (lower.includes('confirm') || lower === 'yes' || lower === 'ok') {
      const { name, phone, date, time, reason } = next.bookingFlow;
      const normPhone = normalizePhone(phone);

      // Link repeat bookings to existing patient by mobile number (no duplicates!)
      const existingPatient = next.patients.find(
        (p) => normPhone && normalizePhone(p.phone) === normPhone
      );
      const patientId = existingPatient ? existingPatient.id : uid('pat');
      const patientStatus: 'NEW' | 'EXISTING' = existingPatient ? 'EXISTING' : 'NEW';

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

      const appointmentId = uid('apt');
      const newApt: DemoAppointment = {
        id: appointmentId,
        patientId,
        patientName: existingPatient ? existingPatient.fullName : name,
        patientPhone: existingPatient ? existingPatient.phone : phone,
        preferredDate: date,
        preferredTime: time,
        reason,
        patientStatus,
        treatmentCategory: reason,
        status: 'REQUESTED',
        source: 'whatsapp_simulator',
        createdAt: nowIso(),
      };

      next.appointments = [newApt, ...next.appointments];
      next.notifications = [
        {
          id: uid('notif'),
          title: `New appointment request — ${newApt.patientName}`,
          message: `${date} at ${time} (${reason}). Pending review.`,
          isRead: false,
          createdAt: nowIso(),
        },
        ...next.notifications,
      ];

      // Explicitly STOP the booking flow
      next.bookingFlow = { step: 'SUBMITTED', appointmentId };

      reply(
        'Your appointment request has been submitted successfully!\n\nOur clinic team will review your request and confirm your appointment shortly.\n\nThank you for choosing SHINE ARK Dental Clinic.',
        ['Main Menu'],
        `Appointment Submitted • ${appointmentId}`,
        'SYSTEM'
      );
      return next;
    }

    reply('Please tap "Confirm" (or reply "Yes") to submit, or "Cancel Booking".', ['Confirm', 'Cancel Booking'], 'Appointment Confirmation', 'SYSTEM');
    return next;
  }

  // Interactive menu options
  if (lower === '1' || lower.includes('book an appointment') || lower.includes('book another') || lower.includes('new appointment')) {
    next.welcomeSent = true;
    next.bookingFlow = { step: 'ASK_NAME' };
    reply(
      "Great! Let's request your appointment.\nWhat is the patient's full name?",
      undefined,
      'Appointment Collection',
      'SYSTEM'
    );
    return next;
  }

  if (lower === '2' || lower.includes('explore dental treatments')) {
    next.welcomeSent = true;
    reply(
      'Available Dental Treatments at SHINE ARK Dental Clinic:\n• General Checkups & Scaling\n• Tooth-Colored Fillings & Root Canal\n• Dental Implants & Crowns\n• Wisdom Tooth Extraction\n• Braces & Clear Aligners\n\nWould you like to book a consultation with Dr. Jeba Alan?',
      ['Book an Appointment', 'Main Menu'],
      'Dental Treatments',
      'SYSTEM'
    );
    return next;
  }

  if (lower === '3' || lower.includes('clinic timings') || lower.includes('location')) {
    next.welcomeSent = true;
    reply(
      'SHINE ARK Dental Clinic — Timings & Location:\n• Mon – Sat: 9:30 AM – 8:00 PM\n• Sunday: By Prior Appointment\n• Doctor: Dr. Jeba Alan\n• Note: Update exact street address in Clinic Settings before going live.',
      ['Book an Appointment', 'Talk to Our Team', 'Main Menu'],
      'Timings & Location',
      'SYSTEM'
    );
    return next;
  }

  if (lower === '4' || lower.includes('talk to our team')) {
    next.welcomeSent = true;
    const demoPatient = next.patients[0] || {
      id: 'pat_demo',
      fullName: 'Walk-in Demo Patient',
      phone: '+91 98765 00000',
    };
    const esc = createEscalationRecord({
      patientId: demoPatient.id,
      patientName: demoPatient.fullName,
      patientPhone: demoPatient.phone,
      originalQuestion: 'Requested to talk to the SHINE ARK Dental Clinic team.',
      reason: 'Staff handover requested via quick reply.',
      conversationSnapshot: next.messages,
    });
    next.escalations = [esc, ...next.escalations];
    next.notifications = [
      createDoctorEscalationNotification(demoPatient.fullName, 'Staff handover requested via WhatsApp.', false),
      ...next.notifications,
    ];
    next.bookingFlow = { step: 'DOCTOR_REVIEW' };
    reply(
      'Of course! Our SHINE ARK Dental Clinic team has been notified and will connect with you shortly.',
      ['Main Menu'],
      'Staff Handover',
      'SYSTEM'
    );
    return next;
  }

  // Smart Intent Routing for free-text messages
  next.welcomeSent = true;
  const intentResult = classifyIntent(trimmed);
  const demoPatient = next.patients[0] || {
    id: 'pat_demo',
    fullName: 'Walk-in Demo Patient',
    phone: '+91 98765 00000',
  };

  if (intentResult.intent === 'EMERGENCY_CONCERN') {
    const esc = createEscalationRecord({
      patientId: demoPatient.id,
      patientName: demoPatient.fullName,
      patientPhone: demoPatient.phone,
      originalQuestion: trimmed,
      reason: intentResult.reason,
      conversationSnapshot: next.messages,
    });
    next.escalations = [esc, ...next.escalations];
    next.notifications = [
      createDoctorEscalationNotification(demoPatient.fullName, intentResult.reason, true),
      ...next.notifications,
    ];
    next.bookingFlow = { step: 'DOCTOR_REVIEW' };
    reply(
      'If you are experiencing a severe or urgent dental emergency, please seek immediate medical attention or contact SHINE ARK Dental Clinic right away.\n\nYour message has been flagged as URGENT for Dr. Jeba Alan.',
      ['Main Menu'],
      'URGENT Escalation → Dr. Jeba Alan',
      'SYSTEM'
    );
    return next;
  }

  if (
    intentResult.intent === 'DOCTOR_CONSULTATION_REQUEST' ||
    intentResult.intent === 'COMPLEX_MEDICAL_QUESTION'
  ) {
    const esc = createEscalationRecord({
      patientId: demoPatient.id,
      patientName: demoPatient.fullName,
      patientPhone: demoPatient.phone,
      originalQuestion: trimmed,
      reason: intentResult.reason,
      conversationSnapshot: next.messages,
    });
    next.escalations = [esc, ...next.escalations];
    next.notifications = [
      createDoctorEscalationNotification(demoPatient.fullName, intentResult.reason, false),
      ...next.notifications,
    ];
    next.bookingFlow = { step: 'DOCTOR_REVIEW' };
    reply(DOCTOR_ESCALATION_ACK, ['Main Menu'], 'Doctor Review Requested', 'SYSTEM');
    return next;
  }

  // Lookup safe dental answer; if unknown, escalate to Doctor Review without guessing
  const lookup = lookupDentalAnswer(trimmed, intentResult.language);
  if (!lookup.answered) {
    const esc = createEscalationRecord({
      patientId: demoPatient.id,
      patientName: demoPatient.fullName,
      patientPhone: demoPatient.phone,
      originalQuestion: trimmed,
      reason: 'Question outside AI knowledge base — forwarded for doctor review.',
      conversationSnapshot: next.messages,
    });
    next.escalations = [esc, ...next.escalations];
    next.notifications = [
      createDoctorEscalationNotification(
        demoPatient.fullName,
        'Unanswered dental query forwarded to Dr. Jeba Alan.',
        false
      ),
      ...next.notifications,
    ];
    next.bookingFlow = { step: 'DOCTOR_REVIEW' };
    reply(
      'Thank you for your question. Our doctor will review this and get back to you shortly.',
      ['Main Menu'],
      'Doctor Review Requested',
      'SYSTEM'
    );
    return next;
  }

  reply(
    lookup.text,
    ['Main Menu'],
    intentResult.language === 'ta'
      ? 'AI Dental Assistant • Tamil (MOCK AI)'
      : 'AI Dental Assistant (MOCK AI)',
    'AI'
  );
  return next;
}
