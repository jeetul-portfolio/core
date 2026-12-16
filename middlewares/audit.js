const READ_ONLY_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Records every write request once its response is sent. A failed audit write never affects the request.
function makeAuditMiddleware({ usecase, logger }) {
  return function auditMiddleware(req, res, next) {
    if (READ_ONLY_METHODS.includes(req.method)) {
      return next();
    }

    res.on('finish', () => {
      usecase.auditLogsUsecase.createAuditLog({
        method: req.method,
        path: req.originalUrl.split('?')[0],
        statusCode: res.statusCode,
        headers: req.headers,
        body: req.body,
        auth: req.auth,
        signedInUserId: res.locals.auditUserId,
        ipAddress: req.ip,
        traceId: req.traceId,
      }).catch((error) => {
        logger.error('Failed to persist audit log:', error.message);
      });
    });

    return next();
  };
}

module.exports = makeAuditMiddleware;
