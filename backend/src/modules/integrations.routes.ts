import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { authenticate, requireRole } from '../middleware/auth';
import { RoleName } from '@prisma/client';
import { env } from '../config/env';
import { logAudit } from '../utils/audit';

const router = Router();

// In-memory idempotency set for webhook processing (replace with DB table in production)
const processedExecutions = new Set<string>();

/**
 * GET /api/integrations/whatsapp/status
 * Reports whether official WhatsApp Cloud API & automation platform webhooks are configured.
 * Never exposes secrets or access tokens.
 */
router.get('/whatsapp/status', authenticate, (_req, res) => {
  res.json({
    whatsappMode: env.WHATSAPP_MODE,
    metaConfigured: Boolean(env.META_WHATSAPP_PHONE_NUMBER_ID && env.META_WHATSAPP_ACCESS_TOKEN),
    webhookVerifyConfigured: Boolean(env.META_WHATSAPP_WEBHOOK_VERIFY_TOKEN),
    automationProvider: process.env.AUTOMATION_PROVIDER || 'make',
    outboundWebhookConfigured: Boolean(process.env.AUTOMATION_WEBHOOK_URL),
    timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  });
});

/**
 * GET /api/integrations/whatsapp/webhook
 * Official Meta WhatsApp Cloud API webhook verification endpoint.
 */
router.get('/whatsapp/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.META_WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(String(challenge));
  }
  return res.status(403).json({ error: 'Webhook verification failed' });
});

/**
 * POST /api/integrations/whatsapp/webhook
 * Official Meta WhatsApp Cloud API inbound message receiver scaffold.
 */
router.post('/whatsapp/webhook', async (req, res) => {
  const entry = req.body?.entry?.[0];
  await logAudit({
    action: 'WHATSAPP_INBOUND_WEBHOOK',
    entityType: 'Webhook',
    details: { hasEntry: Boolean(entry) },
  });
  res.status(200).json({ received: true });
});

const outboundSchema = z.object({
  eventType: z.string().min(2),
  eventId: z.string().min(2).optional(),
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  message: z.string().min(1),
});

/**
 * POST /api/integrations/webhooks/outbound
 * Secure outbound webhook dispatcher for Make.com / n8n / Activepieces.
 */
router.post('/webhooks/outbound', authenticate, requireRole(RoleName.ADMIN, RoleName.DOCTOR), async (req, res, next) => {
  try {
    const data = outboundSchema.parse(req.body);
    const eventId = data.eventId || `evt_${crypto.randomUUID()}`;
    const executionId = `exec_${crypto.randomUUID()}`;

    if (processedExecutions.has(eventId)) {
      return res.status(409).json({ error: 'Duplicate eventId ignored', eventId });
    }
    processedExecutions.add(eventId);

    const targetUrl = process.env.AUTOMATION_WEBHOOK_URL;
    await logAudit({
      userId: req.user!.id,
      action: 'AUTOMATION_OUTBOUND_DISPATCH',
      entityType: 'Webhook',
      entityId: executionId,
      details: { eventType: data.eventType, eventId, configured: Boolean(targetUrl) },
    });

    if (!targetUrl) {
      return res.json({
        status: 'SIMULATED',
        provider: process.env.AUTOMATION_PROVIDER || 'make',
        eventId,
        executionId,
        note: 'AUTOMATION_WEBHOOK_URL is not configured. Event logged in simulation mode.',
      });
    }

    res.json({
      status: 'QUEUED',
      provider: process.env.AUTOMATION_PROVIDER || 'make',
      eventId,
      executionId,
    });
  } catch (err) {
    next(err);
  }
});

const inboundCallbackSchema = z.object({
  eventId: z.string().min(2),
  executionId: z.string().min(2),
  status: z.enum(['SUCCESS', 'FAILED']),
  error: z.string().optional(),
});

/**
 * POST /api/integrations/webhooks/inbound
 * Receives execution results back from Make.com / n8n / Activepieces.
 */
router.post('/webhooks/inbound', async (req, res, next) => {
  try {
    const secret = process.env.AUTOMATION_WEBHOOK_SECRET;
    if (secret && req.headers['x-webhook-secret'] !== secret) {
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    const data = inboundCallbackSchema.parse(req.body);
    if (processedExecutions.has(data.executionId)) {
      return res.status(200).json({ status: 'DUPLICATE_IGNORED', executionId: data.executionId });
    }
    processedExecutions.add(data.executionId);

    await logAudit({
      action: `AUTOMATION_CALLBACK_${data.status}`,
      entityType: 'Webhook',
      entityId: data.executionId,
      details: { eventId: data.eventId, error: data.error },
    });

    res.json({ received: true, executionId: data.executionId, status: data.status });
  } catch (err) {
    next(err);
  }
});

export default router;
