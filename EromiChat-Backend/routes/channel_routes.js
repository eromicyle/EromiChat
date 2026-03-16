const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth_middleware');
const { getAllChannels, getChannel, createChannel, updateChannel, deleteChannel } = require('../controllers/channel_controller');
const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  next();
};

const channelValidator = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters.'),
  body('description').optional().trim().isLength({ max: 300 }),
  body('type').isIn(['general', 'anonymous', 'marketplace', 'study', 'course']).withMessage('Invalid type.'),
  validate,
];

// GET /api/channels
router.get('/', protect, getAllChannels);

// GET /api/channels/:channelId
router.get('/:channelId', protect, getChannel);

// POST /api/channels  (admin only)
router.post('/', protect, adminOnly, channelValidator, createChannel);

// PUT /api/channels/:channelId  (admin only)
router.put('/:channelId', protect, adminOnly, updateChannel);

// DELETE /api/channels/:channelId  (admin only)
router.delete('/:channelId', protect, adminOnly, deleteChannel);

module.exports = router;
