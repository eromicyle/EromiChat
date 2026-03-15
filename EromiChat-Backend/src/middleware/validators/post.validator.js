const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const createPostValidator = [
  body('channelId').notEmpty().isUUID().withMessage('Valid channelId is required.'),
  body('content').trim().isLength({ min: 1, max: 2000 }).withMessage('Content must be 1–2000 characters.'),
  body('is_anonymous').optional().isBoolean(),
  validate,
];

const createCommentValidator = [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1–1000 characters.'),
  body('is_anonymous').optional().isBoolean(),
  validate,
];

const voteValidator = [
  body('vote_type').isIn(['up', 'down']).withMessage("vote_type must be 'up' or 'down'."),
  validate,
];

module.exports = { createPostValidator, createCommentValidator, voteValidator };
