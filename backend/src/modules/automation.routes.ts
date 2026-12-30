import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { logAudit } from '../utils/audit';
import { RoleName } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res, next) => {
  try {
    const rules = await prisma.automationRule.findMany({ orderBy: { name: 'asc' } });
    res.json(rules);
  } catch (err) {
    next(err);
  }
});

// Only Chief Doctor / Super Admin may modify automation rules
router.patch('/:id', requireRole(RoleName.ADMIN, RoleName.DOCTOR), async (req, res, next) => {
  try {
    const data = z
      .object({
        isActive: z.boolean().optional(),
        delayMins: z.number().int().min(0).optional(),
        description: z.string().optional(),
      })
      .parse(req.body);
    const rule = await prisma.automationRule.update({ where: { id: req.params.id }, data });
    await logAudit({
      userId: req.user!.id,
      action: 'AUTOMATION_RULE_UPDATED',
      entityType: 'AutomationRule',
      entityId: rule.id,
      details: data,
    });
    res.json(rule);
  } catch (err) {
    next(err);
  }
});

export default router;
