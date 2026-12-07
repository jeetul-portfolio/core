const { performance } = require('perf_hooks');
const { newTiming, runWithRequestTiming, formatServerTiming } = require('../utils/request-timing');

function makeResponseTimeMiddleware() {
  return function responseTimeMiddleware(req, res, next) {
    const start = Date.now();
    const startedAt = performance.now();
    const startTimeString = new Date(start).toISOString();
    const timing = newTiming();

    // Intercept res.send (which is used by res.json under the hood in Express)
    const originalSend = res.send;
    res.send = function (body) {
      if (!res.headersSent) {
        const appMs = performance.now() - startedAt;
        res.setHeader('x-start-time', startTimeString);
        res.setHeader('x-end-time', new Date().toISOString());
        res.setHeader('x-response-time', `${Math.round(appMs)}ms`);
        res.setHeader('server-timing', formatServerTiming({ appMs, ...timing }));
      }

      return originalSend.call(this, body);
    };

    runWithRequestTiming(timing, next);
  };
}

module.exports = makeResponseTimeMiddleware;
