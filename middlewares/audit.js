const MODULES = [
  ['articles', 'ARTICLES', 'ARTICLE'],
  ['experiences', 'EXPERIENCES', 'EXPERIENCE'],
  ['projects', 'PROJECTS', 'PROJECT'],
  ['skills', 'SKILLS', 'SKILL'],
  ['categories', 'CATEGORIES', 'CATEGORY'],
  ['tags', 'TAGS', 'TAG'],
  ['profiles', 'PROFILES', 'PROFILE'],
  ['resumes', 'RESUMES', 'RESUME'],
  ['users', 'USERS', 'USER'],
  ['roles', 'ROLES', 'ROLE'],
  ['oauth-clients', 'OAUTH_CLIENTS', 'OAUTH_CLIENT'],
];

function resolveResource(pathname) {
  const segments = String(pathname || '').split('?')[0].split('/').filter(Boolean);
  const index = segments.indexOf('apis');
  const resource = index >= 0 ? segments[index + 2] : segments[segments.length - 1];
  const match = MODULES.find((entry) => entry[0] === resource);
  if (match) {
    const id = segments[index >= 0 ? index + 3 : segments.length];
    return { module: match[1], resourceType: match[2], resourceId: /^\d+$/.test(id || '') ? id : null, segments };
  }
  if (resource === 'auth') return { module: 'AUTH', resourceType: 'AUTH_SESSION', resourceId: null, segments };
  return { module: 'SYSTEM', resourceType: null, resourceId: null, segments };
}

function resolveAction(method, segments) {
  const last = segments[segments.length - 1] || '';
  if (last === 'login') return 'LOGIN';
  if (last === 'logout') return 'LOGOUT';
  if (last === 'publish') return 'PUBLISHED';
  if (method === 'POST') return 'CREATED';
  if (method === 'PUT' || method === 'PATCH') return 'UPDATED';
  if (method === 'DELETE') return 'DELETED';
  return 'EXECUTED';
}

function makeAuditMiddleware({ dataAccess, logger }) {
  return function auditMiddleware(req, res, next) {
    const method = String(req.method || '').toUpperCase();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();

    res.on('finish', function writeAuditLog() {
      const resource = resolveResource(req.originalUrl || req.url);
      const auth = req.auth || {};
      const isInternal = auth.isInternal === true;
      const userId = auth.sub && auth.sub !== 'internal' ? String(auth.sub) : null;
      const success = res.statusCode >= 200 && res.statusCode < 400;
      const headers = req.headers || {};
      const input = {
        module: resource.module,
        actorType: isInternal ? (headers['x-actor-type'] || 'MCP_CLIENT') : (userId ? 'HUMAN' : 'API_CLIENT'),
        actorId: isInternal ? (headers['x-actor-id'] || headers['x-mcp-client-name']) : userId,
        actorName: headers['x-actor-name'] || null,
        principalUserId: (userId && /^\\d+$/.test(userId) ? userId : (isInternal ? headers['x-principal-user-id'] : null)) || null,
        source: isInternal ? 'MCP' : (userId ? 'ADMIN_UI' : 'API'),
        action: resource.module === 'ARTICLES' && resource.segments[resource.segments.length - 1] === 'publish' && String((req.body || {}).action || '').toLowerCase() === 'unpublish' ? 'UNPUBLISHED' : resolveAction(method, resource.segments),
        outcome: success ? 'SUCCESS' : (res.statusCode === 403 ? 'DENIED' : 'FAILURE'),
        resourceType: resource.resourceType,
        resourceId: resource.resourceId,
        agentId: isInternal ? headers['x-agent-id'] : null,
        agentName: isInternal ? headers['x-agent-name'] : null,
        agentProvider: isInternal ? headers['x-agent-provider'] : null,
        agentModel: isInternal ? headers['x-agent-model'] : null,
        agentRunId: isInternal ? headers['x-agent-run-id'] : null,
        agentParentRunId: isInternal ? headers['x-agent-parent-run-id'] : null,
        mcpClientName: isInternal ? headers['x-mcp-client-name'] : null,
        mcpClientVersion: isInternal ? headers['x-mcp-client-version'] : null,
        mcpSessionId: isInternal ? headers['x-mcp-session-id'] : null,
        mcpToolName: isInternal ? headers['x-mcp-tool-name'] : null,
        mcpToolCallId: isInternal ? headers['x-mcp-tool-call-id'] : null,
        requestId: headers['x-request-id'] || null,
        traceId: req.traceId || headers['x-trace-id'] || null,
        ipAddress: req.ip || null,
        userAgent: headers['user-agent'] || null,
        context: { method, path: String(req.originalUrl || req.url || '').split('?')[0], statusCode: res.statusCode },
      };

      dataAccess.auditLogs.createAuditLog(input).catch((error) => {
        logger.error('Failed to persist audit log:', error.message);
      });
    });
    next();
  };
}

module.exports = makeAuditMiddleware;
