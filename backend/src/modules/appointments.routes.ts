import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { logAudit } from '../utils/audit';
import { AppointmentStatus, NotificationSeverity } from '@prisma/client';

const router = Router();
router.use(authenticate);

const createAppointmentSchema = z.object({
  patientId: z.string().min(1),
  preferredDate: z.string().min(1),
  preferredTime: z.string().min(1),
  reason: z.string().optional(),
  isNewPatient: z.boolean().default(true),
  staffNotes: z.string().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? (req.query.status as AppointmentStatus) : undefined;
    const appointments = await prisma.appointment.findMany({
      where: status ? { status } : undefined,
      include: {
        patient: { select: { id: true, fullName: true, phone: true, status: true } },
        approvedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ preferredDate: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createAppointmentSchema.parse(req.body);
    const appointment = await prisma.appointment.create({
      data: {
        patientId: data.patientId,
        preferredDate: new Date(data.preferredDate),
        preferredTime: data.preferredTime,
        reason: data.reason,
        isNewPatient: data.isNewPatient,
        staffNotes: data.staffNotes,
        status: AppointmentStatus.REQUESTED,
        source: 'dashboard',
      },
      include: { patient: true },
    });

    await prisma.notificationLog.create({
      data: {
        patientId: appointment.patientId,
        title: 'Appointment request created',
        message: `${appointment.patient.fullName} requested ${data.preferredTime}. Awaiting staff approval.`,
        severity: NotificationSeverity.INFO,
        category: 'appointment',
      },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'APPOINTMENT_CREATED',
      entityType: 'Appointment',
      entityId: appointment.id,
    });

    res.status(201).json(appointment);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/approve', async (req, res, next) => {
  try {
    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data: {
        status: AppointmentStatus.APPROVED,
        approvedById: req.user!.id,
        confirmedAt: new Date(),
      },
      include: { patient: true },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'APPOINTMENT_APPROVED',
      entityType: 'Appointment',
      entityId: appointment.id,
    });

    res.json(appointment);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/complete', async (req, res, next) => {
  try {
    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data: {
        status: AppointmentStatus.COMPLETED,
        completedAt: new Date(),
        thankYouSentAt: new Date(),
      },
      include: { patient: true },
    });

    await prisma.notificationLog.create({
      data: {
        patientId: appointment.patientId,
        title: 'Visit completed',
        message: `Visit marked completed for ${appointment.patient.fullName}. Thank-you workflow queued.`,
        severity: NotificationSeverity.INFO,
        category: 'post_visit',
      },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'APPOINTMENT_COMPLETED',
      entityType: 'Appointment',
      entityId: appointment.id,
    });

    res.json(appointment);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status: AppointmentStatus.CANCELLED },
    });
    res.json(appointment);
  } catch (err) {
    next(err);
  }
});

export default router;
