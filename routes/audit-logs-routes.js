function auditLogsRoutes({ controller, router, middlewares }) {
  router.get(
    '/audit-logs',
    middlewares.authenticate,
    middlewares.authorize(['admin']),
    controller.auditLogsController.getAuditLogs
  );
  return router;
}

module.exports = auditLogsRoutes;
