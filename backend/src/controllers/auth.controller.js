const authService = require('../services/auth.service');
const { success } = require('../utils/response');

async function register(req, res) {
    const user = await authService.register(req.body);
    return success(res, 201, 'User registered successfully.', { user });
}

async function login(req, res) {
    const result = await authService.login(req.body);
    return success(res, 200, 'Login successful.', result);
}

async function getMe(req, res) {
    const user = await authService.getCurrentUser(req.user.id);
    return success(res, 200, 'Current user loaded.', { user });
}

module.exports = { register, login, getMe };
