const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function list(movieId) {
    return prisma.comments.findMany({ where: { movie_id: parseId(movieId, 'movie_id') }, include: { users: { select: { id: true, full_name: true } } }, orderBy: { created_at: 'desc' } });
}

async function create(userId, movieId, text) {
    if (typeof text !== 'string' || !text.trim() || text.length > 5000) throw httpError(400, 'comment_text is required and must be at most 5000 characters.');
    try { return await prisma.comments.create({ data: { user_id: parseId(userId), movie_id: parseId(movieId), comment_text: text.trim() }, include: { users: { select: { id: true, full_name: true } } } }); }
    catch (error) { throw handlePrismaError(error); }
}

async function update(userId, commentId, text) {
    if (typeof text !== 'string' || !text.trim() || text.length > 5000) throw httpError(400, 'comment_text is required and must be at most 5000 characters.');
    const result = await prisma.comments.updateMany({ where: { id: parseId(commentId), user_id: parseId(userId) }, data: { comment_text: text.trim(), updated_at: new Date() } });
    if (!result.count) throw httpError(404, 'Comment not found.');
    return prisma.comments.findUnique({ where: { id: Number(commentId) }, include: { users: { select: { id: true, full_name: true } } } });
}

async function remove(userId, commentId) {
    const result = await prisma.comments.deleteMany({ where: { id: parseId(commentId), user_id: parseId(userId) } });
    if (!result.count) throw httpError(404, 'Comment not found.');
}

module.exports = { list, create, update, remove };
