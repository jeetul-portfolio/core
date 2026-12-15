function buildAuditLogsDataAccess({ logger, mysqlPool }) {
  return {
    async createAuditLog(input) {
      try {
        const query = `
          INSERT INTO audit_logs (
            module, actor_type, actor_id, actor_name, principal_user_id,
            source, action, outcome, resource_type, resource_id,
            agent_id, agent_name, agent_provider, agent_model, agent_run_id, agent_parent_run_id,
            mcp_client_name, mcp_client_version, mcp_session_id, mcp_tool_name, mcp_tool_call_id,
            request_id, trace_id, ip_address, user_agent, before_data, after_data, context, error_code
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [
          input.module, input.actorType, input.actorId || null, input.actorName || null,
          input.principalUserId || null, input.source, input.action, input.outcome || 'SUCCESS',
          input.resourceType || null, input.resourceId || null, input.agentId || null,
          input.agentName || null, input.agentProvider || null, input.agentModel || null,
          input.agentRunId || null, input.agentParentRunId || null, input.mcpClientName || null,
          input.mcpClientVersion || null, input.mcpSessionId || null, input.mcpToolName || null,
          input.mcpToolCallId || null, input.requestId || null, input.traceId || null,
          input.ipAddress || null, input.userAgent || null,
          input.beforeData ? JSON.stringify(input.beforeData) : null,
          input.afterData ? JSON.stringify(input.afterData) : null,
          input.context ? JSON.stringify(input.context) : null, input.errorCode || null,
        ];
        const [result] = await mysqlPool.query(query, values);
        return { id: result.insertId };
      } catch (error) {
        logger.error('Database query failed in createAuditLog:', error.message);
        throw error;
      }
    },

    async getAuditLogs(filters) {
      try {
        const where = [];
        const params = [];
        ['module', 'action', 'actor_type', 'actor_id', 'resource_type', 'resource_id', 'source', 'outcome'].forEach((field) => {
          if (filters[field]) {
            where.push(field + ' = ?');
            params.push(filters[field]);
          }
        });
        const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
        const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
        const page = Math.max(Number(filters.page) || 1, 1);
        const offset = (page - 1) * limit;
        const [rows] = await mysqlPool.query(
          `SELECT id, module, actor_type AS actorType, actor_id AS actorId,
            actor_name AS actorName, principal_user_id AS principalUserId,
            source, action, outcome, resource_type AS resourceType,
            resource_id AS resourceId, agent_id AS agentId, agent_name AS agentName,
            agent_provider AS agentProvider, agent_model AS agentModel,
            agent_run_id AS agentRunId, mcp_client_name AS mcpClientName,
            mcp_tool_name AS mcpToolName, request_id AS requestId, trace_id AS traceId,
            ip_address AS ipAddress, user_agent AS userAgent, context, error_code AS errorCode,
            created_at AS createdAt
           FROM audit_logs ${whereSql}
           ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
          params.concat([limit, offset])
        );
        const [[count]] = await mysqlPool.query(
          `SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`, params
        );
        return { items: rows, pagination: { page, limit, total: Number(count.total), totalPages: Math.ceil(Number(count.total) / limit) } };
      } catch (error) {
        logger.error('Database query failed in getAuditLogs:', error.message);
        throw error;
      }
    },
  };
}

module.exports = buildAuditLogsDataAccess;
