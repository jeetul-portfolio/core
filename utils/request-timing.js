// Per-request timing: how long the handler spent in MySQL and how many queries it ran.
// Surfaced to clients as a standard Server-Timing header (see middlewares/response-time.js).
const { AsyncLocalStorage } = require('async_hooks');
const { performance } = require('perf_hooks');

const storage = new AsyncLocalStorage();

const newTiming = () => ({ dbMs: 0, dbQueries: 0 });

/** Runs callback with a fresh timing accumulator that pool queries inside it add to. */
function runWithRequestTiming(timing, callback) {
  return storage.run(timing, callback);
}

/**
 * The pool with query() timed against the current request. Other methods pass through untouched.
 * ponytail: dbMs sums query durations, so parallel queries (Promise.all) can add up to more than wall time;
 * transactions via getConnection() are not timed (admin writes only).
 */
function withQueryTiming(pool) {
  return new Proxy(pool, {
    get(target, prop) {
      if (prop === 'query') {
        return async (...args) => {
          const timing = storage.getStore();
          const started = performance.now();
          try {
            return await target.query(...args);
          } finally {
            if (timing) {
              timing.dbMs += performance.now() - started;
              timing.dbQueries += 1;
            }
          }
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

/** Server-Timing value, e.g. `app;dur=12.4, db;dur=3.1;desc="2 queries"`. */
function formatServerTiming({ appMs, dbMs, dbQueries }) {
  const ms = (value) => value.toFixed(1);
  const db = `db;dur=${ms(dbMs)};desc="${dbQueries} ${dbQueries === 1 ? 'query' : 'queries'}"`;
  return `app;dur=${ms(appMs)}, ${db}`;
}

module.exports = { newTiming, runWithRequestTiming, withQueryTiming, formatServerTiming };
