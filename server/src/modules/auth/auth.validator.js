const Joi = require('joi');

const passwordSchema = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .required()
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, and one number',
    'string.min': 'Password must be at least 8 characters',
    'string.max': 'Password must not exceed 128 characters',
    'any.required': 'Password is required',
  });

const otpFieldSchema = Joi.string()
  .length(6)
  .pattern(/^\d+$/)
  .required()
  .messages({
    'string.length': 'OTP must be exactly 6 digits',
    'string.pattern.base': 'OTP must contain only digits',
    'any.required': 'OTP is required',
  });

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.min': 'Name must be at least 2 characters',
    'string.max': 'Name cannot exceed 80 characters',
    'any.required': 'Name is required',
  }),
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required().messages({
    'string.email': 'A valid email address is required',
    'any.required': 'Email is required',
  }),
  password: passwordSchema,
  phone: Joi.string()
    .pattern(/^\+?[\d\s\-()]{7,20}$/)
    .optional()
    .allow(null, '')
    .messages({
      'string.pattern.base': 'Phone number format is invalid',
    }),
  university: Joi.string().trim().max(100).optional().allow(null, ''),
  department: Joi.string().trim().max(80).optional().allow(null, ''),
  graduationYear: Joi.string().trim().max(20).optional().allow(null, ''),
});

const verifyOtpSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
  otp: otpFieldSchema,
});

const resendOtpSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
  otp: otpFieldSchema,
  newPassword: passwordSchema,
});

const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
  password: Joi.string().required().messages({ 'any.required': 'Password is required' }),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'any.required': 'Refresh token is required',
  }),
});

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).optional(),
  phone: Joi.string()
    .pattern(/^\+?[\d\s\-()]{7,20}$/)
    .optional()
    .allow(null, '')
    .messages({
      'string.pattern.base': 'Phone number format is invalid',
    }),
  profilePhoto: Joi.string()
    .uri({ scheme: ['https'] })
    .optional()
    .allow(null, '')
    .messages({
      'string.uri': 'Profile photo must be a valid HTTPS URL',
    }),
  university: Joi.string().trim().max(100).optional().allow(null, ''),
  department: Joi.string().trim().max(80).optional().allow(null, ''),
  graduationYear: Joi.string().trim().max(20).optional().allow(null, ''),
  bio: Joi.string().trim().max(300).optional().allow(null, ''),
  vehicleDescription: Joi.string().trim().max(150).optional().allow(null, ''),
}).min(1);

module.exports = {
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  updateProfileSchema,
};
