const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  createPoll,
  getPoll,
  votePoll,
  getChannelPolls,
  deletePoll,
} = require('../controllers/poll.controller');
const { createPollValidator, votePollValidator } = require('../middleware/validators/poll.validator');

// POST   /api/polls                        — create a poll
router.post('/', protect, createPollValidator, createPoll);

// GET    /api/polls/channel/:channelId     — all polls in a channel
router.get('/channel/:channelId', protect, getChannelPolls);

// GET    /api/polls/:pollId                — single poll + live results
router.get('/:pollId', protect, getPoll);

// POST   /api/polls/:pollId/vote           — cast a vote
router.post('/:pollId/vote', protect, votePollValidator, votePoll);

// DELETE /api/polls/:pollId                — delete poll (creator or admin)
router.delete('/:pollId', protect, deletePoll);

module.exports = router;
