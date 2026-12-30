import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { FollowUpStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

const createScheduleSchema = z.object({
  patientId: z.string().min(1),
  treatmentRecordId: z.string().optional(),
  title: z.string().min(2),
  description: z.string().optional(),
  steps: z
    .array(
      z.object({
        sequenceOrder: z.number().int().positive(),
        label: z.string().min(2),
        messagePrompt: z.string().min(2),
        scheduledFor: z.string().min(1),
      })
    )
    .min(1),
});

router.get('/', async (_req, res, next) => {
  try {
    const schedules = await prisma.followUpSchedule.findMany({
      include: {
        patient: { select: { id: true, fullName: true, phone: true } },
        treatmentRecord: { select: { id: true, title: true, isSurgery: true } },
        steps: {
          orderBy: { sequenceOrder: 'asc' },
          include: { responses: { orderBy: { createdAt: 'desc' } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(schedules);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createScheduleSchema.parse(req.body);
    const schedule = await prisma.followUpSchedule.create({
      data: {
        patientId: data.patientId,
        treatmentRecordId: data.treatmentRecordId,
        title: data.title,
        description: data.description,
        steps: {
          create: data.steps.map((s) => ({
            sequenceOrder: s.sequenceOrder,
            label: s.label,
            messagePrompt: s.messagePrompt,
            scheduledFor: new Date(s.scheduledFor),
          })),
        },
      },
      include: { steps: { orderBy: { sequenceOrder: 'asc' } }, patient: true },
    });
    res.status(201).json(schedule);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.nativeEnum(FollowUpStatus) }).parse(req.body);
    const schedule = await prisma.followUpSchedule.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json(schedule);
  } catch (err) {
    next(err);
  }
});

export default router;
