const test = require('node:test');
const assert = require('node:assert/strict');
const makeAuditMiddleware = require('../middlewares/audit');

function createResponse(statusCode) {
  const listeners = {};
  return {
    statusCode,
    on(event, callback) { listeners[event] = callback; },
    finish() { listeners.finish(); },
  };
}

test('audit middleware records authenticated writes with module, action and actor', async () => {
  const entries = [];
  const middleware = makeAuditMiddleware({
    dataAccess: { auditLogs: { createAuditLog: async (entry) => entries.push(entry) } },
    logger: { error() {} },
  });
  const req = {
    method: 'PUT',
    originalUrl: '/apis/core/articles/42',
    headers: { 'user-agent': 'test-agent' },
    auth: { sub: '7', roles: ['admin'] },
    ip: '127.0.0.1',
    traceId: 'trace-123',
  };
  const res = createResponse(200);
  let nextCalled = false;

  middleware(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  res.finish();
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(entries.length, 1);
  assert.equal(entries[0].module, 'ARTICLES');
  assert.equal(entries[0].resourceType, 'ARTICLE');
  assert.equal(entries[0].resourceId, '42');
  assert.equal(entries[0].action, 'UPDATED');
  assert.equal(entries[0].actorType, 'HUMAN');
  assert.equal(entries[0].actorId, '7');
  assert.equal(entries[0].principalUserId, '7');
  assert.equal(entries[0].traceId, 'trace-123');
  assert.equal(entries[0].outcome, 'SUCCESS');
});

test('audit middleware distinguishes article unpublish from publish', async () => {
  const entries = [];
  const middleware = makeAuditMiddleware({
    dataAccess: { auditLogs: { createAuditLog: async (entry) => entries.push(entry) } },
    logger: { error() {} },
  });
  const req = {
    method: 'PATCH',
    originalUrl: '/apis/core/articles/42/publish',
    headers: {},
    body: { action: 'unpublish' },
    auth: { sub: 'internal', isInternal: true },
  };
  const res = createResponse(200);
  middleware(req, res, () => {});
  res.finish();
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(entries[0].action, 'UNPUBLISHED');
  assert.equal(entries[0].source, 'MCP');
  assert.equal(entries[0].resourceId, '42');
});

test('audit middleware skips read-only requests', () => {
  let called = false;
  const middleware = makeAuditMiddleware({
    dataAccess: { auditLogs: { createAuditLog: async () => { called = true; } } },
    logger: { error() {} },
  });
  const req = { method: 'GET', originalUrl: '/apis/core/articles' };
  const res = createResponse(200);
  let nextCalled = false;
  middleware(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  res.finish();
  assert.equal(called, false);
});
