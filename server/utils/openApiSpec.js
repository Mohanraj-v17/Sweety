const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Sweety – Blood Glucose Tracker API',
    version: '1.0.0',
    description:
      'REST API for diabetes patients and assigned doctors: JWT auth, glucose logs with daily slot constraints, Redis-cached clinical reports, BullMQ daily reminders, note-correlation analytics, and Sweety AI Q&A.',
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
    schemas: {
      ReadingInput: {
        type: 'object',
        required: ['date', 'slot', 'value'],
        properties: {
          date: { type: 'string', example: '2026-12-25' },
          slot: {
            type: 'string',
            enum: ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'],
          },
          value: { type: 'integer', minimum: 40, maximum: 600, example: 118 },
          note: { type: 'string', maxLength: 160, example: 'Oatmeal + 15m walk' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'API & cache backend health check',
        security: [],
        responses: { 200: { description: 'Healthy' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register PATIENT or DOCTOR account',
        security: [],
        responses: { 201: { description: 'Account created with JWT' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate user and issue JWT',
        security: [],
        responses: { 200: { description: 'Authenticated' } },
      },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated profile', responses: { 200: { description: 'User profile' } } },
      put: { summary: 'Update profile or assigned doctorId', responses: { 200: { description: 'Profile updated' } } },
    },
    '/readings': {
      get: {
        summary: 'List authenticated user readings (supports date, slot, pagination)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', example: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', example: 20 } },
          { name: 'slot', in: 'query', schema: { type: 'string' } },
          { name: 'date', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Paginated readings' } },
      },
      post: {
        summary: 'Record glucose reading (max 4/day, 1 per slot/day)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ReadingInput' } } },
        },
        responses: { 201: { description: 'Reading created' }, 409: { description: 'Duplicate slot' } },
      },
    },
    '/readings/import': {
      post: {
        summary: 'Bulk import CSV/batch glucose readings (deduplicated per day & slot)',
        responses: { 200: { description: 'Import summary { importedCount, skippedCount }' } },
      },
    },
    '/readings/{id}': {
      put: { summary: 'Update reading', responses: { 200: { description: 'Updated' } } },
      delete: { summary: 'Delete reading', responses: { 200: { description: 'Deleted' } } },
    },
    '/reports/daily': {
      get: { summary: 'Daily report (cached in Redis)', responses: { 200: { description: 'Daily metrics' } } },
    },
    '/reports/month-to-date': {
      get: { summary: 'Month-to-Date report (cached in Redis)', responses: { 200: { description: 'MTD metrics' } } },
    },
    '/reports/monthly': {
      get: { summary: 'Previous calendar month report (cached in Redis)', responses: { 200: { description: 'Monthly metrics' } } },
    },
    '/reports/insights': {
      get: { summary: '30-day Est. A1C, Time-in-Range, & note correlations', responses: { 200: { description: 'Clinical insights' } } },
    },
    '/ai/parse-reading': {
      post: { summary: 'Parse plain-English reading text into structured fields', responses: { 200: { description: 'Parsed reading' } } },
    },
    '/ai/ask': {
      post: { summary: 'Conversational Q&A grounded in 30-day glucose data + history', responses: { 200: { description: 'Clinical answer' } } },
    },
    '/doctor/patients': {
      get: { summary: 'List assigned patients (DOCTOR only)', responses: { 200: { description: 'Assigned cohort' } } },
    },
    '/doctor/patients/{patientId}/notes': {
      post: { summary: 'Post clinical care recommendation to patient (DOCTOR only)', responses: { 201: { description: 'Care note saved' } } },
    },
    '/doctor/patients/{patientId}/targets': {
      put: { summary: 'Customize fasting & post-meal target bounds (DOCTOR only)', responses: { 200: { description: 'Targets updated' } } },
    },
    '/doctor/reminders/run': {
      post: { summary: 'Trigger BullMQ daily reminder scan', responses: { 200: { description: 'Scan result' } } },
    },
  },
};

module.exports = openApiSpec;
