const { body } = require('express-validator');

const registerValidator = [
    body('full_name').isString().trim().isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('password').isString().isLength({ min: 8, max: 72 })
        .withMessage('Password must be between 8 and 72 characters.'),
];

const loginValidator = [
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('password').isString().notEmpty().withMessage('Password is required.'),
];

module.exports = { registerValidator, loginValidator };
