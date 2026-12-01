const { randomUUID } = require('node:crypto');

module.exports = function requestDiagnostics(req, res, next) {
  const requestId = randomUUID();
  const started = Date.now();
  res.set('X-Request-Id', requestId);
  res.on('finish', () => {
    if (res.statusCode < 500) return;
    const route = req.route?.path;
    // Route declarations can be logged. Request paths can contain capabilities.
    console.error(JSON.stringify({
      event: 'api-error', requestId, status: res.statusCode, method: req.method,
      route: typeof route === 'string' ? route : 'middleware',
      reason: res.locals.failureReason,
      durationMs: Date.now() - started,
    }));
  });
  next();
};
