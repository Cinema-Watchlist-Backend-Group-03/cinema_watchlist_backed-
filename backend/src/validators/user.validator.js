const { body } = require('express-validator');

const createUserValidator = [
    body('full_name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('full_name must be between 2 and 100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('password').isString().isLength({ min: 8, max: 72 }).withMessage('password must be between 8 and 72 characters.'),
    body('role').optional().isIn(['user', 'admin', 'cinema_owner']).withMessage('role is invalid.'),
];

const updateUserValidator = [
    body('full_name').optional().isString().trim().isLength({ min: 2, max: 100 }).withMessage('full_name must be between 2 and 100 characters.'),
    body('email').optional().isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('password').optional().isString().isLength({ min: 8, max: 72 }).withMessage('password must be between 8 and 72 characters.'),
    body('role').optional().isIn(['user', 'admin', 'cinema_owner']).withMessage('role is invalid.'),
];

module.exports = { createUserValidator, updateUserValidator };
