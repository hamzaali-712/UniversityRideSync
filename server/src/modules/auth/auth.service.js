const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const authRepository = require('./auth.repository');
const { sendOtpEmail } = require('../../utils/mailer');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const ApiError = require('../../utils/ApiError');
const ERROR = require('../../errors/errorCodes');
const { UNIVERSITY_EMAIL_DOMAIN, NODE_ENV } = require('../../config/env');

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 30;
const RESET_OTP_EXPIRY_MINUTES = 15;
const OTP_MAX_ATTEMPTS = 5;
const OTP_LOCK_MINUTES = 15;
const OTP_SALT_ROUNDS = 10;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const generateOtp = () => {
  const max = Math.pow(10, OTP_LENGTH);
  return String(crypto.randomInt(0, max)).padStart(OTP_LENGTH, '0');
};

/**
 * Derive university label from email domain when not supplied explicitly.
 */
const inferUniversityFromEmail = (email) => {
  const domain = email.split('@')[1]?.toLowerCase() || '';
  if (!domain) return null;
  const parts = domain.split('.');
  const clean = parts.filter((p) => !['edu', 'ac', 'pk', 'uk', 'us', 'student', 'mail'].includes(p));
  return (clean[0] || parts[0] || '').toUpperCase() || null;
};

/**
 * Strictly verify that email belongs to an allowed university domain.
 * Supports comma-separated rules in UNIVERSITY_EMAIL_DOMAIN (e.g. "@uet.edu.pk,.edu,.edu.pk").
 * In non-production without UNIVERSITY_EMAIL_DOMAIN set, defaults to academic domains (.edu, .edu.*, .ac.*).
 */
const assertUniversityEmail = (email) => {
  const emailParts = email.toLowerCase().trim().split('@');
  if (emailParts.length !== 2 || !emailParts[1]) {
    throw new ApiError(400, 'Invalid university email format', ERROR.VALIDATION_ERROR);
  }
  const emailDomain = emailParts[1];

  const configured = (UNIVERSITY_EMAIL_DOMAIN || '').trim();
  if (configured === '*') return;

  const rules = configured
    ? configured.split(',').map((r) => r.trim().toLowerCase()).filter(Boolean)
    : ['.edu', '.edu.pk', '.ac.uk', '.edu.au'];

  const isAllowed = rules.some((rule) => {
    if (rule.startsWith('@')) {
      return emailDomain === rule.slice(1);
    }
    if (rule.startsWith('.')) {
      return emailDomain.endsWith(rule) && emailDomain.length > rule.length;
    }
    return emailDomain === rule || emailDomain.endsWith(`.${rule}`);
  });

  if (!isAllowed) {
    const label = configured || 'verified academic (.edu / .edu.pk) domains';
    throw new ApiError(
      400,
      `Only university emails matching ${label} are allowed`,
      ERROR.VALIDATION_ERROR
    );
  }
};

const buildTokenPayload = (user) => ({
  sub: user._id.toString(),
  role: user.role,
});

const buildAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || null,
  profilePhoto: user.profilePhoto || null,
  university: user.university || null,
  department: user.department || null,
  graduationYear: user.graduationYear || null,
  bio: user.bio || null,
  vehicleDescription: user.vehicleDescription || null,
  role: user.role,
  isVerified: user.isVerified,
  averageRating: user.averageRating || 0,
  totalRatings: user.totalRatings || 0,
});

const issueSessionTokens = async (user) => {
  const payload = buildTokenPayload(user);
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await authRepository.setRefreshTokenHash(user._id, hashToken(refreshToken));
  return {
    accessToken,
    refreshToken,
    user: buildAuthUser(user),
  };
};

const register = async ({ name, email, password, phone, university, department, graduationYear }) => {
  assertUniversityEmail(email);

  const existing = await authRepository.findUserByEmail(email);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists', ERROR.DUPLICATE_RESOURCE);
  }

  const resolvedUniversity = university?.trim() || inferUniversityFromEmail(email);
  const user = await authRepository.createUser({
    name,
    email,
    password,
    phone,
    university: resolvedUniversity,
    department: department || null,
    graduationYear: graduationYear || null,
  });

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await authRepository.setOtp(user._id, otpHash, otpExpiry);

  try {
    await sendOtpEmail(email, otp, 'verification');
  } catch (mailErr) {
    console.error('[Auth] Failed to send OTP email:', mailErr.message);
    if (NODE_ENV === 'production') {
      await authRepository.deleteUserById(user._id);
      throw new ApiError(502, 'Could not deliver verification email. Please try again.', ERROR.INTERNAL_ERROR);
    }
  }

  return {
    message: `Verification OTP sent to ${email}. Please check your university inbox.`,
    userId: user._id,
  };
};

const verifyOtp = async ({ email, otp }) => {
  const user = await authRepository.findUserByEmail(email, '+otp +otpExpiry +otpAttempts +otpLockedUntil');
  if (!user) {
    throw new ApiError(404, 'No account found with this email', ERROR.NOT_FOUND);
  }

  if (user.isVerified) {
    throw new ApiError(400, 'Account is already verified', ERROR.ACCOUNT_ALREADY_VERIFIED);
  }

  if (user.otpLockedUntil && new Date() < user.otpLockedUntil) {
    throw new ApiError(429, 'Too many invalid OTP attempts. Please wait 15 minutes or request a new code.', ERROR.OTP_LOCKED);
  }

  if (!user.otp || !user.otpExpiry) {
    throw new ApiError(400, 'No pending OTP found. Please request a new one.', ERROR.INVALID_OTP);
  }

  if (new Date() > user.otpExpiry) {
    throw new ApiError(400, 'OTP has expired. Please request a new one.', ERROR.OTP_EXPIRED);
  }

  const isMatch = await bcrypt.compare(otp, user.otp);
  if (!isMatch) {
    const attempts = (user.otpAttempts || 0) + 1;
    const lockedUntil = attempts >= OTP_MAX_ATTEMPTS ? new Date(Date.now() + OTP_LOCK_MINUTES * 60 * 1000) : null;
    await authRepository.recordFailedOtpAttempt(user._id, attempts, lockedUntil);
    throw new ApiError(
      attempts >= OTP_MAX_ATTEMPTS ? 429 : 400,
      attempts >= OTP_MAX_ATTEMPTS
        ? 'Too many invalid OTP attempts. Please wait 15 minutes before retrying.'
        : 'Invalid OTP code',
      attempts >= OTP_MAX_ATTEMPTS ? ERROR.OTP_LOCKED : ERROR.INVALID_OTP
    );
  }

  const verifiedUser = await authRepository.clearOtpAndVerify(user._id);
  const session = await issueSessionTokens(verifiedUser);

  return {
    message: 'Email verified successfully. Welcome to UniRideSync!',
    ...session,
  };
};

const resendOtp = async ({ email }) => {
  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new ApiError(404, 'No account found with this email', ERROR.NOT_FOUND);
  }
  if (user.isVerified) {
    throw new ApiError(400, 'Account is already verified', ERROR.ACCOUNT_ALREADY_VERIFIED);
  }

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await authRepository.setOtp(user._id, otpHash, otpExpiry);

  try {
    await sendOtpEmail(email, otp, 'verification');
  } catch (mailErr) {
    console.error('[Auth] Failed to resend OTP email:', mailErr.message);
    if (NODE_ENV === 'production') {
      throw new ApiError(502, 'Could not deliver verification email. Please try again.', ERROR.INTERNAL_ERROR);
    }
  }

  return { message: `A new verification OTP has been sent to ${email}.` };
};

const forgotPassword = async ({ email }) => {
  const genericResponse = {
    message: 'If a verified account exists with this university email, a reset code has been sent.',
  };

  const user = await authRepository.findUserByEmail(email);
  if (!user || !user.isVerified) {
    return genericResponse;
  }

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  const otpExpiry = new Date(Date.now() + RESET_OTP_EXPIRY_MINUTES * 60 * 1000);
  await authRepository.setResetOtp(user._id, otpHash, otpExpiry);

  try {
    await sendOtpEmail(email, otp, 'reset');
  } catch (mailErr) {
    console.error('[Auth] Failed to send password reset email:', mailErr.message);
    if (NODE_ENV === 'production') {
      throw new ApiError(502, 'Could not send reset code. Please try again shortly.', ERROR.INTERNAL_ERROR);
    }
  }

  return genericResponse;
};

const resetPassword = async ({ email, otp, newPassword }) => {
  const user = await authRepository.findUserByEmail(email, '+resetOtp +resetOtpExpiry +resetOtpAttempts +password');
  if (!user || !user.resetOtp || !user.resetOtpExpiry) {
    throw new ApiError(400, 'Invalid or expired reset code', ERROR.INVALID_OTP);
  }

  if ((user.resetOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(429, 'Too many invalid reset attempts. Request a new reset code.', ERROR.OTP_LOCKED);
  }

  if (new Date() > user.resetOtpExpiry) {
    throw new ApiError(400, 'Reset code has expired. Please request a new one.', ERROR.OTP_EXPIRED);
  }

  const isMatch = await bcrypt.compare(otp, user.resetOtp);
  if (!isMatch) {
    await authRepository.recordFailedResetAttempt(user._id, (user.resetOtpAttempts || 0) + 1);
    throw new ApiError(400, 'Invalid reset code', ERROR.INVALID_OTP);
  }

  user.password = newPassword;
  user.resetOtp = undefined;
  user.resetOtpExpiry = undefined;
  user.resetOtpAttempts = 0;
  user.refreshTokenHash = null;
  await user.save();

  return { message: 'Password updated successfully. Please log in with your new password.' };
};

const login = async ({ email, password }) => {
  const user = await authRepository.findUserByEmail(email, '+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password', ERROR.INVALID_CREDENTIALS);
  }

  if (!user.isVerified) {
    throw new ApiError(403, 'Please verify your university email before logging in', ERROR.EMAIL_NOT_VERIFIED);
  }

  const passwordMatch = await user.comparePassword(password);
  if (!passwordMatch) {
    throw new ApiError(401, 'Invalid email or password', ERROR.INVALID_CREDENTIALS);
  }

  return issueSessionTokens(user);
};

const refreshAccessToken = async ({ refreshToken }) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', ERROR.TOKEN_INVALID);
  }

  const user = await authRepository.findUserById(decoded.sub, '+refreshTokenHash');
  if (!user || !user.isVerified || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new ApiError(401, 'Refresh token mismatch or session expired', ERROR.TOKEN_INVALID);
  }

  const payload = buildTokenPayload(user);
  const newAccessToken = signAccessToken(payload);
  const newRefreshToken = signRefreshToken(payload);
  await authRepository.setRefreshTokenHash(user._id, hashToken(newRefreshToken));

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (userId) => {
  await authRepository.setRefreshTokenHash(userId, null);
  return { message: 'Logged out successfully.' };
};

const getProfile = async (userId) => {
  const user = await authRepository.getPublicProfile(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR.NOT_FOUND);
  }
  return user;
};

const updateProfile = async (userId, updates) => {
  const allowed = ['name', 'phone', 'profilePhoto', 'university', 'department', 'graduationYear', 'bio', 'vehicleDescription'];
  const updateFields = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      updateFields[key] = updates[key] === '' ? null : updates[key];
    }
  }

  if (Object.keys(updateFields).length === 0) {
    throw new ApiError(400, 'No update fields provided', ERROR.VALIDATION_ERROR);
  }

  const updated = await authRepository.updateUserById(userId, updateFields);
  if (!updated) {
    throw new ApiError(404, 'User not found', ERROR.NOT_FOUND);
  }

  return buildAuthUser(updated);
};

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  login,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile,
  assertUniversityEmail,
};
