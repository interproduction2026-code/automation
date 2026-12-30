import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { AppointmentStatus, FollowUpStepStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/stats', async (_req, res, next) => {
  try {
    const now = new Date();
    const [
      patientCount,
      upcomingAppointments,
      pendingApprovals,
      pendingFollowUps,
      totalMessages,
      unreadAlerts,
      recentNotifications,
      recentAppointments,
    ] = await Promise.all([
      prisma.patient.count(),
      prisma.appointment.count({
        where: {
          status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.APPROVED, AppointmentStatus.RESCHEDULED] },
          preferredDate: { gte: new Date(now.setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.appointment.count({ where: { status: AppointmentStatus.REQUESTED } }),
      prisma.followUpStep.count({ where: { status: FollowUpStepStatus.PENDING } }),
      prisma.message.count(),
      prisma.notificationLog.count({ where: { isRead: false } }),
      prisma.notificationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.appointment.findMany({
        include: { patient: { select: { id: true, fullName: true, phone: true } } },
        orderBy: { preferredDate: 'asc' },
        take: 5,
      }),
    ]);

    res.json({
      counts: {
        patientCount,
        upcomingAppointments,
        pendingApprovals,
        pendingFollowUps,
        totalMessages,
        unreadAlerts,
      },
      recentNotifications,
      recentAppointments,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
