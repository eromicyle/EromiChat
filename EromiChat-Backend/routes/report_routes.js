const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth_middleware');
const { createReport, getReports, resolveReport, banUser, unbanUser } = require('../controllers/report_controller');
const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

const reportValidator = [
  body('target_id').notEmpty().withMessage('target_id is required.'),
  body('target_type').isIn(['post', 'comment', 'user', 'message']).withMessage('Invalid target_type.'),
  body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Reason must be 5–500 characters.'),
  validate,
];

// POST /api/reports
router.post('/', protect, reportValidator, createReport);

// Admin routes
// GET /api/reports
router.get('/', protect, adminOnly, getReports);

// PATCH /api/reports/:reportId
router.patch('/:reportId', protect, adminOnly, resolveReport);

// POST /api/reports/ban/:userId
router.post('/ban/:userId', protect, adminOnly, banUser);

// POST /api/reports/unban/:userId
router.post('/unban/:userId', protect, adminOnly, unbanUser);

module.exports = router;
