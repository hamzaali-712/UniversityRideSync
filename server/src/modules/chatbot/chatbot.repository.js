const db = require('../../config/db');

const saveMessage = async ({ userId, conversationId, role, content = null, toolCallId = null, name = null }) => {
  const { rows } = await db.query(
    `INSERT INTO chat_messages (user_id, conversation_id, role, content, tool_call_id, name)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [userId, conversationId, role, content, toolCallId, name]
  );
  return {
    _id: rows[0].id,
    userId: rows[0].user_id,
    conversationId: rows[0].conversation_id,
    role: rows[0].role,
    content: rows[0].content,
    toolCallId: rows[0].tool_call_id,
    name: rows[0].name,
    createdAt: rows[0].created_at,
  };
};

const getConversationHistory = async (userId, conversationId, limit = 15) => {
  const { rows } = await db.query(
    `SELECT * FROM chat_messages
     WHERE user_id = $1 AND conversation_id = $2
     ORDER BY created_at DESC
     LIMIT $3`,
    [userId, conversationId, limit]
  );
  return rows
    .reverse()
    .map((r) => ({
      _id: r.id,
      userId: r.user_id,
      conversationId: r.conversation_id,
      role: r.role,
      content: r.content,
      toolCallId: r.tool_call_id,
      name: r.name,
      createdAt: r.created_at,
    }));
};

const clearConversationHistory = async (userId, conversationId) => {
  await db.query('DELETE FROM chat_messages WHERE user_id = $1 AND conversation_id = $2', [
    userId,
    conversationId,
  ]);
};

module.exports = {
  saveMessage,
  getConversationHistory,
  clearConversationHistory,
};
