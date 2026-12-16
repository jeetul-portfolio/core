const makeGetAuditLogsController = require('./get-audit-logs');
const Joi = require('joi');
const { ValidationError } = require('../../exceptions');

module.exports = function buildAuditLogsController(dependencies) {
  return {
    getAuditLogs: makeGetAuditLogsController({ ...dependencies, Joi, ValidationError }),
  };
};
