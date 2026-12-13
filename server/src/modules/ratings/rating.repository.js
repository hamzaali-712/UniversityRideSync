const db = require('../../config/db');

const mapRating = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    rideId:
      row.ride_origin !== undefined
        ? {
            _id: row.ride_id,
            id: row.ride_id,
            origin: row.ride_origin,
            destination: row.ride_destination,
            departureTime: row.ride_departure_time,
          }
        : row.ride_id,
    raterId:
      row.rater_name !== undefined
        ? {
            _id: row.rater_id,
            id: row.rater_id,
            name: row.rater_name,
            profilePhoto: row.rater_profile_photo || null,
            university: row.rater_university || null,
          }
        : row.rater_id,
    rateeId: row.ratee_id,
    score: Number(row.score),
    comment: row.comment || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const createRating = async ({ rideId, raterId, rateeId, score, comment = null }) => {
  const { rows } = await db.query(
    `INSERT INTO ratings (ride_id, rater_id, ratee_id, score, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [rideId, raterId, rateeId, score, comment || null]
  );
  return mapRating(rows[0]);
};

const getRatingsForUser = async (userId, { page = 1, limit = 20 }) => {
  const parsedPage = parseInt(page, 10) || 1;
  const parsedLimit = parseInt(limit, 10) || 20;
  const skip = (parsedPage - 1) * parsedLimit;

  const [listRes, countRes] = await Promise.all([
    db.query(
      `SELECT rt.*,
        u.name AS rater_name, u.profile_photo AS rater_profile_photo, u.university AS rater_university,
        r.origin AS ride_origin, r.destination AS ride_destination, r.departure_time AS ride_departure_time
       FROM ratings rt
       JOIN users u ON u.id = rt.rater_id
       JOIN rides r ON r.id = rt.ride_id
       WHERE rt.ratee_id = $1
       ORDER BY rt.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, parsedLimit, skip]
    ),
    db.query('SELECT COUNT(*)::int AS total FROM ratings WHERE ratee_id = $1', [userId]),
  ]);

  const total = Number(countRes.rows[0]?.total || 0);
  return {
    ratings: listRes.rows.map(mapRating),
    total,
    page: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
  };
};

const getAggregateRating = async (userId) => {
  const { rows } = await db.query(
    `SELECT COALESCE(AVG(score), 0) AS avg_score, COUNT(*)::int AS cnt
     FROM ratings
     WHERE ratee_id = $1`,
    [userId]
  );
  const count = Number(rows[0]?.cnt || 0);
  const averageScore = count > 0 ? Number(Number(rows[0].avg_score).toFixed(2)) : 0;
  return { averageScore, count };
};

const findExistingRating = async (rideId, raterId, rateeId) => {
  const { rows } = await db.query(
    'SELECT * FROM ratings WHERE ride_id = $1 AND rater_id = $2 AND ratee_id = $3 LIMIT 1',
    [rideId, raterId, rateeId]
  );
  return mapRating(rows[0]);
};

const getSubmittedRatingsForRides = async (raterId, rideIds) => {
  if (!rideIds || rideIds.length === 0) return [];
  const { rows } = await db.query(
    `SELECT * FROM ratings WHERE rater_id = $1 AND ride_id = ANY($2::uuid[])`,
    [raterId, rideIds]
  );
  return rows.map(mapRating);
};

module.exports = {
  createRating,
  getRatingsForUser,
  getAggregateRating,
  findExistingRating,
  getSubmittedRatingsForRides,
};
