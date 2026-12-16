const makeCreateAuditLog = require('./create-audit-log');
const makeGetAuditLogs = require('./get-audit-logs');
const makeCountAuditLogs = require('./count-audit-logs');
const buildWhereClause = require('./build-where-clause');

const TABLE_NAME = 'audit_logs';

module.exports = function buildAuditLogsDataAccess(dependencies) {
  const auditLogsDependencies = { ...dependencies, tableName: TABLE_NAME, buildWhereClause };

  return {
    createAuditLog: makeCreateAuditLog(auditLogsDependencies),
    getAuditLogs: makeGetAuditLogs(auditLogsDependencies),
    countAuditLogs: makeCountAuditLogs(auditLogsDependencies),
  };
};
