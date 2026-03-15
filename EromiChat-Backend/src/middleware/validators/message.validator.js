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

const sendMessageValidator = [
  body('receiverId').notEmpty().isUUID().withMessage('Valid receiverId is required.'),
  body('content').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1–2000 characters.'),
  validate,
];

module.exports = { sendMessageValidator };
