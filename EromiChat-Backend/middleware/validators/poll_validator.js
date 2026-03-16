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

const createPollValidator = [
  body('channel_id')
    .notEmpty().withMessage('channel_id is required.')
    .isUUID().withMessage('channel_id must be a valid UUID.'),

  body('question')
    .trim()
    .notEmpty().withMessage('Poll question is required.')
    .isLength({ min: 5, max: 300 }).withMessage('Question must be 5–300 characters.'),

  body('options')
    .isArray({ min: 2, max: 10 }).withMessage('Provide between 2 and 10 options.'),

  body('options.*')
    .trim()
    .notEmpty().withMessage('Each option must be a non-empty string.')
    .isLength({ max: 200 }).withMessage('Each option must be under 200 characters.'),

  validate,
];

const votePollValidator = [
  body('option_id')
    .notEmpty().withMessage('option_id is required.')
    .isUUID().withMessage('option_id must be a valid UUID.'),

  validate,
];

module.exports = { createPollValidator, votePollValidator };
