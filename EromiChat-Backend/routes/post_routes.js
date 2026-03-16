const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth_middleware');
const { userRateLimiter } = require('../middleware/rateLimiter');
const {
  getChannelPosts,
  createPost,
  deletePost,
  votePost,
  addComment,
  getPostComments,
} = require('../controllers/post_controller');
const { createPostValidator, createCommentValidator, voteValidator } = require('../middleware/validators/post_validator');

// GET /api/posts/channel/:channelId
router.get('/channel/:channelId', protect, getChannelPosts);

// POST /api/posts (user-based rate limiting to prevent spam)
router.post('/', protect, userRateLimiter, createPostValidator, createPost);

// DELETE /api/posts/:postId
router.delete('/:postId', protect, deletePost);

// POST /api/posts/:postId/vote (user-based rate limiting)
router.post('/:postId/vote', protect, userRateLimiter, voteValidator, votePost);

// GET /api/posts/:postId/comments
router.get('/:postId/comments', protect, getPostComments);

// POST /api/posts/:postId/comments (user-based rate limiting to prevent spam)
router.post('/:postId/comments', protect, userRateLimiter, createCommentValidator, addComment);

module.exports = router;
