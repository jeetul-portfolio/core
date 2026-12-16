// At most 19 digits, so the value always fits BIGINT UNSIGNED.
const USER_ID = /^\d{1,19}$/;
const ACTOR_TYPES = ['HUMAN', 'AI_AGENT', 'MCP_CLIENT', 'SERVICE', 'SYSTEM', 'API_CLIENT'];

// Attribution headers are honoured only for internal callers; anyone else could forge them.
function resolveActor({ auth, signedInUserId, headers }) {
  if (auth?.isInternal === true) {
    const actorType = headers['x-actor-type'];
    const principalUserId = headers['x-principal-user-id'];
    return {
      source: 'MCP',
      actorType: ACTOR_TYPES.includes(actorType) ? actorType : 'MCP_CLIENT',
      actorId: headers['x-actor-id'] || headers['x-mcp-client-name'],
      actorName: headers['x-actor-name'],
      principalUserId: USER_ID.test(principalUserId || '') ? principalUserId : null,
      agentId: headers['x-agent-id'],
      agentName: headers['x-agent-name'],
      agentProvider: headers['x-agent-provider'],
      agentModel: headers['x-agent-model'],
      agentRunId: headers['x-agent-run-id'],
      agentParentRunId: headers['x-agent-parent-run-id'],
      mcpClientName: headers['x-mcp-client-name'],
      mcpClientVersion: headers['x-mcp-client-version'],
      mcpSessionId: headers['x-mcp-session-id'],
      mcpToolName: headers['x-mcp-tool-name'],
      mcpToolCallId: headers['x-mcp-tool-call-id'],
    };
  }

  const userId = auth?.sub || signedInUserId;
  if (userId) {
    return { source: 'ADMIN_UI', actorType: 'HUMAN', actorId: String(userId), principalUserId: String(userId) };
  }
  return { source: 'API', actorType: 'API_CLIENT' };
}

module.exports = resolveActor;
