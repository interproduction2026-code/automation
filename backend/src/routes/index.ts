import { Router } from 'express';
import authRoutes from '../modules/auth.routes';
import dashboardRoutes from '../modules/dashboard.routes';
import patientsRoutes from '../modules/patients.routes';
import appointmentsRoutes from '../modules/appointments.routes';
import treatmentsRoutes from '../modules/treatments.routes';
import followupsRoutes from '../modules/followups.routes';
import conversationsRoutes from '../modules/conversations.routes';
import templatesRoutes from '../modules/templates.routes';
import automationRoutes from '../modules/automation.routes';
import notificationsRoutes from '../modules/notifications.routes';
import integrationsRoutes from '../modules/integrations.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'synark-clinic-automation-api',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/patients', patientsRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/treatments', treatmentsRoutes);
router.use('/follow-ups', followupsRoutes);
router.use('/conversations', conversationsRoutes);
router.use('/templates', templatesRoutes);
router.use('/automation-rules', automationRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/integrations', integrationsRoutes);

export default router;
