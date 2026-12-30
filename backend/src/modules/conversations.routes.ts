import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { MessageDirection, MessageStatus, MessageType } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res, next) => {
  try {
    const conversations = await prisma.conversation.findMany({
      include: {
        patient: { select: { id: true, fullName: true, phone: true, whatsappOptIn: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(conversations);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/messages', async (req, res, next) => {
  try {
    const messages = await prisma.message.findMany({
      where: { conversationId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/messages', async (req, res, next) => {
  try {
    const { body } = z.object({ body: z.string().min(1) }).parse(req.body);
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { patient: true },
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        type: MessageType.TEXT,
        body,
        status: MessageStatus.SENT,
        isSimulated: true,
        sentAt: new Date(),
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { unreadCount: 0, updatedAt: new Date() },
    });

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
});

export default router;
