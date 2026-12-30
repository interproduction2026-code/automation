export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Synark Dental Clinic – WhatsApp Automation API',
    version: '1.0.0',
    description:
      'Standalone REST API for Synark Dental Clinic management and WhatsApp automation. Designed to be API-ready for future website integration.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Service health check',
        security: [],
        responses: { '200': { description: 'OK' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate staff user and receive JWT',
        security: [],
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get current authenticated user profile',
        responses: { '200': { description: 'User profile' } },
      },
    },
    '/dashboard/stats': {
      get: {
        summary: 'Dashboard KPI counts and recent activity',
        responses: { '200': { description: 'Dashboard metrics' } },
      },
    },
    '/patients': {
      get: { summary: 'List patients', responses: { '200': { description: 'Patient list' } } },
      post: { summary: 'Register a new patient', responses: { '201': { description: 'Patient created' } } },
    },
    '/appointments': {
      get: { summary: 'List appointments', responses: { '200': { description: 'Appointment list' } } },
      post: { summary: 'Create appointment request', responses: { '201': { description: 'Appointment created' } } },
    },
    '/appointments/{id}/approve': {
      patch: { summary: 'Approve appointment request', responses: { '200': { description: 'Approved' } } },
    },
    '/appointments/{id}/complete': {
      patch: { summary: 'Mark visit completed', responses: { '200': { description: 'Completed' } } },
    },
    '/treatments': {
      get: { summary: 'List treatment and surgery records', responses: { '200': { description: 'Records' } } },
      post: { summary: 'Create treatment or surgery record', responses: { '201': { description: 'Created' } } },
    },
    '/follow-ups': {
      get: { summary: 'List follow-up schedules', responses: { '200': { description: 'Schedules' } } },
      post: { summary: 'Create follow-up schedule with steps', responses: { '201': { description: 'Created' } } },
    },
    '/conversations': {
      get: { summary: 'List WhatsApp conversations', responses: { '200': { description: 'Conversations' } } },
    },
    '/templates': {
      get: { summary: 'List message templates', responses: { '200': { description: 'Templates' } } },
    },
    '/automation-rules': {
      get: { summary: 'List automation rules', responses: { '200': { description: 'Rules' } } },
    },
    '/notifications': {
      get: { summary: 'List staff notifications', responses: { '200': { description: 'Notifications' } } },
    },
  },
};
