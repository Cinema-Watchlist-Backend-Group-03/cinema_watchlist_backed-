const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const env = require('../config/env');
const { httpError } = require('../utils/errors');
const { notifyAdmins } = require('./admin-notification.service');

function validateCredentials(input = {}, includeName = false) {
    if (includeName && (typeof input.full_name !== 'string' || !input.full_name.trim())) {
        throw httpError(400, 'Full name is required.');
    }
    if (typeof input.email !== 'string' || !input.email.trim()) {
        throw httpError(400, 'A valid email is required.');
    }
    if (typeof input.password !== 'string' || !input.password) {
        throw httpError(400, 'Password is required.');
    }
}

async function register(input = {}) {
    validateCredentials(input, true);
    if (input.password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');

    try {
        return await prisma.users.create({
            data: {
                full_name: input.full_name.trim(),
                email: input.email.trim().toLowerCase(),
                password_hash: await bcrypt.hash(input.password, 12),
            },
            select: { id: true, full_name: true, email: true, role: true, created_at: true },
        });
    } catch (error) {
        if (error.code === 'P2002') throw httpError(409, 'Email already registered.');
        throw error;
    }
}

async function login(input = {}) {
    validateCredentials(input);
    const email = input.email.trim().toLowerCase();
    const user = await prisma.users.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
        throw httpError(401, 'Invalid email or password.');
    }

    const publicUser = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn,
        algorithm: 'HS256',
    });

    if (user.role === 'user') {
        try {
            await notifyAdmins({
                title: 'Customer signed in',
                message: `${user.full_name} signed in to Cinema Watchlist.`,
                type: 'login',
            });
        } catch (error) {
            console.error('Could not create admin login notification:', error.message);
        }
    }

    return { token, user: publicUser };
}

async function getCurrentUser(id) {
    const user = await prisma.users.findUnique({
        where: { id: Number(id) },
        select: { id: true, full_name: true, email: true, role: true, created_at: true },
    });
    if (!user) throw httpError(404, 'User not found.');
    return user;
}

module.exports = { register, login, getCurrentUser };
