const express = require('express');
const router = express.Router();
const { getAllPlants, getPlantById, getCategories, addPlant, updatePlant, deletePlant } = require('../controllers/plant.controller');
const { requireAdmin } = require('../middleware/admin.middleware');
const upload = require('../middleware/upload.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Public routes
router.get('/', asyncHandler(getAllPlants));
router.get('/categories', asyncHandler(getCategories));
router.get('/:id', asyncHandler(getPlantById));

// Admin-only routes
router.post('/', requireAdmin, upload.single('image'), asyncHandler(addPlant));
router.put('/:id', requireAdmin, upload.single('image'), asyncHandler(updatePlant));
router.delete('/:id', requireAdmin, asyncHandler(deletePlant));

module.exports = router;
