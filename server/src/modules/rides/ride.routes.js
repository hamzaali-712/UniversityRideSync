const express = require('express');
const router = express.Router();

const rideController = require('./ride.controller');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');

const {
  objectIdParamSchema,
  createRideSchema,
  updateRideSchema,
  listRidesSchema,
} = require('./ride.validator');

router.post('/', authenticate, validate(createRideSchema), rideController.createRide);
router.get('/', validate(listRidesSchema, 'query'), rideController.listRides);
router.get('/my', authenticate, rideController.getMyRides);
router.get('/:id', authenticate, validate(objectIdParamSchema, 'params'), rideController.getRideById);
router.patch(
  '/:id',
  authenticate,
  validate(objectIdParamSchema, 'params'),
  validate(updateRideSchema),
  rideController.updateRide
);
router.patch('/:id/cancel', authenticate, validate(objectIdParamSchema, 'params'), rideController.cancelRide);
router.patch('/:id/complete', authenticate, validate(objectIdParamSchema, 'params'), rideController.completeRide);

module.exports = router;
