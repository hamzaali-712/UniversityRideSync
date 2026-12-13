const ApiError = require('../utils/ApiError');

/**
 * Validation middleware factory.
 * Express 5 defines `req.query` as a getter on the prototype; defining an own
 * property on `req` shadows it cleanly without throwing TypeError.
 *
 * @param {Object} schema  - Joi schema
 * @param {string} [target='body'] - 'body' | 'query' | 'params'
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const details = error.details.map((d) => d.message);
    return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', details));
  }

  if (target === 'query') {
    Object.defineProperty(req, 'query', {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    req[target] = value;
  }
  next();
};

module.exports = validate;
