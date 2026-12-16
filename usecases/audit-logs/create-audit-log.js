const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}$/;
const DENIED_STATUS_CODES = [401, 403];

function makeCreateAuditLogUsecase({ dataAccess, resolveResource, resolveAction, resolveActor }) {
  return async function createAuditLogUsecase({
    method, path, statusCode, headers, body, auth, signedInUserId, ipAddress, traceId,
  }) {
    const action = resolveAction({ method, path, body });
    const attemptedEmail = action === 'LOGIN' ? normalizeEmail(body?.email) : null;

    return dataAccess.auditLogs.createAuditLog({
      ...resolveResource(path),
      ...resolveActor({ auth, signedInUserId, headers }),
      action,
      outcome: resolveOutcome(statusCode),
      requestId: headers['x-request-id'],
      traceId,
      ipAddress,
      userAgent: headers['user-agent'],
      context: { method, path, statusCode, ...(attemptedEmail && { attemptedEmail }) },
    });
  };
}

function resolveOutcome(statusCode) {
  if (statusCode < 400) {
    return 'SUCCESS';
  }
  return DENIED_STATUS_CODES.includes(statusCode) ? 'DENIED' : 'FAILURE';
}

function normalizeEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return EMAIL.test(normalized) ? normalized : null;
}

module.exports = makeCreateAuditLogUsecase;
