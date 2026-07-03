const express = require('express');
const router = express.Router();
const { sendVerificationOTP, verifyOTPAndLogin, getProfile, logout } = require('../controllers/auth.controller');
const asyncHandler = require('../middleware/asyncHandler');

// All routes open — profile returns { loggedIn: false } for guests
router.post('/send-otp',    asyncHandler(sendVerificationOTP));
router.post('/verify-otp',  asyncHandler(verifyOTPAndLogin));
router.get('/profile',      asyncHandler(getProfile));
router.post('/logout',      logout);

module.exports = router;
