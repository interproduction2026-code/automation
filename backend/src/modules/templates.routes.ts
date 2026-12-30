import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { logAudit } from '../utils/audit';
import { RoleName, TemplateCategory, TemplateStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

const ALLOWED_PLACEHOLDERS = [
  'customer_name',
  'clinic_name',
  'appointment_date',
  'appointment_time',
  'doctor_name',
  'clinic_phone',
  '1',
  '2',
  '3',
];

function validatePlaceholders(text: string): string[] {
  const matches = text.match(/\{\{\s*([^}\s]+)\s*\}\}/g) || [];
  const invalid: string[] = [];
  for (const m of matches) {
    const key = m.replace(/\{\{|\}\}/g, '').trim();
    if (!ALLOWED_PLACEHOLDERS.includes(key)) invalid.push(key);
  }
  return invalid;
}

const templateSchema = z.object({
  name: z.string().min(2),
  category: z.nativeEnum(TemplateCategory),
  language: z.string().default('en'),
  headerText: z.string().optional(),
  bodyText: z.string().min(2),
  footerText: z.string().optional(),
  status: z.nativeEnum(TemplateStatus).optional(),
  isActive: z.boolean().optional(),
});

// All authenticated clinic staff may VIEW templates
router.get('/', async (_req, res, next) => {
  try {
    const templates = await prisma.messageTemplate.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(templates);
  } catch (err) {
    next(err);
  }
});

// Only Chief Doctor / Super Admin may CREATE, EDIT, or DELETE templates
router.post('/', requireRole(RoleName.ADMIN, RoleName.DOCTOR), async (req, res, next) => {
  try {
    const data = templateSchema.parse(req.body);
    const invalid = validatePlaceholders(data.bodyText);
    if (invalid.length > 0) {
      return res.status(400).json({ error: `Invalid placeholders: ${invalid.join(', ')}` });
    }
    const tpl = await prisma.messageTemplate.create({ data });
    await logAudit({ userId: req.user!.id, action: 'TEMPLATE_CREATED', entityType: 'MessageTemplate', entityId: tpl.id });
    res.status(201).json(tpl);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole(RoleName.ADMIN, RoleName.DOCTOR), async (req, res, next) => {
  try {
    const data = templateSchema.partial().parse(req.body);
    if (data.bodyText) {
      const invalid = validatePlaceholders(data.bodyText);
      if (invalid.length > 0) {
        return res.status(400).json({ error: `Invalid placeholders: ${invalid.join(', ')}` });
      }
    }
    const tpl = await prisma.messageTemplate.update({ where: { id: req.params.id }, data });
    await logAudit({ userId: req.user!.id, action: 'TEMPLATE_UPDATED', entityType: 'MessageTemplate', entityId: tpl.id });
    res.json(tpl);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole(RoleName.ADMIN, RoleName.DOCTOR), async (req, res, next) => {
  try {
    await prisma.messageTemplate.delete({ where: { id: req.params.id } });
    await logAudit({ userId: req.user!.id, action: 'TEMPLATE_DELETED', entityType: 'MessageTemplate', entityId: req.params.id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
