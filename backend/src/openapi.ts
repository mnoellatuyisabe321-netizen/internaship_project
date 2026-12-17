const session = [{ sessionCookie: [] }, { bearerAuth: [] }];
const jsonBody = (schema: unknown, required = true) => ({ required, content: { 'application/json': { schema } } });
const ok = { description: 'Request completed successfully.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } }, additionalProperties: true } } } };
const errorSchema = { type: 'object', properties: { error: { type: 'string' }, message: { type: 'string' }, code: { type: 'string' } } };
const errorContent = { content: { 'application/json': { schema: errorSchema } } };
const invalid = { description: 'Invalid request body or route parameter.', ...errorContent };
const unauthorized = { description: 'Authentication is required or the token or session has expired.', ...errorContent };
const forbidden = { description: 'The signed-in account does not have access to this operation.', ...errorContent };
const notFound = { description: 'The requested record was not found.', ...errorContent };
const errorResponse = (description: string) => ({ description, content: { 'application/json': { schema: errorSchema } } });
const idParam = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }];
const body = (schema: unknown) => jsonBody(schema);
const listResponse = (key: string, item: unknown) => ({ type: 'object', properties: { [key]: { type: 'array', items: item } } });
const record = (properties: Record<string, unknown>) => ({ type: 'object', properties });
const string = { type: 'string' };
const requiredString = { type: 'string', minLength: 1 };

export const openApiSpec: Record<string, any> = {
  openapi: '3.0.3',
  info: {
    title: 'Find Internship API',
    version: '1.0.0',
    description: 'REST API for Find Internship. It covers authentication, public internship listings, student applications and documents, organisation workspaces, and administrator management. Authentication supports HTTP-only cookies for the web app and Bearer JWT tokens for API clients and Swagger UI. Company accounts must be activated by an administrator before sign-in; internship listings from active organisations publish immediately.',
  },
  servers: [{ url: '/api', description: 'This backend server' }],
  tags: [
    { name: 'Health' }, { name: 'Authentication' }, { name: 'Internships' },
    { name: 'Applications' }, { name: 'Organisation' }, { name: 'Administrator' },
  ],
  components: {
    securitySchemes: { sessionCookie: { type: 'apiKey', in: 'cookie', name: 'findinternship_session', description: 'Set automatically by POST /auth/login for the web app.' }, bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Paste the token returned by POST /auth/login.' } },
    schemas: {
      Error: errorSchema,
      User: record({ id: string, name: string, email: string, role: { type: 'string', enum: ['student', 'company', 'admin'] }, status: string, phone: { type: 'string', nullable: true }, industry: { type: 'string', nullable: true } }),
      Signup: { type: 'object', required: ['role', 'name', 'email', 'phone', 'password'], properties: { role: { type: 'string', enum: ['student', 'company'] }, name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, phone: { type: 'string', minLength: 7, maxLength: 30 }, password: { type: 'string', minLength: 8, maxLength: 72 }, industry: { type: 'string', maxLength: 100 } } },
      Login: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' }, remember: { type: 'boolean', default: true } } },
      StudentInput: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, phone: { type: 'string' }, password: { type: 'string', minLength: 8, maxLength: 72 }, skills: { type: 'array', items: string }, status: { type: 'string', enum: ['Active', 'Inactive', 'Pending', 'Rejected'] } } },
      StudentUpdate: { type: 'object', description: 'Partial update for an existing student. Include only fields to change. Password is optional, write-only, and only needed to reset it; it is never returned by GET.', properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, phone: { type: 'string' }, password: { type: 'string', minLength: 8, maxLength: 72, writeOnly: true, description: 'Optional. Set a new password only when resetting it.' }, skills: { type: 'array', items: string }, status: { type: 'string', enum: ['Active', 'Inactive', 'Pending', 'Rejected'] } }, example: { name: 'Existing student name', email: 'student@example.com', phone: '', skills: [], status: 'Active' } },
      StudentRecord: record({ id: string, name: string, email: string, phone: string, skills: { type: 'array', items: string }, registered: { type: 'string', format: 'date' }, status: { type: 'string', enum: ['Active', 'Inactive', 'Pending', 'Rejected'] } }),
      CompanyInput: record({ name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, phone: string, password: { type: 'string', minLength: 8, maxLength: 72 }, industry: string, verification: { type: 'string', enum: ['Pending', 'Verified', 'Rejected'] }, status: { type: 'string', enum: ['Active', 'Inactive', 'Pending', 'Rejected'] } }),
      InternshipInput: { type: 'object', required: ['title', 'category', 'location', 'deadline'], properties: { title: { type: 'string', minLength: 2, maxLength: 160 }, company: string, companyId: string, category: { type: 'string', minLength: 2, maxLength: 100 }, location: { type: 'string', minLength: 2, maxLength: 160 }, deadline: { type: 'string', format: 'date' }, description: { type: 'string', maxLength: 10000 }, status: { type: 'string', enum: ['Active', 'Pending', 'Rejected', 'Closed'] } } },
      CompanyInternshipInput: { type: 'object', required: ['title', 'category', 'location', 'deadline'], properties: { title: { type: 'string', minLength: 2, maxLength: 160 }, category: { type: 'string', minLength: 2, maxLength: 100 }, location: { type: 'string', minLength: 2, maxLength: 160 }, deadline: { type: 'string', format: 'date' }, description: { type: 'string', maxLength: 10000 } } },
      ApplicationStatus: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'] } } },
      CompanyApplicationStatus: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED'] } } },
      Application: record({ id: string, student: string, email: string, phone: string, internship: string, internshipId: string, company: string, date: { type: 'string', format: 'date' }, status: { type: 'string', enum: ['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'] }, cv: record({ name: string, dataUrl: string }), letter: record({ name: string, dataUrl: string }) }),
      TaxonomyInput: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 2, maxLength: 100 } } },
      Settings: { type: 'object', required: ['emailAlerts', 'weeklySummary'], properties: { emailAlerts: { type: 'boolean' }, weeklySummary: { type: 'boolean' } } },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check backend health',
        responses: { 200: { description: 'API is running.', content: { 'application/json': { schema: record({ status: { type: 'string', example: 'ok' } }) } } } },
      },
    },
    '/auth/signup': { post: { tags: ['Authentication'], summary: 'Register a student or organisation', description: 'Student accounts are active immediately. Organisation accounts are created as Pending and cannot sign in until an administrator activates them.', requestBody: body({ $ref: '#/components/schemas/Signup' }), responses: { 201: ok, 400: errorResponse('Invalid signup details.'), 409: errorResponse('Email is already registered.') } } },
    '/auth/login': { post: { tags: ['Authentication'], summary: 'Sign in and receive a Bearer token', requestBody: body({ $ref: '#/components/schemas/Login' }), responses: { 200: { description: 'Signed in successfully. Also sets the session cookie; copy the returned token to Authorize for Bearer access.', content: { 'application/json': { schema: { type: 'object', required: ['message', 'token', 'user'], properties: { message: { type: 'string', example: 'Signed in successfully.' }, token: { type: 'string' }, user: { $ref: '#/components/schemas/User' } } } } } }, 400: invalid, 401: errorResponse('Email or password is incorrect.'), 403: errorResponse('Account is pending or inactive.') } } },
    '/auth/me': { get: { tags: ['Authentication'], summary: 'Get the current account', security: session, responses: { 200: ok, 401: errorResponse('Sign in first.') } } },
    '/auth/logout': { post: { tags: ['Authentication'], summary: 'Clear the current session', responses: { 200: ok } } },
    '/internships/stats': { get: { tags: ['Internships'], summary: 'Get live platform totals', responses: { 200: { description: 'Counts of active internships, active organisations, and active students.' } } } },
    '/internships': { get: { tags: ['Internships'], summary: 'List active public internships', responses: { 200: { description: 'Active listings from active organisations.' } } } },
    '/applications/mine': { get: { tags: ['Applications'], summary: 'List applications for the signed-in student', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } } },
    '/applications': { post: { tags: ['Applications'], summary: 'Apply for an internship', description: 'Student only. Submit multipart form data with internshipId, fullName, phone, cv, and letter. CV and letter accept PDF, DOC, or DOCX, up to 10 MB per file. Files are stored in Cloudinary.', security: session, requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['internshipId', 'fullName', 'phone', 'cv', 'letter'], properties: { internshipId: string, fullName: string, phone: string, cv: { type: 'string', format: 'binary' }, letter: { type: 'string', format: 'binary' } } } } } }, responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: errorResponse('Internship is not active or does not exist.'), 409: errorResponse('Student already applied.'), 503: errorResponse('Cloudinary storage is not configured.') } } },
    '/applications/{id}/documents/{kind}': { get: { tags: ['Applications'], summary: 'Download an application document', description: 'Returns a short-lived redirect to the private Cloudinary file. The applicant, their organisation, or an administrator may access it.', security: session, parameters: [...idParam, { name: 'kind', in: 'path', required: true, schema: { type: 'string', enum: ['cv', 'letter'] } }], responses: { 302: { description: 'Redirect to the signed document download.' }, 401: unauthorized, 403: forbidden, 404: notFound } } },
    '/company/internships': {
      get: { tags: ['Organisation'], summary: 'List the signed-in organisation internships', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
      post: { tags: ['Organisation'], summary: 'Publish an internship immediately', description: 'Active organisation only. The new listing is associated with the signed-in organisation and becomes public immediately.', security: session, requestBody: body({ $ref: '#/components/schemas/CompanyInternshipInput' }), responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden } },
    },
    '/company/internships/{id}': {
      patch: { tags: ['Organisation'], summary: 'Update an owned internship', security: session, parameters: idParam, requestBody: body({ $ref: '#/components/schemas/CompanyInternshipInput' }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
      delete: { tags: ['Organisation'], summary: 'Delete an owned internship', description: 'Permanently removes the listing, its applications, and uploaded application documents.', security: session, parameters: idParam, responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound } },
    },
    '/company/applications': { get: { tags: ['Organisation'], summary: 'List applications to the organisation internships', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } } },
    '/company/applications/{id}/status': { patch: { tags: ['Organisation'], summary: 'Review an applicant', security: session, parameters: idParam, requestBody: body({ $ref: '#/components/schemas/CompanyApplicationStatus' }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } } },
    '/admin/overview': { get: { tags: ['Administrator'], summary: 'Get dashboard totals and recent records', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } } },
    '/admin/students': {
      get: { tags: ['Administrator'], summary: 'List students', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
      post: { tags: ['Administrator'], summary: 'Create a student account', security: session, requestBody: body({ $ref: '#/components/schemas/StudentInput' }), responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden, 409: errorResponse('Email already exists.') } },
    },
    '/admin/students/by-email': {
      get: { tags: ['Administrator'], summary: 'Fetch an existing student by email', description: 'Use this to find the current student record before editing. The password is never returned.', security: session, parameters: [{ name: 'email', in: 'query', required: true, schema: { type: 'string', format: 'email' }, example: 'student@example.com' }], responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
      patch: { tags: ['Administrator'], summary: 'Update an existing student by current email', description: 'Updates the account matched by the email query parameter. This does not create an account. Send only fields to change; email in the JSON body may change the account email. Password is optional and write-only for password resets.', security: session, parameters: [{ name: 'email', in: 'query', required: true, schema: { type: 'string', format: 'email' }, example: 'student@example.com' }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StudentUpdate' }, example: { name: 'Updated student name', phone: '+250780000000', skills: ['Communication'], status: 'Active' } } } }, responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound, 409: errorResponse('Email already exists.') } },
      delete: { tags: ['Administrator'], summary: 'Delete an existing student by email', description: 'Permanently deletes the student account matched by this email address.', security: session, parameters: [{ name: 'email', in: 'query', required: true, schema: { type: 'string', format: 'email' }, example: 'student@example.com' }], responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
    },
    '/admin/students/{id}': {
      get: { tags: ['Administrator'], summary: 'Fetch a student by ID before editing', description: 'Returns the current editable student fields. Password is write-only and cannot be retrieved.', security: session, parameters: idParam, responses: { 200: { description: 'Current student data.', content: { 'application/json': { schema: { type: 'object', properties: { message: string, student: { $ref: '#/components/schemas/StudentRecord' } } } } } }, 401: unauthorized, 403: forbidden, 404: notFound } },
      patch: { tags: ['Administrator'], summary: 'Update an existing student (does not create an account)', description: 'Run GET /admin/students/{id} first to view the current record. This PATCH updates only fields included in the body. Do not send password unless you want to reset it. ID and registration date are read-only.', security: session, parameters: idParam, requestBody: { required: false, content: { 'application/json': { schema: { $ref: '#/components/schemas/StudentUpdate' }, example: { name: 'Existing student name', email: 'student@example.com', phone: '', skills: [], status: 'Active' } } } }, responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound, 409: errorResponse('Email already exists.') } },
      delete: { tags: ['Administrator'], summary: 'Delete a student', security: session, parameters: idParam, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
    },
    '/admin/companies': {
      get: { tags: ['Administrator'], summary: 'List organisation accounts', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
      post: { tags: ['Administrator'], summary: 'Create an organisation account', security: session, requestBody: body({ $ref: '#/components/schemas/CompanyInput' }), responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden, 409: errorResponse('Email already exists.') } },
    },
    '/admin/companies/{id}': {
      patch: { tags: ['Administrator'], summary: 'Update an organisation account', security: session, parameters: idParam, requestBody: jsonBody({ $ref: '#/components/schemas/CompanyInput' }, false), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
      delete: { tags: ['Administrator'], summary: 'Delete an organisation account', security: session, parameters: idParam, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
    },
    '/admin/companies/{id}/status': { patch: { tags: ['Administrator'], summary: 'Activate, reject, or pend an organisation account', security: session, parameters: idParam, requestBody: body({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ACTIVE', 'REJECTED', 'PENDING'] } } }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } } },
    '/admin/internships': {
      get: { tags: ['Administrator'], summary: 'List all internships', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
      post: { tags: ['Administrator'], summary: 'Create an internship record', security: session, requestBody: body({ $ref: '#/components/schemas/InternshipInput' }), responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden } },
    },
    '/admin/internships/{id}': {
      patch: { tags: ['Administrator'], summary: 'Update an internship record', security: session, parameters: idParam, requestBody: jsonBody({ $ref: '#/components/schemas/InternshipInput' }, false), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
      delete: { tags: ['Administrator'], summary: 'Delete an internship record', security: session, parameters: idParam, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
    },
    '/admin/applications': { get: { tags: ['Administrator'], summary: 'List all student applications', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } } },
    '/admin/applications/{id}/status': { patch: { tags: ['Administrator'], summary: 'Set an application decision', security: session, parameters: idParam, requestBody: body({ $ref: '#/components/schemas/ApplicationStatus' }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } } },
    '/admin/taxonomy': { get: { tags: ['Administrator'], summary: 'List categories and skills', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } } },
    '/admin/taxonomy/{kind}': { post: { tags: ['Administrator'], summary: 'Create a category or skill', security: session, parameters: [{ name: 'kind', in: 'path', required: true, schema: { type: 'string', enum: ['categories', 'skills'] } }], requestBody: body({ $ref: '#/components/schemas/TaxonomyInput' }), responses: { 201: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound, 409: errorResponse('Item already exists.') } } },
    '/admin/taxonomy/{kind}/{id}': {
      patch: { tags: ['Administrator'], summary: 'Rename a category or skill', security: session, parameters: [...idParam, { name: 'kind', in: 'path', required: true, schema: { type: 'string', enum: ['categories', 'skills'] } }], requestBody: body({ $ref: '#/components/schemas/TaxonomyInput' }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden, 404: notFound } },
      delete: { tags: ['Administrator'], summary: 'Delete a category or skill', security: session, parameters: [...idParam, { name: 'kind', in: 'path', required: true, schema: { type: 'string', enum: ['categories', 'skills'] } }], responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound } },
    },
    '/admin/settings': {
      get: { tags: ['Administrator'], summary: 'Get saved administrator preferences', security: session, responses: { 200: ok, 401: unauthorized, 403: forbidden } },
      patch: { tags: ['Administrator'], summary: 'Save administrator preferences', security: session, requestBody: body({ $ref: '#/components/schemas/Settings' }), responses: { 200: ok, 400: invalid, 401: unauthorized, 403: forbidden } },
    },
    '/admin/reports/{type}': { get: { tags: ['Administrator'], summary: 'Get a written report dataset', description: 'Supported report types: students, companies, internships, applications.', security: session, parameters: [{ name: 'type', in: 'path', required: true, schema: { type: 'string', enum: ['students', 'companies', 'internships', 'applications'] } }], responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound } } },
  },
};
