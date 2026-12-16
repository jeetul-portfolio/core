const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const makeAuditMiddleware = require('../middlewares/audit');
const buildAuditLogsDataAccess = require('../data-access/audit-logs');
const buildAuditLogsUsecase = require('../usecases/audit-logs');
const buildAuditLogsController = require('../controllers/audit-logs');
const buildAuthController = require('../controllers/auth');
const auditLogsRoutes = require('../routes/audit-logs-routes');
const { formatResponse, formatError } = require('../controllers/response-formatter');

const logger = { error() {} };
const ADMIN = { sub: '7', roles: ['admin'] };
const INTERNAL = { sub: 'internal', roles: ['service'], isInternal: true };
const CLIENT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

// Runs one request through the real middleware and usecase; returns the entries handed to data-access.
async function audit({ statusCode = 200, locals = {}, ...request }) {
  const entries = [];
  const dataAccess = { auditLogs: { createAuditLog: async (entry) => { entries.push(entry); } } };
  const usecase = { auditLogsUsecase: buildAuditLogsUsecase({ dataAccess }) };
  let finish = () => {};
  let nextCalled = false;

  makeAuditMiddleware({ usecase, logger })(
    { headers: {}, ...request },
    { statusCode, locals, on(event, callback) { if (event === 'finish') finish = callback; } },
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, true);
  finish();
  await new Promise((resolve) => setImmediate(resolve));
  return entries;
}

// Unset fields are stored as NULL by data-access, so treat them as null here.
function pick(entry, expected) {
  return Object.fromEntries(Object.keys(expected).map((key) => [key, entry[key] ?? null]));
}

test('records an authenticated write with module, action and actor', async () => {
  const [entry] = await audit({
    method: 'PUT',
    originalUrl: '/apis/core/articles/42?draft=1',
    headers: { 'user-agent': 'test-agent' },
    auth: ADMIN,
    ip: '127.0.0.1',
    traceId: 'trace-123',
  });

  const expected = {
    module: 'ARTICLES', resourceType: 'ARTICLE', resourceId: '42', action: 'UPDATED', outcome: 'SUCCESS',
    actorType: 'HUMAN', actorId: '7', principalUserId: '7', source: 'ADMIN_UI',
    traceId: 'trace-123', ipAddress: '127.0.0.1', userAgent: 'test-agent',
    context: { method: 'PUT', path: '/apis/core/articles/42', statusCode: 200 },
  };
  assert.deepEqual(pick(entry, expected), expected);
});

test('skips read-only requests', async () => {
  assert.deepEqual(await audit({ method: 'GET', originalUrl: '/apis/core/articles' }), []);
});

test('classifies every kind of write route', async () => {
  const cases = [
    ['POST', '/apis/core/articles', 'ARTICLES', 'CREATED', null],
    ['DELETE', '/apis/core/tags/9', 'TAGS', 'DELETED', '9'],
    ['PATCH', '/apis/core/profile', 'PROFILES', 'UPDATED', null],
    ['PUT', '/apis/core/projects/reorder', 'PROJECTS', 'REORDERED', null],
    ['PUT', '/apis/core/resumes/3/activate', 'RESUMES', 'ACTIVATED', '3'],
    ['PATCH', '/apis/core/users/5/password', 'USERS', 'PASSWORD_CHANGED', '5'],
    ['POST', `/apis/core/oauth-clients/${CLIENT_ID}/rotate-secret`, 'OAUTH_CLIENTS', 'SECRET_ROTATED', CLIENT_ID],
    ['POST', '/apis/core/auth/refresh', 'AUTH', 'TOKEN_REFRESHED', null],
    ['POST', '/apis/core/auth/logout', 'AUTH', 'LOGOUT', null],
    ['POST', '/oauth/token', 'OAUTH', 'TOKEN_ISSUED', null],
    ['POST', '/oauth/authorize', 'OAUTH', 'AUTHORIZED', null],
    ['POST', '/unknown', 'SYSTEM', 'CREATED', null],
  ];

  for (const [method, originalUrl, module, action, resourceId] of cases) {
    const [entry] = await audit({ method, originalUrl, auth: ADMIN });
    assert.deepEqual(pick(entry, { module, action, resourceId }), { module, action, resourceId }, originalUrl);
  }
});

test('distinguishes unpublish from publish', async () => {
  const request = { method: 'PATCH', originalUrl: '/apis/core/articles/42/publish', auth: ADMIN };
  const [published] = await audit({ ...request, body: { action: 'publish' } });
  const [unpublished] = await audit({ ...request, body: { action: 'unpublish' } });

  assert.equal(published.action, 'PUBLISHED');
  assert.equal(unpublished.action, 'UNPUBLISHED');
});

test('maps the status code to an outcome', async () => {
  for (const [statusCode, outcome] of [[303, 'SUCCESS'], [401, 'DENIED'], [403, 'DENIED'], [400, 'FAILURE'], [500, 'FAILURE']]) {
    const [entry] = await audit({ method: 'POST', originalUrl: '/apis/core/tags', statusCode });
    assert.equal(entry.outcome, outcome, String(statusCode));
  }
});

test('trusts attribution headers only from internal callers', async () => {
  const headers = {
    'x-actor-id': 'agent-1', 'x-actor-name': 'Claude', 'x-actor-type': 'AI_AGENT',
    'x-principal-user-id': '7', 'x-mcp-tool-name': 'update_article',
  };
  const request = { method: 'PUT', originalUrl: '/apis/core/articles/1', headers };
  const [internal] = await audit({ ...request, auth: INTERNAL });
  const [anonymous] = await audit({ ...request, statusCode: 401 });

  const trusted = {
    actorType: 'AI_AGENT', actorId: 'agent-1', actorName: 'Claude', principalUserId: '7',
    mcpToolName: 'update_article', source: 'MCP',
  };
  assert.deepEqual(pick(internal, trusted), trusted);
  const untrusted = {
    actorType: 'API_CLIENT', actorId: null, actorName: null, principalUserId: null,
    mcpToolName: null, source: 'API',
  };
  assert.deepEqual(pick(anonymous, untrusted), untrusted);
});

test('ignores unknown actor types and non-numeric principals from internal callers', async () => {
  const [entry] = await audit({
    method: 'PUT',
    originalUrl: '/apis/core/articles/1',
    headers: { 'x-actor-type': 'ROBOT', 'x-principal-user-id': '7 OR 1' },
    auth: INTERNAL,
  });
  assert.equal(entry.actorType, 'MCP_CLIENT');
  assert.equal(entry.principalUserId, null);
});

test('login entries identify the user, or the attempted email, and never the password', async () => {
  const request = { method: 'POST', originalUrl: '/apis/core/auth/login', body: { email: ' Me@Example.com ', password: 'hunter2hunter2' } };
  const [success] = await audit({ ...request, locals: { auditUserId: 7 } });
  const [failure] = await audit({ ...request, statusCode: 401 });

  const expected = { action: 'LOGIN', actorType: 'HUMAN', actorId: '7', principalUserId: '7', source: 'ADMIN_UI' };
  assert.deepEqual(pick(success, expected), expected);
  assert.equal(failure.outcome, 'DENIED');
  assert.equal(failure.actorId ?? null, null);
  assert.equal(failure.context.attemptedEmail, 'me@example.com');
  assert.ok(!JSON.stringify([success, failure]).includes('hunter2'));
});

test('login controller exposes the signed-in user to the audit middleware', async () => {
  const controller = buildAuthController({
    usecase: { authUsecase: { login: async () => ({ user: { id: 7 }, refreshToken: 't' }) } },
    formatResponse: () => {},
    formatError: (res, { error }) => { throw error; },
    logger,
    config: { auth: { refreshTokenCookieName: 'rt' } },
  });
  const res = { locals: {}, cookie() {} };
  await controller.login({ body: { email: 'me@example.com', password: 'hunter2hunter2' }, headers: {} }, res);
  assert.equal(res.locals.auditUserId, 7);
});

test('a failing audit write is logged and does not throw', async () => {
  const errors = [];
  let finish;
  makeAuditMiddleware({
    usecase: { auditLogsUsecase: { createAuditLog: async () => { throw new Error('db down'); } } },
    logger: { error: (...args) => errors.push(args.join(' ')) },
  })({ method: 'POST', originalUrl: '/x', headers: {} }, { locals: {}, on: (_, cb) => { finish = cb; } }, () => {});
  finish();
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(errors[0], /db down/);
});

test('insert has one placeholder and one value per column', async () => {
  let call;
  const mysqlPool = { query: async (sql, params) => { call = { sql, params }; return [{ insertId: 11 }]; } };
  const result = await buildAuditLogsDataAccess({ logger, mysqlPool }).createAuditLog({ module: 'TAGS', context: { a: 1 } });

  const columns = call.sql.match(/\(([^)]+)\)\s*VALUES/)[1].split(',').map((column) => column.trim());
  assert.deepEqual(result, { id: 11 });
  assert.equal(columns.length, call.params.length);
  assert.equal((call.sql.match(/\?/g) || []).length, call.params.length);
  assert.equal(call.params[columns.indexOf('module')], 'TAGS');
  assert.equal(call.params[columns.indexOf('context')], '{"a":1}');
  assert.equal(call.params[columns.indexOf('outcome')], null);
});

test('insert cuts text to the column size so an oversized header cannot hide a request', async () => {
  let params;
  const mysqlPool = { query: async (sql, values) => { params = values; return [{ insertId: 1 }]; } };
  await buildAuditLogsDataAccess({ logger, mysqlPool }).createAuditLog({
    requestId: 'r'.repeat(5000), userAgent: 'u'.repeat(5000), mcpClientVersion: 'v'.repeat(5000),
  });
  assert.deepEqual(params.filter(Boolean).map((value) => [value[0], value.length]), [['v', 100], ['r', 128], ['u', 512]]);
});

async function withServer(run) {
  const queries = [];
  const mysqlPool = {
    async query(sql, params) {
      queries.push({ sql, params });
      return /COUNT\(\*\)/.test(sql) ? [[{ total: 21 }]] : [[{ id: 1, module: 'ARTICLES' }]];
    },
  };
  const dataAccess = { auditLogs: buildAuditLogsDataAccess({ logger, mysqlPool }) };
  const usecase = { auditLogsUsecase: buildAuditLogsUsecase({ dataAccess }) };
  const controller = { auditLogsController: buildAuditLogsController({ usecase, formatResponse, formatError, logger }) };
  const pass = (req, res, next) => next();
  const app = express();
  app.use(auditLogsRoutes({ controller, router: express.Router(), middlewares: { authenticate: pass, authorize: () => pass } }));
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}/audit-logs`, queries);
  } finally {
    server.close();
  }
}

test('GET /audit-logs filters and paginates', async () => {
  await withServer(async (url, queries) => {
    const response = await fetch(`${url}?module=ARTICLES&actorId=7&page=2&pageSize=10`);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).Data, {
      items: [{ id: 1, module: 'ARTICLES' }],
      pagination: { page: 2, pageSize: 10, total: 21, totalPages: 3 },
    });
    const list = queries.find(({ sql }) => /LIMIT/.test(sql));
    const count = queries.find(({ sql }) => /COUNT/.test(sql));
    assert.match(list.sql, /WHERE module = \? AND actor_id = \?/);
    assert.deepEqual(list.params, ['ARTICLES', '7', 10, 10]);
    assert.deepEqual(count.params, ['ARTICLES', '7']);
  });
});

test('GET /audit-logs rejects invalid filters with 400 and runs no query', async () => {
  await withServer(async (url, queries) => {
    for (const query of ['module=A&module=B', 'pageSize=1.5', 'pageSize=1000', 'page=0', 'page=Infinity']) {
      assert.equal((await fetch(`${url}?${query}`)).status, 400, query);
    }
    assert.equal(queries.length, 0);
  });
});
