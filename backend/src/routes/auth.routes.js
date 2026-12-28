
const express = require('express');
const router = express.Router();

const {
    register,
    login,
    getMe
} = require('../controllers/auth.controller');

const authenticateToken = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { registerValidator, loginValidator } = require('../validators/auth.validator');

// POST /api/auth/register
router.post('/register', registerValidator, validate, register);

// POST /api/auth/login
router.post('/login', loginValidator, validate, login);

// GET /api/auth/me
router.get('/me', authenticateToken, getMe);

module.exports = router;
