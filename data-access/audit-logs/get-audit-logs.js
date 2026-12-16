function makeGetAuditLogsDataAccess({ logger, mysqlPool, tableName, buildWhereClause }) {
  return async function getAuditLogsDataAccess({ page, pageSize, ...filters }) {
    try {
      const { whereClause, params } = buildWhereClause(filters);
      const query = `
        SELECT
          id,
          module,
          actor_type AS actorType,
          actor_id AS actorId,
          actor_name AS actorName,
          principal_user_id AS principalUserId,
          source,
          action,
          outcome,
          resource_type AS resourceType,
          resource_id AS resourceId,
          agent_id AS agentId,
          agent_name AS agentName,
          agent_provider AS agentProvider,
          agent_model AS agentModel,
          agent_run_id AS agentRunId,
          mcp_client_name AS mcpClientName,
          mcp_tool_name AS mcpToolName,
          request_id AS requestId,
          trace_id AS traceId,
          ip_address AS ipAddress,
          user_agent AS userAgent,
          context,
          error_code AS errorCode,
          created_at AS createdAt
        FROM ${tableName}
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await mysqlPool.query(query, [...params, pageSize, (page - 1) * pageSize]);
      return rows;
    } catch (error) {
      logger.error('Database query failed in getAuditLogsDataAccess:', error.message);
      throw error;
    }
  };
}

module.exports = makeGetAuditLogsDataAccess;
