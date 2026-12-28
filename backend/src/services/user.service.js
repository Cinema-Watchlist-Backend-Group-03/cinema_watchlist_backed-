const bcrypt = require('bcryptjs');
const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

const publicUser = { id: true, full_name: true, email: true, role: true, created_at: true, updated_at: true };
const allowedRoles = new Set(['user', 'admin', 'cinema_owner']);

function validateName(fullName) {
    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
        throw httpError(400, 'full_name must be between 2 and 100 characters.');
    }
    return fullName.trim();
}

function validateEmail(email) {
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw httpError(400, 'A valid email is required.');
    return email.trim().toLowerCase();
}

function validateRole(role) {
    if (!allowedRoles.has(role)) throw httpError(400, 'role must be user, admin, or cinema_owner.');
    return role;
}

async function list({ search, role, page = 1, limit = 20 } = {}) {
    const pageValue = Number(page);
    const limitValue = Number(limit);
    const safePage = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;
    const safeLimit = Number.isSafeInteger(limitValue) && limitValue > 0 ? Math.min(100, limitValue) : 20;
    const where = {};
    if (search) where.OR = [
        { full_name: { contains: String(search).trim(), mode: 'insensitive' } },
        { email: { contains: String(search).trim(), mode: 'insensitive' } },
    ];
    if (role) where.role = validateRole(role);
    const [items, total] = await prisma.$transaction([
        prisma.users.findMany({ where, select: publicUser, orderBy: { id: 'desc' }, skip: (safePage - 1) * safeLimit, take: safeLimit }),
        prisma.users.count({ where }),
    ]);
    return { items, page: safePage, limit: safeLimit, total };
}

async function getById(id) {
    const user = await prisma.users.findUnique({ where: { id: parseId(id, 'user_id') }, select: publicUser });
    if (!user) throw httpError(404, 'User not found.');
    return user;
}

async function create(input = {}) {
    if (typeof input.password !== 'string' || input.password.length < 8 || input.password.length > 72) throw httpError(400, 'password must be between 8 and 72 characters.');
    const role = input.role === undefined ? 'user' : validateRole(input.role);
    try {
        return await prisma.users.create({
            data: {
                full_name: validateName(input.full_name),
                email: validateEmail(input.email),
                password_hash: await bcrypt.hash(input.password, 12),
                role,
            },
            select: publicUser,
        });
    } catch (error) { throw handlePrismaError(error); }
}

async function update(id, input = {}) {
    const data = {};
    if (input.full_name !== undefined) data.full_name = validateName(input.full_name);
    if (input.email !== undefined) data.email = validateEmail(input.email);
    if (input.role !== undefined) data.role = validateRole(input.role);
    if (input.password !== undefined) {
        if (typeof input.password !== 'string' || input.password.length < 8 || input.password.length > 72) throw httpError(400, 'password must be between 8 and 72 characters.');
        data.password_hash = await bcrypt.hash(input.password, 12);
    }
    if (!Object.keys(data).length) throw httpError(400, 'Provide at least one user field to update.');
    data.updated_at = new Date();
    try { return await prisma.users.update({ where: { id: parseId(id, 'user_id') }, data, select: publicUser }); }
    catch (error) { throw handlePrismaError(error); }
}

async function updateMine(id, input = {}) {
    if (input.role !== undefined || input.password !== undefined) throw httpError(400, 'Update password through a dedicated password flow; users cannot change their own role.');
    return update(id, input);
}

async function remove(id, actingUserId) {
    const userId = parseId(id, 'user_id');
    if (userId === parseId(actingUserId, 'acting_user_id')) throw httpError(400, 'You cannot delete your own account from this endpoint.');
    try { await prisma.users.delete({ where: { id: userId } }); }
    catch (error) {
        if (error.code === 'P2003') throw httpError(409, 'User has related records and cannot be deleted.');
        throw handlePrismaError(error);
    }
}

module.exports = { list, getById, create, update, updateMine, remove };
