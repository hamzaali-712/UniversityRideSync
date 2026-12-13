const express = require('express');
const router = express.Router();

const requestController = require('./request.controller');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');

const {
  rideIdParamSchema,
  requestIdParamSchema,
  sendRequestSchema,
  listRequestsSchema,
  myRequestsSchema,
  updateRequestSchema,
} = require('./request.validator');

router.post(
  '/rides/:rideId/requests',
  authenticate,
  validate(rideIdParamSchema, 'params'),
  validate(sendRequestSchema),
  requestController.sendRequest
);

router.get(
  '/rides/:rideId/requests',
  authenticate,
  validate(rideIdParamSchema, 'params'),
  validate(listRequestsSchema, 'query'),
  requestController.listRequestsForRide
);

router.get(
  '/requests/mine',
  authenticate,
  validate(myRequestsSchema, 'query'),
  requestController.getMyRequests
);

router.patch(
  '/requests/:id',
  authenticate,
  validate(requestIdParamSchema, 'params'),
  validate(updateRequestSchema),
  requestController.updateRequestStatus
);

router.patch(
  '/requests/:id/withdraw',
  authenticate,
  validate(requestIdParamSchema, 'params'),
  requestController.withdrawRequest
);

module.exports = router;
