const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function create(userId, input = {}) {
    if (typeof input.message !== 'string' || !input.message.trim() || input.message.length > 10000) throw httpError(400, 'message is required and must be at most 10000 characters.');
    if (input.subject != null && (typeof input.subject !== 'string' || input.subject.length > 200)) throw httpError(400, 'subject must be at most 200 characters.');
    try { return await prisma.feedback.create({ data: { user_id: parseId(userId), subject: input.subject?.trim() || null, message: input.message.trim() } }); }
    catch (error) { throw handlePrismaError(error); }
}

async function listMine(userId) {
    return prisma.feedback.findMany({ where: { user_id: parseId(userId) }, orderBy: { created_at: 'desc' } });
}

async function listAll() {
    return prisma.feedback.findMany({ include: { users: { select: { id: true, full_name: true, email: true } } }, orderBy: { created_at: 'desc' } });
}

async function get(id) {
    const item = await prisma.feedback.findUnique({ where: { id: parseId(id) }, include: { users: { select: { id: true, full_name: true, email: true } } } });
    if (!item) throw httpError(404, 'Feedback not found.');
    return item;
}

async function remove(id) {
    try { await prisma.feedback.delete({ where: { id: parseId(id) } }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { create, listMine, listAll, get, remove };
