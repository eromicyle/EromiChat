const express = require('express');
const router = express.Router();
const {
  getAllItems,
  getItem,
  createItem,
  updateItem,
  markAsSold,
  deleteItem,
  getMyListings,
} = require('../controllers/marketplace.controller');
const { createItemValidator, updateItemValidator } = require('../middleware/validators/marketplace.validator');
const { protect } = require('../middleware/auth.middleware');

// GET  /api/marketplace               — browse all active listings
router.get('/', protect, getAllItems);

// GET  /api/marketplace/my-listings   — seller's own listings
router.get('/my-listings', protect, getMyListings);

// GET  /api/marketplace/:id           — single item detail
router.get('/:id', protect, getItem);

// POST /api/marketplace               — create listing
router.post('/', protect, createItemValidator, createItem);

// PUT  /api/marketplace/:id           — edit listing
router.put('/:id', protect, updateItemValidator, updateItem);

// PATCH /api/marketplace/:id/sold     — mark as sold
router.patch('/:id/sold', protect, markAsSold);

// DELETE /api/marketplace/:id         — remove listing
router.delete('/:id', protect, deleteItem);

module.exports = router;
