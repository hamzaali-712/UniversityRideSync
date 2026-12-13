const Joi = require('joi');

const rideIdParamSchema = Joi.object({
  rideId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'Invalid ride ID format',
    'string.length': 'Invalid ride ID format',
  }),
});

const requestIdParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    'string.hex': 'Invalid request ID format',
    'string.length': 'Invalid request ID format',
  }),
});

const sendRequestSchema = Joi.object({}).options({ allowUnknown: false });

const listRequestsSchema = Joi.object({
  status: Joi.string().valid('pending', 'accepted', 'rejected', 'withdrawn').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
});

const myRequestsSchema = Joi.object({
  status: Joi.string().valid('pending', 'accepted', 'rejected', 'withdrawn').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
});

const updateRequestSchema = Joi.object({
  action: Joi.string().valid('accept', 'reject').required().messages({
    'any.only': 'action must be "accept" or "reject"',
    'any.required': 'action is required',
  }),
});

module.exports = {
  rideIdParamSchema,
  requestIdParamSchema,
  sendRequestSchema,
  listRequestsSchema,
  myRequestsSchema,
  updateRequestSchema,
};
