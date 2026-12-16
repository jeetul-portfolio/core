function makeCountAuditLogsDataAccess({ logger, mysqlPool, tableName, buildWhereClause }) {
  return async function countAuditLogsDataAccess(filters) {
    try {
      const { whereClause, params } = buildWhereClause(filters);
      const [rows] = await mysqlPool.query(`SELECT COUNT(*) AS total FROM ${tableName} ${whereClause}`, params);
      return Number(rows[0].total);
    } catch (error) {
      logger.error('Database query failed in countAuditLogsDataAccess:', error.message);
      throw error;
    }
  };
}

module.exports = makeCountAuditLogsDataAccess;
