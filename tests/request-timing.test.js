const test = require('node:test');
const assert = require('node:assert/strict');
const { newTiming, runWithRequestTiming, withQueryTiming, formatServerTiming } = require('../utils/request-timing');
const makeResponseTimeMiddleware = require('../middlewares/response-time');

const fakePool = () => ({
  calls: 0,
  async query(sql) {
    this.calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return [[{ sql }]];
  },
  async getConnection() {
    return { calls: this.calls };
  },
});

test('times and counts queries made inside a request, and passes results through', async () => {
  const pool = fakePool();
  const timed = withQueryTiming(pool);
  const timing = newTiming();

  const rows = await runWithRequestTiming(timing, async () => {
    await timed.query('a');
    return timed.query('b');
  });

  assert.deepEqual(rows, [[{ sql: 'b' }]]);
  assert.equal(timing.dbQueries, 2);
  assert.ok(timing.dbMs >= 8, `expected >= 8ms, got ${timing.dbMs}`);
  assert.equal(pool.calls, 2, 'query() still runs against the real pool');
});

test('queries outside a request are not counted, and other pool methods keep their this', async () => {
  const pool = fakePool();
  const timed = withQueryTiming(pool);
  const timing = newTiming();

  await timed.query('outside');

  assert.equal(timing.dbQueries, 0);
  assert.deepEqual(await timed.getConnection(), { calls: 1 });
});

test('a failing query still counts', async () => {
  const timed = withQueryTiming({ query: async () => { throw new Error('boom'); } });
  const timing = newTiming();

  await assert.rejects(runWithRequestTiming(timing, () => timed.query('x')), /boom/);

  assert.equal(timing.dbQueries, 1);
});

test('formats a Server-Timing header', () => {
  assert.equal(formatServerTiming({ appMs: 12.44, dbMs: 3.06, dbQueries: 2 }), 'app;dur=12.4, db;dur=3.1;desc="2 queries"');
  assert.equal(formatServerTiming({ appMs: 1, dbMs: 0, dbQueries: 1 }), 'app;dur=1.0, db;dur=0.0;desc="1 query"');
});

test('middleware sets Server-Timing with the db work done by the handler', async () => {
  const timed = withQueryTiming(fakePool());
  const headers = {};
  const res = { headersSent: false, setHeader: (k, v) => { headers[k] = v; }, send: (body) => body };

  await new Promise((resolve) => {
    makeResponseTimeMiddleware()({}, res, async () => {
      await timed.query('a');
      res.send('ok');
      resolve();
    });
  });

  assert.match(headers['x-response-time'], /^\d+ms$/);
  assert.match(headers['server-timing'], /^app;dur=\d+\.\d, db;dur=\d+\.\d;desc="1 query"$/);
});
