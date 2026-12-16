// URL segment -> [module, resourceType]
const RESOURCES = new Map([
  ['articles', ['ARTICLES', 'ARTICLE']],
  ['experiences', ['EXPERIENCES', 'EXPERIENCE']],
  ['projects', ['PROJECTS', 'PROJECT']],
  ['skills', ['SKILLS', 'SKILL']],
  ['categories', ['CATEGORIES', 'CATEGORY']],
  ['tags', ['TAGS', 'TAG']],
  ['profile', ['PROFILES', 'PROFILE']],
  ['profiles', ['PROFILES', 'PROFILE']],
  ['resumes', ['RESUMES', 'RESUME']],
  ['users', ['USERS', 'USER']],
  ['roles', ['ROLES', 'ROLE']],
  ['oauth-clients', ['OAUTH_CLIENTS', 'OAUTH_CLIENT']],
  ['auth', ['AUTH', 'AUTH_SESSION']],
  ['oauth', ['OAUTH', null]],
]);
// Numeric ids, or the GUIDs used by OAuth clients.
const RESOURCE_ID = /^(\d{1,20}|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

// Paths are /apis/<service>/<resource>/<id>/..., except the OAuth server, which is mounted at the root.
function resolveResource(path) {
  const segments = path.split('/').filter(Boolean);
  const [resource, id] = segments[0] === 'apis' ? segments.slice(2) : segments;
  const [module, resourceType] = RESOURCES.get(resource) || ['SYSTEM', null];

  return { module, resourceType, resourceId: RESOURCE_ID.test(id || '') ? id : null };
}

module.exports = resolveResource;
