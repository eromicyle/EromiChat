const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
  blockUser,
  unblockUser,
} = require('../controllers/user.controller');
const { updateProfileValidator } = require('../middleware/validators/user.validator');

// GET /api/user/profile  — my own profile
router.get('/profile', protect, getMyProfile);

// PUT /api/user/profile
router.put('/profile', protect, updateProfileValidator, updateMyProfile);

// GET /api/user/:username — public profile
router.get('/:username', protect, getPublicProfile);

// POST /api/user/:userId/block
router.post('/:userId/block', protect, blockUser);

// DELETE /api/user/:userId/block
router.delete('/:userId/block', protect, unblockUser);

module.exports = router;
