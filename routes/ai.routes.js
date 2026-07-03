const express = require('express');
const router  = express.Router();
const { chatHandler, identifyHandler, estimatePlantFromAnswers } = require('../controllers/ai.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// AI chat and plant identification are open to all visitors (guests + logged-in users)
router.post('/chat',     optionalAuth, asyncHandler(chatHandler));
router.post('/identify', optionalAuth, upload.single('image'), asyncHandler(identifyHandler));
router.post('/estimate', optionalAuth, asyncHandler(estimatePlantFromAnswers));

module.exports = router;
