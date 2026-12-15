function buildAuditLogsUsecase({ dataAccess }) {
  return {
    getAuditLogs: function getAuditLogs(filters) {
      return dataAccess.auditLogs.getAuditLogs(filters || {});
    },
  };
}

module.exports = buildAuditLogsUsecase;
