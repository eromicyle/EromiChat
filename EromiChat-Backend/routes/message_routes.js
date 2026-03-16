const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth_middleware');
const { sendMessage, getConversation, getInbox } = require('../controllers/message_controller');
const { sendMessageValidator } = require('../middleware/validators/message_validator');

// GET /api/messages/inbox
router.get('/inbox', protect, getInbox);

// GET /api/messages/:userId
router.get('/:userId', protect, getConversation);

// POST /api/messages
router.post('/', protect, sendMessageValidator, sendMessage);

module.exports = router;
