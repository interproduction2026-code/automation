import { PrismaClient, RoleName, TemplateCategory, TemplateStatus, AutomationTrigger, AppointmentStatus, TreatmentType, FollowUpStatus, FollowUpStepStatus, NotificationSeverity } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Synark Dental Clinic database...');

  // 1. Roles
  const adminRole = await prisma.role.upsert({
    where: { name: RoleName.ADMIN },
    update: {},
    create: { name: RoleName.ADMIN, description: 'Full clinic system administrator' },
  });

  const doctorRole = await prisma.role.upsert({
    where: { name: RoleName.DOCTOR },
    update: {},
    create: { name: RoleName.DOCTOR, description: 'Dentist / clinician with patient & treatment access' },
  });

  const staffRole = await prisma.role.upsert({
    where: { name: RoleName.STAFF },
    update: {},
    create: { name: RoleName.STAFF, description: 'Front desk & WhatsApp automation operator' },
  });

  // 2. Users
  const defaultPassword = await bcrypt.hash('Synark@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@synarkdental.com' },
    update: {},
    create: {
      name: 'Dr. Aarav Mehta',
      email: 'admin@synarkdental.com',
      passwordHash: defaultPassword,
      roleId: adminRole.id,
    },
  });

  const doctor = await prisma.user.upsert({
    where: { email: 'doctor@synarkdental.com' },
    update: {},
    create: {
      name: 'Dr. Priya Nair',
      email: 'doctor@synarkdental.com',
      passwordHash: defaultPassword,
      roleId: doctorRole.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'staff@synarkdental.com' },
    update: {},
    create: {
      name: 'Kavya Sharma',
      email: 'staff@synarkdental.com',
      passwordHash: defaultPassword,
      roleId: staffRole.id,
    },
  });

  // 3. Message Templates
  const templates = [
    {
      name: 'welcome_menu',
      category: TemplateCategory.WELCOME,
      bodyText:
        'Hello! 👋 Welcome to Synark Dental Clinic.\n\nThank you for contacting us. How can we help you today?',
      footerText: 'Reply with an option or number (1-4).',
      buttonsJson: [
        { id: '1', title: 'Book an Appointment' },
        { id: '2', title: 'Existing Appointment' },
        { id: '3', title: 'Treatment & Dental Queries' },
        { id: '4', title: 'Post-Treatment Care' },
      ],
      status: TemplateStatus.APPROVED,
    },
    {
      name: 'appointment_acknowledged',
      category: TemplateCategory.APPOINTMENT,
      bodyText:
        'Thank you, {{1}}! We have received your appointment request for {{2}} at {{3}}. Our front desk will review and confirm shortly.',
      status: TemplateStatus.APPROVED,
    },
    {
      name: 'appointment_confirmed',
      category: TemplateCategory.APPOINTMENT,
      bodyText:
        'Good news, {{1}}! Your appointment at Synark Dental Clinic is confirmed for {{2}} at {{3}}. Please arrive 10 minutes early.',
      status: TemplateStatus.APPROVED,
    },
    {
      name: 'post_visit_thank_you',
      category: TemplateCategory.POST_VISIT,
      bodyText:
        'Thank you for visiting Synark Dental Clinic today, {{1}}! We hope you had a comfortable experience. Reply anytime if you need assistance.',
      status: TemplateStatus.APPROVED,
    },
    {
      name: 'post_surgery_week1',
      category: TemplateCategory.POST_SURGERY,
      bodyText:
        'Hi {{1}}, this is your Week 1 recovery check-in from Synark Dental Clinic. Are you experiencing any discomfort? Please reply so our team can review.',
      status: TemplateStatus.APPROVED,
    },
  ];

  for (const tpl of templates) {
    await prisma.messageTemplate.upsert({
      where: { name: tpl.name },
      update: {},
      create: tpl,
    });
  }

  // 4. Automation Rules
  const rules = [
    {
      name: 'Welcome Menu Auto-Reply',
      description: 'Send the Synark welcome message with 4 interactive options on first incoming message.',
      trigger: AutomationTrigger.INCOMING_MESSAGE,
      isActive: true,
      delayMins: 0,
    },
    {
      name: 'Appointment Request Acknowledgement',
      description: 'Acknowledge WhatsApp appointment requests and notify front-desk staff for approval.',
      trigger: AutomationTrigger.APPOINTMENT_REQUESTED,
      isActive: true,
      delayMins: 0,
    },
    {
      name: 'Post-Visit Thank You',
      description: 'Send customizable thank-you message when staff marks a visit completed.',
      trigger: AutomationTrigger.VISIT_COMPLETED,
      isActive: true,
      delayMins: 15,
    },
    {
      name: 'Post-Surgery Follow-Up Scheduler',
      description: 'Trigger 4-week recovery, hygiene, progress, and reminder check-ins.',
      trigger: AutomationTrigger.SURGERY_REGISTERED,
      isActive: true,
      delayMins: 0,
    },
    {
      name: 'Discomfort Escalation Alert',
      description: 'Notify clinic staff when a patient reports discomfort or requests assistance.',
      trigger: AutomationTrigger.PATIENT_RESPONSE,
      isActive: true,
      delayMins: 0,
    },
  ];

  for (const rule of rules) {
    await prisma.automationRule.upsert({
      where: { name: rule.name },
      update: {},
      create: rule,
    });
  }

  // 5. Sample Patients
  const patient1 = await prisma.patient.upsert({
    where: { phone: '+919876543210' },
    update: {},
    create: {
      fullName: 'Rohan Kulkarni',
      phone: '+919876543210',
      email: 'rohan.k@example.com',
      gender: 'Male',
      status: 'EXISTING',
      medicalNotes: 'No known chronic conditions.',
      allergies: 'None reported',
    },
  });

  const patient2 = await prisma.patient.upsert({
    where: { phone: '+919876543211' },
    update: {},
    create: {
      fullName: 'Ananya Deshmukh',
      phone: '+919876543211',
      email: 'ananya.d@example.com',
      gender: 'Female',
      status: 'NEW',
      medicalNotes: 'Sensitivity in lower molar.',
    },
  });

  // 6. Sample Appointment (pending approval)
  const existingApt = await prisma.appointment.findFirst({ where: { patientId: patient2.id } });
  if (!existingApt) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await prisma.appointment.create({
      data: {
        patientId: patient2.id,
        preferredDate: tomorrow,
        preferredTime: '11:00 AM',
        reason: 'Consultation for molar sensitivity',
        isNewPatient: true,
        status: AppointmentStatus.REQUESTED,
        source: 'whatsapp',
      },
    });
  }

  // 7. Sample Surgery Record + 4-week Follow-Up Schedule
  const existingTreatment = await prisma.treatmentRecord.findFirst({ where: { patientId: patient1.id } });
  if (!existingTreatment) {
    const surgery = await prisma.treatmentRecord.create({
      data: {
        patientId: patient1.id,
        doctorId: doctor.id,
        type: TreatmentType.SURGERY,
        title: 'Lower Wisdom Tooth Extraction',
        description: 'Routine surgical extraction completed without complications.',
        isSurgery: true,
        toothArea: '#38 (Lower Left Third Molar)',
        careInstructions: 'Soft diet for 3 days, gentle rinsing after 24 hours, prescribed medication as directed.',
      },
    });

    const now = new Date();
    const week = (n: number) => new Date(now.getTime() + n * 7 * 24 * 60 * 60 * 1000);

    await prisma.followUpSchedule.create({
      data: {
        patientId: patient1.id,
        treatmentRecordId: surgery.id,
        title: '4-Week Post-Surgery Recovery Plan',
        description: 'Standard post-extraction check-in schedule.',
        status: FollowUpStatus.IN_PROGRESS,
        steps: {
          create: [
            {
              sequenceOrder: 1,
              label: 'Week 1: Recovery check-in',
              messagePrompt: 'Hi Rohan, how is your recovery after your procedure? Are you experiencing any discomfort?',
              scheduledFor: week(1),
              status: FollowUpStepStatus.PENDING,
            },
            {
              sequenceOrder: 2,
              label: 'Week 2: Dental hygiene check-in',
              messagePrompt: 'Hi Rohan, how are you managing your brushing and dental-care instructions this week?',
              scheduledFor: week(2),
              status: FollowUpStepStatus.PENDING,
            },
            {
              sequenceOrder: 3,
              label: 'Week 3: Progress check-in',
              messagePrompt: 'Hi Rohan, checking in on your Week 3 progress. Any questions or need assistance from our team?',
              scheduledFor: week(3),
              status: FollowUpStepStatus.PENDING,
            },
            {
              sequenceOrder: 4,
              label: 'Week 4: Prescribed appointment reminder',
              messagePrompt: 'Hi Rohan, this is a reminder to schedule your Week 4 follow-up visit at Synark Dental Clinic.',
              scheduledFor: week(4),
              status: FollowUpStepStatus.PENDING,
            },
          ],
        },
      },
    });
  }

  // 8. Sample Conversation
  const existingConv = await prisma.conversation.findFirst({ where: { patientId: patient2.id } });
  if (!existingConv) {
    await prisma.conversation.create({
      data: {
        patientId: patient2.id,
        state: 'AWAITING_STAFF',
        unreadCount: 1,
        lastCustomerMsgAt: new Date(),
        windowExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        messages: {
          create: [
            {
              direction: 'INBOUND',
              type: 'TEXT',
              body: 'Hi, I would like to book an appointment for tomorrow morning.',
              status: 'READ',
              isSimulated: true,
              sentAt: new Date(),
            },
            {
              direction: 'OUTBOUND',
              type: 'INTERACTIVE_BUTTONS',
              body: 'Hello! 👋 Welcome to Synark Dental Clinic.\n\nThank you for contacting us. How can we help you today?',
              metadata: {
                options: [
                  '1. Book an Appointment',
                  '2. Existing Appointment',
                  '3. Treatment & Dental Queries',
                  '4. Post-Treatment Care',
                ],
              },
              status: 'DELIVERED',
              isSimulated: true,
              sentAt: new Date(),
            },
          ],
        },
      },
    });
  }

  // 9. Sample Notification
  const notifCount = await prisma.notificationLog.count();
  if (notifCount === 0) {
    await prisma.notificationLog.create({
      data: {
        patientId: patient2.id,
        title: 'New appointment request',
        message: 'Ananya Deshmukh requested an appointment for tomorrow at 11:00 AM via WhatsApp.',
        severity: NotificationSeverity.WARNING,
        category: 'appointment',
      },
    });
  }

  console.log(`Seed complete. Admin user: ${admin.email}`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
