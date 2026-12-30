import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { logAudit } from '../utils/audit';
import { TreatmentType } from '@prisma/client';

const router = Router();
router.use(authenticate);

const treatmentSchema = z.object({
  patientId: z.string().min(1),
  appointmentId: z.string().optional(),
  type: z.nativeEnum(TreatmentType),
  title: z.string().min(2),
  description: z.string().optional(),
  isSurgery: z.boolean().default(false),
  toothArea: z.string().optional(),
  careInstructions: z.string().optional(),
});

router.get('/', async (_req, res, next) => {
  try {
    const records = await prisma.treatmentRecord.findMany({
      include: {
        patient: { select: { id: true, fullName: true, phone: true } },
        doctor: { select: { id: true, name: true } },
        _count: { select: { followUpSchedules: true } },
      },
      orderBy: { performedAt: 'desc' },
    });
    res.json(records);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = treatmentSchema.parse(req.body);
    const record = await prisma.treatmentRecord.create({
      data: {
        ...data,
        doctorId: req.user!.id,
      },
      include: { patient: true },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'TREATMENT_RECORDED',
      entityType: 'TreatmentRecord',
      entityId: record.id,
      details: { isSurgery: record.isSurgery, type: record.type },
    });

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

export default router;
