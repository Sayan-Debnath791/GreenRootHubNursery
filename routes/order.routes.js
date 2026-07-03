const express = require('express');
const router = express.Router();
const { createOrder, getOrderById, getUserOrders, cancelOrder, requestCancellation } = require('../controllers/order.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.post('/', requireAuth, asyncHandler(createOrder));
router.get('/my-orders', requireAuth, asyncHandler(getUserOrders));
router.post('/:id/cancel', requireAuth, asyncHandler(cancelOrder));
router.post('/:id/request-cancellation', requireAuth, asyncHandler(requestCancellation));
router.get('/:id', requireAuth, asyncHandler(getOrderById));

module.exports = router;
