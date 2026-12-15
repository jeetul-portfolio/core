function buildAuditLogsController({ usecase, formatResponse, formatError, logger }) {
  return {
    getAuditLogs: async function getAuditLogs(req, res) {
      try {
        const data = await usecase.auditLogsUsecase.getAuditLogs(req.query || {});
        return formatResponse(res, { statusCode: 200, body: data });
      } catch (error) {
        logger.error('Error in getAuditLogsController:', error.message);
        return formatError(res, { error });
      }
    },
  };
}

module.exports = buildAuditLogsController;
