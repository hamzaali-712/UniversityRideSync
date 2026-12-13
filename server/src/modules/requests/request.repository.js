const db = require('../../config/db');

const mapRequest = (row) => {
  if (!row) return null;
  const rider =
    row.rider_name !== undefined
      ? {
          _id: row.rider_id,
          id: row.rider_id,
          name: row.rider_name,
          email: row.rider_email,
          university: row.rider_university || null,
          department: row.rider_department || null,
          profilePhoto: row.rider_profile_photo || null,
          averageRating: Number(row.rider_average_rating || 0),
          totalRatings: Number(row.rider_total_ratings || 0),
        }
      : row.rider_id;

  const ride =
    row.ride_origin !== undefined
      ? {
          _id: row.ride_id,
          id: row.ride_id,
          origin: row.ride_origin,
          destination: row.ride_destination,
          departureTime: row.ride_departure_time,
          driver:
            row.ride_driver_name !== undefined
              ? {
                  _id: row.ride_driver_id,
                  id: row.ride_driver_id,
                  name: row.ride_driver_name,
                  university: row.ride_driver_university || null,
                  department: row.ride_driver_department || null,
                  averageRating: Number(row.ride_driver_average_rating || 0),
                  totalRatings: Number(row.ride_driver_total_ratings || 0),
                  profilePhoto: row.ride_driver_profile_photo || null,
                }
              : row.ride_driver_id,
          availableSeats: Number(row.ride_available_seats),
          totalSeats: Number(row.ride_total_seats || 1),
          costShare: Number(row.ride_cost_share || 0),
          ridePreference: row.ride_preference || 'any',
          vehicleDescription: row.ride_vehicle_description || null,
          status: row.ride_status,
        }
      : row.ride_id;

  return {
    _id: row.id,
    id: row.id,
    riderId: rider,
    rideId: ride,
    status: row.status,
    requestedAt: row.requested_at,
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const appendHistory = (currentHistory, status) => {
  const list = Array.isArray(currentHistory) ? currentHistory : [];
  return JSON.stringify([...list, { status, changedAt: new Date().toISOString() }]);
};

const createRequest = async ({ riderId, rideId }) => {
  const history = appendHistory([], 'pending');
  const { rows } = await db.query(
    `INSERT INTO ride_requests (rider_id, ride_id, status, status_history)
     VALUES ($1, $2, 'pending', $3::jsonb)
     RETURNING *`,
    [riderId, rideId, history]
  );
  return mapRequest(rows[0]);
};

const reopenWithdrawnRequest = async (id) => {
  const { rows: existing } = await db.query(
    'SELECT status_history FROM ride_requests WHERE id = $1 AND status = $2 LIMIT 1',
    [id, 'withdrawn']
  );
  if (!existing[0]) return null;

  const nextHistory = appendHistory(existing[0].status_history, 'pending');
  const { rows } = await db.query(
    `UPDATE ride_requests
     SET status = 'pending',
         requested_at = NOW(),
         status_history = $2::jsonb,
         updated_at = NOW()
     WHERE id = $1 AND status = 'withdrawn'
     RETURNING *`,
    [id, nextHistory]
  );
  return mapRequest(rows[0]);
};

const findRequestById = async (id) => {
  const { rows } = await db.query(
    `SELECT rr.*,
      u.name AS rider_name, u.email AS rider_email,
      r.origin AS ride_origin, r.destination AS ride_destination,
      r.departure_time AS ride_departure_time, r.driver_id AS ride_driver_id,
      r.available_seats AS ride_available_seats, r.total_seats AS ride_total_seats,
      r.status AS ride_status
     FROM ride_requests rr
     JOIN users u ON u.id = rr.rider_id
     JOIN rides r ON r.id = rr.ride_id
     WHERE rr.id = $1 LIMIT 1`,
    [id]
  );
  return mapRequest(rows[0]);
};

const findExistingRequest = async (riderId, rideId) => {
  const { rows } = await db.query(
    'SELECT * FROM ride_requests WHERE rider_id = $1 AND ride_id = $2 LIMIT 1',
    [riderId, rideId]
  );
  return mapRequest(rows[0]);
};

const listRequestsByRide = async (rideId, filters = {}, page = 1, limit = 20) => {
  const conditions = ['rr.ride_id = $1'];
  const params = [rideId];
  let idx = 2;

  if (filters.status) {
    conditions.push(`rr.status = $${idx++}`);
    params.push(filters.status);
  }

  const where = conditions.join(' AND ');
  const skip = (page - 1) * limit;

  const [listRes, countRes] = await Promise.all([
    db.query(
      `SELECT rr.*,
        u.name AS rider_name, u.university AS rider_university,
        u.department AS rider_department, u.profile_photo AS rider_profile_photo,
        u.average_rating AS rider_average_rating, u.total_ratings AS rider_total_ratings
       FROM ride_requests rr
       JOIN users u ON u.id = rr.rider_id
       WHERE ${where}
       ORDER BY rr.requested_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, skip]
    ),
    db.query(`SELECT COUNT(*)::int AS total FROM ride_requests rr WHERE ${where}`, params),
  ]);

  const total = Number(countRes.rows[0]?.total || 0);
  return {
    requests: listRes.rows.map(mapRequest),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

const listRequestsByRider = async (riderId, filters = {}, page = 1, limit = 20) => {
  const conditions = ['rr.rider_id = $1'];
  const params = [riderId];
  let idx = 2;

  if (filters.status) {
    conditions.push(`rr.status = $${idx++}`);
    params.push(filters.status);
  }

  const where = conditions.join(' AND ');
  const skip = (page - 1) * limit;

  const [listRes, countRes] = await Promise.all([
    db.query(
      `SELECT rr.*,
        r.origin AS ride_origin, r.destination AS ride_destination,
        r.departure_time AS ride_departure_time, r.driver_id AS ride_driver_id,
        r.available_seats AS ride_available_seats, r.total_seats AS ride_total_seats,
        r.cost_share AS ride_cost_share, r.ride_preference AS ride_preference,
        r.vehicle_description AS ride_vehicle_description, r.status AS ride_status,
        d.name AS ride_driver_name, d.university AS ride_driver_university,
        d.department AS ride_driver_department, d.average_rating AS ride_driver_average_rating,
        d.total_ratings AS ride_driver_total_ratings, d.profile_photo AS ride_driver_profile_photo
       FROM ride_requests rr
       JOIN rides r ON r.id = rr.ride_id
       JOIN users d ON d.id = r.driver_id
       WHERE ${where}
       ORDER BY rr.requested_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, skip]
    ),
    db.query(`SELECT COUNT(*)::int AS total FROM ride_requests rr WHERE ${where}`, params),
  ]);

  const total = Number(countRes.rows[0]?.total || 0);
  return {
    requests: listRes.rows.map(mapRequest),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

const claimPendingRequest = async (id, status) => {
  const { rows: existing } = await db.query(
    `SELECT status_history FROM ride_requests WHERE id = $1 AND status = 'pending' LIMIT 1`,
    [id]
  );
  if (!existing[0]) return null;

  const nextHistory = appendHistory(existing[0].status_history, status);
  const { rows } = await db.query(
    `UPDATE ride_requests
     SET status = $2,
         status_history = $3::jsonb,
         updated_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [id, status, nextHistory]
  );
  if (!rows[0]) return null;
  return findRequestById(id);
};

const claimWithdrawRequest = async (id, riderId) => {
  const { rows: existing } = await db.query(
    'SELECT status, status_history FROM ride_requests WHERE id = $1 AND rider_id = $2 LIMIT 1',
    [id, riderId]
  );
  if (!existing[0] || !['pending', 'accepted'].includes(existing[0].status)) {
    return null;
  }

  const prevStatus = existing[0].status;
  const nextHistory = appendHistory(existing[0].status_history, 'withdrawn');
  const { rows } = await db.query(
    `UPDATE ride_requests
     SET status = 'withdrawn',
         status_history = $3::jsonb,
         updated_at = NOW()
     WHERE id = $1 AND rider_id = $2 AND status IN ('pending', 'accepted')
     RETURNING *`,
    [id, riderId, nextHistory]
  );
  if (!rows[0]) return null;
  return { ...mapRequest(rows[0]), status: prevStatus };
};

const cancelRequestsForRide = async (rideId) => {
  const { rows: affected } = await db.query(
    `SELECT rr.id, rr.status, rr.status_history, u.email
     FROM ride_requests rr
     JOIN users u ON u.id = rr.rider_id
     WHERE rr.ride_id = $1 AND rr.status IN ('pending', 'accepted')`,
    [rideId]
  );

  for (const row of affected) {
    const nextHistory = appendHistory(row.status_history, 'rejected');
    await db.query(
      `UPDATE ride_requests SET status = 'rejected', status_history = $2::jsonb, updated_at = NOW() WHERE id = $1`,
      [row.id, nextHistory]
    );
  }

  return affected.filter((r) => r.status === 'accepted').map((r) => r.email).filter(Boolean);
};

const getAcceptedRideIdsForRider = async (riderId) => {
  const { rows } = await db.query(
    `SELECT ride_id FROM ride_requests WHERE rider_id = $1 AND status = 'accepted'`,
    [riderId]
  );
  return rows.map((r) => r.ride_id);
};

module.exports = {
  createRequest,
  reopenWithdrawnRequest,
  findRequestById,
  findExistingRequest,
  listRequestsByRide,
  listRequestsByRider,
  claimPendingRequest,
  claimWithdrawRequest,
  cancelRequestsForRide,
  getAcceptedRideIdsForRider,
};
