const db = require('../../config/db');

const mapMessage = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    rideId: row.ride_id,
    senderId:
      row.sender_name !== undefined
        ? {
            _id: row.sender_id,
            id: row.sender_id,
            name: row.sender_name,
            profilePhoto: row.sender_profile_photo || null,
          }
        : row.sender_id,
    text: row.text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const createMessage = async ({ rideId, senderId, text }) => {
  const { rows } = await db.query(
    `INSERT INTO messages (ride_id, sender_id, text) VALUES ($1, $2, $3) RETURNING *`,
    [rideId, senderId, text]
  );
  const { rows: full } = await db.query(
    `SELECT m.*, u.name AS sender_name, u.profile_photo AS sender_profile_photo
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.id = $1 LIMIT 1`,
    [rows[0].id]
  );
  return mapMessage(full[0]);
};

const getMessagesByRide = async (rideId, { page = 1, limit = 50, after } = {}) => {
  const conditions = ['m.ride_id = $1'];
  const params = [rideId];
  let idx = 2;

  if (after) {
    conditions.push(`m.created_at > $${idx++}`);
    params.push(new Date(after));
  }

  const skip = after ? 0 : (page - 1) * limit;
  const where = conditions.join(' AND ');

  const [listRes, countRes] = await Promise.all([
    db.query(
      `SELECT m.*, u.name AS sender_name, u.profile_photo AS sender_profile_photo
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE ${where}
       ORDER BY m.created_at ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, skip]
    ),
    db.query('SELECT COUNT(*)::int AS total FROM messages WHERE ride_id = $1', [rideId]),
  ]);

  const total = Number(countRes.rows[0]?.total || 0);
  return {
    messages: listRes.rows.map(mapMessage),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

module.exports = {
  createMessage,
  getMessagesByRide,
};
