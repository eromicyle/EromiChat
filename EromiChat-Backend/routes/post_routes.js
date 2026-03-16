const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth_middleware');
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

// POST /api/posts
router.post('/', protect, createPostValidator, createPost);

// DELETE /api/posts/:postId
router.delete('/:postId', protect, deletePost);

// POST /api/posts/:postId/vote
router.post('/:postId/vote', protect, voteValidator, votePost);

// GET /api/posts/:postId/comments
router.get('/:postId/comments', protect, getPostComments);

// POST /api/posts/:postId/comments
router.post('/:postId/comments', protect, createCommentValidator, addComment);

module.exports = router;
