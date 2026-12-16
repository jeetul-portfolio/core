const FILTER_FIELDS = ['module', 'action', 'actorType', 'actorId', 'resourceType', 'resourceId', 'source', 'outcome'];

function makeGetAuditLogsController({ usecase, formatResponse, formatError, logger, Joi, ValidationError }) {
  return async function getAuditLogsController(req, res) {
    try {
      const validatedInputs = validateInputs({ Joi, ValidationError, query: req.query });
      const data = await usecase.auditLogsUsecase.getAuditLogs(validatedInputs);
      formatResponse(res, { statusCode: 200, body: data });
    } catch (error) {
      logger.error('Error in getAuditLogsController:', error.message);
      formatError(res, { error });
    }
  };
}

function validateInputs({ Joi, ValidationError, query }) {
  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    pageSize: Joi.number().integer().min(1).max(100).default(50),
    ...Object.fromEntries(FILTER_FIELDS.map((field) => [field, Joi.string().trim().max(255).allow('').optional()])),
  });

  const validatedResponse = schema.validate(query, { stripUnknown: true });
  if (validatedResponse.error) {
    throw new ValidationError(validatedResponse.error.message);
  }

  return validatedResponse.value;
}

module.exports = makeGetAuditLogsController;
