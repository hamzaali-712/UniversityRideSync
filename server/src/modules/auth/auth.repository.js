const User = require('./user.model');

const createUser = async (data) => {
  const user = new User(data);
  return user.save();
};

const deleteUserById = async (id) => {
  return User.findByIdAndDelete(id);
};

const findUserByEmail = async (email, projection = '') => {
  return User.findOne({ email: email.toLowerCase() }).select(projection);
};

const findUserById = async (id, projection = '') => {
  return User.findById(id).select(projection);
};

const findAuthUserById = async (id) => {
  return User.findById(id).select('name email role isVerified university').lean();
};

const updateUserById = async (id, updateFields) => {
  return User.findByIdAndUpdate(id, updateFields, {
    new: true,
    runValidators: true,
  });
};

const setOtp = async (id, otpHash, expiry) => {
  return User.findByIdAndUpdate(id, {
    otp: otpHash,
    otpExpiry: expiry,
    otpAttempts: 0,
    otpLockedUntil: null,
  });
};

const recordFailedOtpAttempt = async (id, attempts, lockedUntil = null) => {
  return User.findByIdAndUpdate(id, {
    otpAttempts: attempts,
    ...(lockedUntil ? { otpLockedUntil: lockedUntil } : {}),
  });
};

const clearOtpAndVerify = async (id) => {
  return User.findByIdAndUpdate(
    id,
    {
      isVerified: true,
      otp: undefined,
      otpExpiry: undefined,
      otpAttempts: 0,
      otpLockedUntil: null,
    },
    { new: true }
  );
};

const setResetOtp = async (id, otpHash, expiry) => {
  return User.findByIdAndUpdate(id, {
    resetOtp: otpHash,
    resetOtpExpiry: expiry,
    resetOtpAttempts: 0,
  });
};

const recordFailedResetAttempt = async (id, attempts) => {
  return User.findByIdAndUpdate(id, { resetOtpAttempts: attempts });
};

const clearResetOtp = async (id) => {
  return User.findByIdAndUpdate(id, {
    resetOtp: undefined,
    resetOtpExpiry: undefined,
    resetOtpAttempts: 0,
  });
};

const setRefreshTokenHash = async (id, tokenHash) => {
  return User.findByIdAndUpdate(id, { refreshTokenHash: tokenHash });
};

const getPublicProfile = async (id) => {
  return User.findById(id)
    .select('-password -otp -otpExpiry -otpAttempts -otpLockedUntil -resetOtp -resetOtpExpiry -resetOtpAttempts -refreshTokenHash')
    .lean();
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
  clearResetOtp,
  setRefreshTokenHash,
  getPublicProfile,
};
