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

const createEventValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Description cannot exceed 3000 characters.'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Location cannot exceed 300 characters.'),

  body('event_date')
    .notEmpty().withMessage('Event date is required.')
    .isISO8601().withMessage('event_date must be a valid ISO 8601 date (e.g. 2025-06-15T14:00:00Z).'),

  validate,
];

const updateEventValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 }).withMessage('Title must be 1–200 characters.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Description cannot exceed 3000 characters.'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Location cannot exceed 300 characters.'),

  body('event_date')
    .optional()
    .isISO8601().withMessage('event_date must be a valid ISO 8601 date.'),

  validate,
];

module.exports = { createEventValidator, updateEventValidator };
