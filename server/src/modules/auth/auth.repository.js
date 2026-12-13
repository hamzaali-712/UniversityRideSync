const bcrypt = require('bcryptjs');
const db = require('../../config/db');

const BCRYPT_SALT_ROUNDS = 12;

const mapUser = (row, { includeSecrets = false } = {}) => {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    profilePhoto: row.profile_photo,
    university: row.university,
    department: row.department,
    graduationYear: row.graduation_year,
    bio: row.bio,
    vehicleDescription: row.vehicle_description,
    isVerified: Boolean(row.is_verified),
    role: row.role,
    averageRating: Number(row.average_rating || 0),
    totalRatings: Number(row.total_ratings || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includeSecrets) {
    user.password = row.password;
    user.otp = row.otp;
    user.otpExpiry = row.otp_expiry;
    user.otpAttempts = row.otp_attempts;
    user.otpLockedUntil = row.otp_locked_until;
    user.resetOtp = row.reset_otp;
    user.resetOtpExpiry = row.reset_otp_expiry;
    user.resetOtpAttempts = row.reset_otp_attempts;
    user.refreshTokenHash = row.refresh_token_hash;
  }
  return user;
};

const createUser = async ({ name, email, password, phone = null, university = null, department = null, graduationYear = null, isVerified = false }) => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password, phone, university, department, graduation_year, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [name, email.toLowerCase().trim(), passwordHash, phone || null, university || null, department || null, graduationYear || null, isVerified]
  );
  return mapUser(rows[0]);
};

const deleteUserById = async (id) => {
  await db.query('DELETE FROM users WHERE id = $1', [id]);
};

const findUserByEmail = async (email, projection = '') => {
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [
    email.toLowerCase().trim(),
  ]);
  return mapUser(rows[0], { includeSecrets: Boolean(projection) });
};

const findUserById = async (id, projection = '') => {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
  return mapUser(rows[0], { includeSecrets: Boolean(projection) });
};

const findAuthUserById = async (id) => {
  const { rows } = await db.query(
    'SELECT id, name, email, role, is_verified, university FROM users WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!rows[0]) return null;
  return {
    _id: rows[0].id,
    id: rows[0].id,
    name: rows[0].name,
    email: rows[0].email,
    role: rows[0].role,
    isVerified: Boolean(rows[0].is_verified),
    university: rows[0].university,
  };
};

const FIELD_MAP = {
  name: 'name',
  phone: 'phone',
  profilePhoto: 'profile_photo',
  university: 'university',
  department: 'department',
  graduationYear: 'graduation_year',
  bio: 'bio',
  vehicleDescription: 'vehicle_description',
  averageRating: 'average_rating',
  totalRatings: 'total_ratings',
};

const updateUserById = async (id, updateFields) => {
  const sets = [];
  const params = [];
  let idx = 1;

  for (const [key, val] of Object.entries(updateFields)) {
    const col = FIELD_MAP[key];
    if (!col) continue;
    sets.push(`${col} = $${idx++}`);
    params.push(val);
  }
  if (sets.length === 0) return findUserById(id);

  sets.push(`updated_at = NOW()`);
  params.push(id);

  const { rows } = await db.query(
    `UPDATE users SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
    params
  );
  return mapUser(rows[0]);
};

const setOtp = async (id, otpHash, expiry) => {
  await db.query(
    `UPDATE users SET otp = $1, otp_expiry = $2, otp_attempts = 0, otp_locked_until = NULL, updated_at = NOW() WHERE id = $3`,
    [otpHash, expiry, id]
  );
};

const recordFailedOtpAttempt = async (id, attempts, lockedUntil = null) => {
  if (lockedUntil) {
    await db.query(
      'UPDATE users SET otp_attempts = $1, otp_locked_until = $2, updated_at = NOW() WHERE id = $3',
      [attempts, lockedUntil, id]
    );
  } else {
    await db.query('UPDATE users SET otp_attempts = $1, updated_at = NOW() WHERE id = $2', [
      attempts,
      id,
    ]);
  }
};

const clearOtpAndVerify = async (id) => {
  const { rows } = await db.query(
    `UPDATE users
     SET is_verified = TRUE, otp = NULL, otp_expiry = NULL, otp_attempts = 0, otp_locked_until = NULL, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return mapUser(rows[0]);
};

const setResetOtp = async (id, otpHash, expiry) => {
  await db.query(
    `UPDATE users SET reset_otp = $1, reset_otp_expiry = $2, reset_otp_attempts = 0, updated_at = NOW() WHERE id = $3`,
    [otpHash, expiry, id]
  );
};

const recordFailedResetAttempt = async (id, attempts) => {
  await db.query('UPDATE users SET reset_otp_attempts = $1, updated_at = NOW() WHERE id = $2', [
    attempts,
    id,
  ]);
};

const updatePasswordAndClearReset = async (id, newPlainPassword) => {
  const passwordHash = await bcrypt.hash(newPlainPassword, BCRYPT_SALT_ROUNDS);
  await db.query(
    `UPDATE users
     SET password = $1, reset_otp = NULL, reset_otp_expiry = NULL, reset_otp_attempts = 0, refresh_token_hash = NULL, updated_at = NOW()
     WHERE id = $2`,
    [passwordHash, id]
  );
};

const setRefreshTokenHash = async (id, tokenHash) => {
  await db.query('UPDATE users SET refresh_token_hash = $1, updated_at = NOW() WHERE id = $2', [
    tokenHash,
    id,
  ]);
};

const getPublicProfile = async (id) => {
  return findUserById(id);
};

module.exports = {
  createUser,
  deleteUserById,
  findUserByEmail,
  findUserById,
  findAuthUserById,
  updateUserById,
  setOtp,
  recordFailedOtpAttempt,
  clearOtpAndVerify,
  setResetOtp,
  recordFailedResetAttempt,
  updatePasswordAndClearReset,
  setRefreshTokenHash,
  getPublicProfile,
};
