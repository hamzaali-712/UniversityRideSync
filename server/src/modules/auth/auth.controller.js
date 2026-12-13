const authService = require('./auth.service');
const ApiResponse = require('../../utils/ApiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(new ApiResponse(201, result, result.message));
});

const verifyOtp = asyncHandler(async (req, res) => {
  const result = await authService.verifyOtp(req.body);
  res.status(200).json(new ApiResponse(200, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    user: result.user,
  }, result.message));
});

const resendOtp = asyncHandler(async (req, res) => {
  const result = await authService.resendOtp(req.body);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json(new ApiResponse(200, result, 'Login successful'));
});

const refreshToken = asyncHandler(async (req, res) => {
  const result = await authService.refreshAccessToken(req.body);
  res.status(200).json(new ApiResponse(200, result, 'Token refreshed'));
});

const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout(req.user.sub);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.sub);
  res.status(200).json(new ApiResponse(200, user, 'Profile retrieved'));
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.sub, req.body);
  res.status(200).json(new ApiResponse(200, user, 'Profile updated'));
});

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  login,
  refreshToken,
  logout,
  getProfile,
  updateProfile,
};
