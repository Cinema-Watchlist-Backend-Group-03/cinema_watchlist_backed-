
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// REGISTER USER
const register = async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        // Check required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide full name, email, and password.'
            });
        }

        // Check password length
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters.'
            });
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Check if email already exists
        const existingUser = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered.'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Save user to database
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, full_name, email, created_at`,
            [full_name.trim(), normalizedEmail, passwordHash]
        );

        return res.status(201).json({
            success: true,
            message: 'User registered successfully.',
            data: {
                user: result.rows[0]
            }
        });

    } catch (error) {
        console.error('Register Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error.'
        });
    }
};

// LOGIN USER
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find user by email
        const result = await pool.query(
            `SELECT id, full_name, email, password_hash
             FROM users
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const user = result.rows[0];

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // Create JWT token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '7d'
            }
        );

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            data: {
                token,
                user: {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email
                }
            }
        });

    } catch (error) {
        console.error('Login Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error.'
        });
    }
};

// GET CURRENT USER
const getMe = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, full_name, email, created_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                user: result.rows[0]
            }
        });

    } catch (error) {
        console.error('Get Current User Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Internal server error.'
        });
    }
};

module.exports = {
    register,
    login,
    getMe
};
