import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { logAudit } from '../utils/audit';
import { PatientStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

const patientSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal('')),
  gender: z.string().optional(),
  status: z.nativeEnum(PatientStatus).optional(),
  whatsappOptIn: z.boolean().optional(),
  medicalNotes: z.string().optional(),
  allergies: z.string().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const patients = await prisma.patient.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        _count: { select: { appointments: true, treatmentRecords: true, followUpSchedules: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(patients);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.params.id },
      include: {
        appointments: { orderBy: { preferredDate: 'desc' } },
        treatmentRecords: { orderBy: { performedAt: 'desc' } },
        followUpSchedules: { include: { steps: { orderBy: { sequenceOrder: 'asc' } } } },
        conversations: true,
      },
    });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = patientSchema.parse(req.body);
    const patient = await prisma.patient.create({
      data: {
        fullName: data.fullName,
        phone: data.phone,
        email: data.email || null,
        gender: data.gender,
        status: data.status ?? PatientStatus.NEW,
        whatsappOptIn: data.whatsappOptIn ?? true,
        medicalNotes: data.medicalNotes,
        allergies: data.allergies,
      },
    });
    await logAudit({
      userId: req.user!.id,
      action: 'PATIENT_CREATED',
      entityType: 'Patient',
      entityId: patient.id,
    });
    res.status(201).json(patient);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const data = patientSchema.partial().parse(req.body);
    const patient = await prisma.patient.update({
      where: { id: req.params.id },
      data: {
        ...data,
        email: data.email === '' ? null : data.email,
        optedOutAt: data.whatsappOptIn === false ? new Date() : undefined,
      },
    });
    await logAudit({
      userId: req.user!.id,
      action: 'PATIENT_UPDATED',
      entityType: 'Patient',
      entityId: patient.id,
    });
    res.json(patient);
  } catch (err) {
    next(err);
  }
});

export default router;
