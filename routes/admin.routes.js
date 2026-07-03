const express = require('express');
const router = express.Router();
const {
  adminLogin, adminLogout, getDashboardStats,
  getAllOrders, updateOrderStatus, respondToCancellationRequest, deleteOrder,
  getAllUsers, deleteUser,
  getAIAnalytics, updateAISettings,
  getAllPlants
} = require('../controllers/admin.controller');
const { requireAdmin } = require('../middleware/admin.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Auth (no middleware needed)
router.post('/login', asyncHandler(adminLogin));
router.post('/logout', asyncHandler(adminLogout));

// Protected admin routes
router.get('/stats', requireAdmin, asyncHandler(getDashboardStats));

router.get('/orders', requireAdmin, asyncHandler(getAllOrders));
router.put('/orders/:id/status', requireAdmin, asyncHandler(updateOrderStatus));
router.put('/orders/:id/cancellation-request', requireAdmin, asyncHandler(respondToCancellationRequest));
router.delete('/orders/:id', requireAdmin, asyncHandler(deleteOrder));

router.get('/users', requireAdmin, asyncHandler(getAllUsers));
router.delete('/users/:id', requireAdmin, asyncHandler(deleteUser));

router.get('/plants', requireAdmin, asyncHandler(getAllPlants));

router.get('/ai/analytics', requireAdmin, asyncHandler(getAIAnalytics));
router.put('/ai/settings', requireAdmin, asyncHandler(updateAISettings));

module.exports = router;
