function makeGetAuditLogsUsecase({ dataAccess }) {
  return async function getAuditLogsUsecase({ page, pageSize, ...filters }) {
    const [items, total] = await Promise.all([
      dataAccess.auditLogs.getAuditLogs({ ...filters, page, pageSize }),
      dataAccess.auditLogs.countAuditLogs(filters),
    ]);

    return {
      items,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  };
}

module.exports = makeGetAuditLogsUsecase;
