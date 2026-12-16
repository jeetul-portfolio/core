const FILTER_COLUMNS = {
  module: 'module',
  action: 'action',
  actorType: 'actor_type',
  actorId: 'actor_id',
  resourceType: 'resource_type',
  resourceId: 'resource_id',
  source: 'source',
  outcome: 'outcome',
};

function buildWhereClause(filters) {
  const active = Object.entries(FILTER_COLUMNS).filter(([field]) => filters[field]);

  return {
    whereClause: active.length > 0 ? `WHERE ${active.map(([, column]) => `${column} = ?`).join(' AND ')}` : '',
    params: active.map(([field]) => filters[field]),
  };
}

module.exports = buildWhereClause;
