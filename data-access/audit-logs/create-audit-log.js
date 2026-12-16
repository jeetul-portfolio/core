// [column, input field, VARCHAR size in the audit_logs migration]. Longer text is cut to fit: an oversized
// header would otherwise fail the insert and hide the request.
const COLUMNS = [
  ['module', 'module', 64],
  ['actor_type', 'actorType', 32],
  ['actor_id', 'actorId', 191],
  ['actor_name', 'actorName', 191],
  ['principal_user_id', 'principalUserId'],
  ['source', 'source', 32],
  ['action', 'action', 100],
  ['outcome', 'outcome', 24],
  ['resource_type', 'resourceType', 100],
  ['resource_id', 'resourceId', 191],
  ['agent_id', 'agentId', 191],
  ['agent_name', 'agentName', 191],
  ['agent_provider', 'agentProvider', 100],
  ['agent_model', 'agentModel', 191],
  ['agent_run_id', 'agentRunId', 191],
  ['agent_parent_run_id', 'agentParentRunId', 191],
  ['mcp_client_name', 'mcpClientName', 191],
  ['mcp_client_version', 'mcpClientVersion', 100],
  ['mcp_session_id', 'mcpSessionId', 191],
  ['mcp_tool_name', 'mcpToolName', 191],
  ['mcp_tool_call_id', 'mcpToolCallId', 191],
  ['request_id', 'requestId', 128],
  ['trace_id', 'traceId', 128],
  ['ip_address', 'ipAddress', 64],
  ['user_agent', 'userAgent', 512],
  ['before_data', 'beforeData'],
  ['after_data', 'afterData'],
  ['context', 'context'],
  ['error_code', 'errorCode', 100],
];

function makeCreateAuditLogDataAccess({ logger, mysqlPool, tableName }) {
  const query = `
    INSERT INTO ${tableName} (${COLUMNS.map(([column]) => column).join(', ')})
    VALUES (${COLUMNS.map(() => '?').join(', ')})
  `;

  return async function createAuditLogDataAccess(auditLog) {
    try {
      const values = COLUMNS.map(([, field, maxLength]) => toSqlValue(auditLog[field], maxLength));
      const [result] = await mysqlPool.query(query, values);
      return { id: result.insertId };
    } catch (error) {
      logger.error('Database query failed in createAuditLogDataAccess:', error.message);
      throw error;
    }
  };
}

function toSqlValue(value, maxLength) {
  if (!value) {
    return null;
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value).slice(0, maxLength);
}

module.exports = makeCreateAuditLogDataAccess;
