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

const updateProfileValidator = [
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Bio must be under 300 characters.'),

  body('courses')
    .optional()
    .isArray({ max: 10 }).withMessage('Courses must be an array with max 10 items.'),

  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Department must be under 100 characters.'),

  validate,
];

module.exports = { updateProfileValidator };
