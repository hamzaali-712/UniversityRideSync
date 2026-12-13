const db = require('../../config/db');

const mapDriverFromRow = (row) => {
  if (!row.driver_name && !row.driver_id) return row.driver_id;
  if (!row.driver_name) return row.driver_id;
  return {
    _id: row.driver_id,
    id: row.driver_id,
    name: row.driver_name,
    university: row.driver_university || null,
    department: row.driver_department || null,
    averageRating: Number(row.driver_average_rating || 0),
    totalRatings: Number(row.driver_total_ratings || 0),
    profilePhoto: row.driver_profile_photo || null,
    vehicleDescription: row.driver_vehicle_description || null,
    ...(row.driver_email ? { email: row.driver_email } : {}),
  };
};

const mapRide = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    driver: mapDriverFromRow(row),
    origin: row.origin,
    destination: row.destination,
    departureTime: row.departure_time,
    totalSeats: Number(row.total_seats),
    availableSeats: Number(row.available_seats),
    costShare: Number(row.cost_share || 0),
    ridePreference: row.ride_preference || 'any',
    universityDomain: row.university_domain || null,
    vehicleDescription: row.vehicle_description || null,
    notes: row.notes || null,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const RIDE_WITH_DRIVER_SELECT = `
  SELECT r.*,
    u.name AS driver_name,
    u.university AS driver_university,
    u.department AS driver_department,
    u.average_rating AS driver_average_rating,
    u.total_ratings AS driver_total_ratings,
    u.profile_photo AS driver_profile_photo,
    u.vehicle_description AS driver_vehicle_description
  FROM rides r
  LEFT JOIN users u ON u.id = r.driver_id
`;

const createRide = async (data) => {
  const {
    driver,
    origin,
    destination,
    departureTime,
    totalSeats,
    costShare = 0,
    ridePreference = 'any',
    universityDomain = null,
    vehicleDescription = null,
    notes = null,
  } = data;

  const { rows } = await db.query(
    `INSERT INTO rides (
      driver_id, origin, destination, departure_time, total_seats, available_seats,
      cost_share, ride_preference, university_domain, vehicle_description, notes
    )
    VALUES ($1, $2, $3, $4, $5, $5, $6, $7, $8, $9, $10)
    RETURNING *`,
    [
      driver,
      origin,
      destination,
      new Date(departureTime),
      Number(totalSeats),
      Number(costShare || 0),
      ridePreference || 'any',
      universityDomain || null,
      vehicleDescription || null,
      notes || null,
    ]
  );
  return mapRide(rows[0]);
};

const findRideById = async (id, populateDriver = false) => {
  const sql = populateDriver
    ? `${RIDE_WITH_DRIVER_SELECT} WHERE r.id = $1 LIMIT 1`
    : 'SELECT * FROM rides WHERE id = $1 LIMIT 1';
  const { rows } = await db.query(sql, [id]);
  return mapRide(rows[0]);
};

const findRideWithDriverEmail = async (id) => {
  const { rows } = await db.query(
    `SELECT r.*,
      u.name AS driver_name,
      u.email AS driver_email,
      u.university AS driver_university,
      u.department AS driver_department,
      u.average_rating AS driver_average_rating,
      u.total_ratings AS driver_total_ratings,
      u.profile_photo AS driver_profile_photo,
      u.vehicle_description AS driver_vehicle_description
    FROM rides r
    LEFT JOIN users u ON u.id = r.driver_id
    WHERE r.id = $1 LIMIT 1`,
    [id]
  );
  return mapRide(rows[0]);
};

const listRides = async (filters = {}, page = 1, limit = 20) => {
  const conditions = [];
  const params = [];
  let idx = 1;

  let statuses = ['open', 'full'];
  if (typeof filters.status === 'string') {
    statuses = [filters.status];
  } else if (filters.status && Array.isArray(filters.status.$in)) {
    statuses = filters.status.$in;
  }
  conditions.push(`r.status = ANY($${idx++}::text[])`);
  params.push(statuses);

  if (filters.origin) {
    conditions.push(`r.origin ILIKE $${idx++}`);
    params.push(`%${filters.origin.trim()}%`);
  }
  if (filters.destination) {
    conditions.push(`r.destination ILIKE $${idx++}`);
    params.push(`%${filters.destination.trim()}%`);
  }
  if (filters.ridePreference && filters.ridePreference !== 'any') {
    conditions.push(`r.ride_preference = $${idx++}`);
    params.push(filters.ridePreference);
  }
  if (filters.maxCostShare !== undefined && filters.maxCostShare !== null && filters.maxCostShare !== '') {
    conditions.push(`r.cost_share <= $${idx++}`);
    params.push(Number(filters.maxCostShare));
  }
  if (filters.date) {
    const start = new Date(filters.date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(filters.date);
    end.setHours(23, 59, 59, 999);
    conditions.push(`r.departure_time BETWEEN $${idx++} AND $${idx++}`);
    params.push(start, end);
  } else if (statuses.some((s) => s === 'open' || s === 'full')) {
    const graceCutoff = new Date(Date.now() - 15 * 60 * 1000);
    conditions.push(`r.departure_time >= $${idx++}`);
    params.push(graceCutoff);
  }

  if (filters.timeOfDay) {
    const ranges = { morning: [5, 11], afternoon: [12, 16], evening: [17, 23] };
    const range = ranges[filters.timeOfDay];
    if (range) {
      conditions.push(`EXTRACT(HOUR FROM r.departure_time) BETWEEN $${idx++} AND $${idx++}`);
      params.push(range[0], range[1]);
    }
  }

  if (filters.minSeats) {
    conditions.push(`r.available_seats >= $${idx++}`);
    params.push(Number(filters.minSeats));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortMap = {
    latest: 'r.created_at DESC',
    cost_asc: 'r.cost_share ASC, r.departure_time ASC',
    departure_asc: 'r.departure_time ASC',
  };
  const orderBy = sortMap[filters.sort] || sortMap.departure_asc;
  const skip = (page - 1) * limit;

  const listSql = `${RIDE_WITH_DRIVER_SELECT} ${whereClause} ORDER BY ${orderBy} LIMIT $${idx} OFFSET $${idx + 1}`;
  const countSql = `SELECT COUNT(*)::int AS total FROM rides r ${whereClause}`;

  const [listRes, countRes] = await Promise.all([
    db.query(listSql, [...params, limit, skip]),
    db.query(countSql, params),
  ]);

  const total = Number(countRes.rows[0]?.total || 0);
  return {
    rides: listRes.rows.map(mapRide),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

const UPDATE_FIELD_MAP = {
  origin: 'origin',
  destination: 'destination',
  departureTime: 'departure_time',
  totalSeats: 'total_seats',
  availableSeats: 'available_seats',
  costShare: 'cost_share',
  ridePreference: 'ride_preference',
  vehicleDescription: 'vehicle_description',
  notes: 'notes',
  status: 'status',
};

const updateRideById = async (id, updateFields) => {
  const sets = [];
  const params = [];
  let idx = 1;

  for (const [k, v] of Object.entries(updateFields)) {
    const col = UPDATE_FIELD_MAP[k];
    if (!col) continue;
    sets.push(`${col} = $${idx++}`);
    params.push(k === 'departureTime' ? new Date(v) : v);
  }
  if (sets.length === 0) return findRideById(id, true);

  sets.push('updated_at = NOW()');
  params.push(id);

  await db.query(`UPDATE rides SET ${sets.join(', ')} WHERE id = $${idx}`, params);
  return findRideById(id, true);
};

const decrementAvailableSeatsAtomic = async (id) => {
  const { rows } = await db.query(
    `UPDATE rides
     SET available_seats = available_seats - 1, updated_at = NOW()
     WHERE id = $1 AND status = 'open' AND available_seats > 0
     RETURNING *`,
    [id]
  );
  return mapRide(rows[0]);
};

const incrementAvailableSeatsAtomic = async (id) => {
  const { rows } = await db.query(
    `UPDATE rides
     SET available_seats = LEAST(total_seats, available_seats + 1),
         status = CASE WHEN status = 'full' THEN 'open' ELSE status END,
         updated_at = NOW()
     WHERE id = $1 AND status IN ('open', 'full')
     RETURNING *`,
    [id]
  );
  return mapRide(rows[0]);
};

const setRideStatus = async (id, status) => {
  const { rows } = await db.query(
    'UPDATE rides SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [status, id]
  );
  return mapRide(rows[0]);
};

const findRidesByDriver = async (driverId, limit = 100) => {
  const { rows } = await db.query(
    `${RIDE_WITH_DRIVER_SELECT} WHERE r.driver_id = $1 ORDER BY r.departure_time DESC LIMIT $2`,
    [driverId, limit]
  );
  return rows.map(mapRide);
};

const countCompletedByDriver = async (driverId) => {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS total FROM rides WHERE driver_id = $1 AND status IN ('closed', 'completed')`,
    [driverId]
  );
  return Number(rows[0]?.total || 0);
};

const countCompletedTrips = async (userId, acceptedRideIds) => {
  const ids = acceptedRideIds || [];
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM rides
     WHERE (driver_id = $1 OR id = ANY($2::uuid[]))
       AND status IN ('closed', 'completed')`,
    [userId, ids]
  );
  return Number(rows[0]?.total || 0);
};

const findHistoryRides = async (userId, acceptedRideIds, skip, limit) => {
  const ids = acceptedRideIds || [];
  const where = `(r.driver_id = $1 OR r.id = ANY($2::uuid[])) AND r.status IN ('closed', 'completed')`;
  const [listRes, countRes] = await Promise.all([
    db.query(
      `${RIDE_WITH_DRIVER_SELECT} WHERE ${where} ORDER BY r.departure_time DESC LIMIT $3 OFFSET $4`,
      [userId, ids, limit, skip]
    ),
    db.query(`SELECT COUNT(*)::int AS total FROM rides r WHERE ${where}`, [userId, ids]),
  ]);

  return {
    rides: listRes.rows.map(mapRide),
    total: Number(countRes.rows[0]?.total || 0),
  };
};

const closeExpiredRides = async (currentTime) => {
  const { rowCount } = await db.query(
    `UPDATE rides SET status = 'closed', updated_at = NOW()
     WHERE status IN ('open', 'full') AND departure_time < $1`,
    [currentTime]
  );
  return rowCount || 0;
};

const completeClosedRides = async (currentTime, bufferHours) => {
  const cutoffTime = new Date(currentTime.getTime() - Number(bufferHours) * 60 * 60 * 1000);
  const { rowCount } = await db.query(
    `UPDATE rides SET status = 'completed', updated_at = NOW()
     WHERE status = 'closed' AND departure_time < $1`,
    [cutoffTime]
  );
  return rowCount || 0;
};

module.exports = {
  createRide,
  findRideById,
  findRideWithDriverEmail,
  listRides,
  updateRideById,
  decrementAvailableSeatsAtomic,
  incrementAvailableSeatsAtomic,
  setRideStatus,
  findRidesByDriver,
  countCompletedByDriver,
  countCompletedTrips,
  findHistoryRides,
  closeExpiredRides,
  completeClosedRides,
};
