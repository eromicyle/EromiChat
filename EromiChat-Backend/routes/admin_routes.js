const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth_middleware');
const {
  getAdminStats,
  getAdminUsers,
  getAdminUserDetail,
  updateUserRole,
  getAdminPosts,
  getSystemInfo,
} = require('../controllers/admin_controller');

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', getAdminStats);

// GET /api/admin/users
router.get('/users', getAdminUsers);

// GET /api/admin/users/:userId
router.get('/users/:userId', getAdminUserDetail);

// PATCH /api/admin/users/:userId/role
router.patch('/users/:userId/role', updateUserRole);

// GET /api/admin/posts
router.get('/posts', getAdminPosts);

// GET /api/admin/system
router.get('/system', getSystemInfo);

module.exports = router;
