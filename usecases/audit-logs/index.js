const makeCreateAuditLogUsecase = require('./create-audit-log');
const makeGetAuditLogsUsecase = require('./get-audit-logs');
const resolveResource = require('./resolve-resource');
const resolveAction = require('./resolve-action');
const resolveActor = require('./resolve-actor');

module.exports = function buildAuditLogsUsecase(dependencies) {
  return {
    createAuditLog: makeCreateAuditLogUsecase({ ...dependencies, resolveResource, resolveAction, resolveActor }),
    getAuditLogs: makeGetAuditLogsUsecase(dependencies),
  };
};
