const ACTION_BY_LAST_SEGMENT = new Map([
  ['login', 'LOGIN'],
  ['logout', 'LOGOUT'],
  ['refresh', 'TOKEN_REFRESHED'],
  ['token', 'TOKEN_ISSUED'],
  ['authorize', 'AUTHORIZED'],
  ['rotate-secret', 'SECRET_ROTATED'],
  ['password', 'PASSWORD_CHANGED'],
  ['activate', 'ACTIVATED'],
  ['reorder', 'REORDERED'],
]);
const ACTION_BY_METHOD = new Map([
  ['POST', 'CREATED'],
  ['PUT', 'UPDATED'],
  ['PATCH', 'UPDATED'],
  ['DELETE', 'DELETED'],
]);

function resolveAction({ method, path, body }) {
  const lastSegment = path.split('/').filter(Boolean).pop();
  if (lastSegment === 'publish') {
    return body?.action === 'unpublish' ? 'UNPUBLISHED' : 'PUBLISHED';
  }
  return ACTION_BY_LAST_SEGMENT.get(lastSegment) || ACTION_BY_METHOD.get(method) || 'EXECUTED';
}

module.exports = resolveAction;
