const Joi = require('joi');

const objectIdParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    'string.hex': 'Invalid ride ID format',
    'string.length': 'Invalid ride ID format',
  }),
});

const createRideSchema = Joi.object({
  origin: Joi.string().trim().min(3).max(200).required().messages({
    'string.min': 'Origin must be at least 3 characters',
    'string.max': 'Origin cannot exceed 200 characters',
    'any.required': 'Origin is required',
  }),
  destination: Joi.string().trim().min(3).max(200).required().messages({
    'string.min': 'Destination must be at least 3 characters',
    'string.max': 'Destination cannot exceed 200 characters',
    'any.required': 'Destination is required',
  }),
  departureTime: Joi.date().iso().greater('now').required().messages({
    'date.base': 'Departure time must be a valid date',
    'date.iso': 'Departure time must be in ISO 8601 format',
    'date.greater': 'Departure time must be in the future',
    'any.required': 'Departure time is required',
  }),
  totalSeats: Joi.number().integer().min(1).max(8).required().messages({
    'number.min': 'Must offer at least 1 seat',
    'number.max': 'Cannot offer more than 8 seats',
    'any.required': 'Total seats is required',
  }),
  costShare: Joi.number().min(0).max(50000).default(0).optional(),
  ridePreference: Joi.string().valid('any', 'women_only', 'men_only').default('any').optional(),
  vehicleDescription: Joi.string().trim().max(150).optional().allow(null, ''),
  notes: Joi.string().trim().max(500).optional().allow(null, ''),
});

const updateRideSchema = Joi.object({
  origin: Joi.string().trim().min(3).max(200).optional(),
  destination: Joi.string().trim().min(3).max(200).optional(),
  departureTime: Joi.date().iso().greater('now').optional().messages({
    'date.greater': 'Departure time must be in the future',
  }),
  totalSeats: Joi.number().integer().min(1).max(8).optional(),
  costShare: Joi.number().min(0).max(50000).optional(),
  ridePreference: Joi.string().valid('any', 'women_only', 'men_only').optional(),
  vehicleDescription: Joi.string().trim().max(150).optional().allow(null, ''),
  notes: Joi.string().trim().max(500).optional().allow(null, ''),
}).min(1);

const listRidesSchema = Joi.object({
  status: Joi.string().valid('open', 'full', 'completed', 'cancelled', 'closed').optional(),
  origin: Joi.string().trim().max(200).optional(),
  destination: Joi.string().trim().max(200).optional(),
  date: Joi.date().iso().optional(),
  timeOfDay: Joi.string().valid('morning', 'afternoon', 'evening').optional(),
  minSeats: Joi.number().integer().min(1).max(8).optional(),
  maxCostShare: Joi.number().min(0).max(50000).optional(),
  ridePreference: Joi.string().valid('any', 'women_only', 'men_only').optional(),
  sort: Joi.string().valid('departure_asc', 'latest', 'cost_asc').default('departure_asc').optional(),
  page: Joi.number().integer().min(1).default(1).optional(),
  limit: Joi.number().integer().min(1).max(50).default(20).optional(),
});

module.exports = {
  objectIdParamSchema,
  createRideSchema,
  updateRideSchema,
  listRidesSchema,
};
