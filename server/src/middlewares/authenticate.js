const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const authRepository = require('../modules/auth/auth.repository');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication token missing', 'UNAUTHORIZED');
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token', 'UNAUTHORIZED');
  }

  const userId = decoded.sub || decoded.id;
  if (!userId) {
    throw new ApiError(401, 'Invalid token payload', 'UNAUTHORIZED');
  }

  const user = await authRepository.findAuthUserById(userId);
  if (!user || !user.isVerified) {
    throw new ApiError(401, 'Account not found or unverified', 'UNAUTHORIZED');
  }

  req.user = {
    sub: user._id.toString(),
    role: user.role,
    name: user.name,
    email: user.email,
    university: user.university || null,
  };
  next();
});

module.exports = authenticate;
