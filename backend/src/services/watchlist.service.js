const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function list(userId) {
    return prisma.watchlist_items.findMany({
        where: { user_id: parseId(userId, 'user_id') },
        include: { movies: true },
        orderBy: { added_at: 'desc' },
    });
}

async function add(userId, movieId) {
    try {
        return await prisma.watchlist_items.create({
            data: { user_id: parseId(userId, 'user_id'), movie_id: parseId(movieId, 'movie_id') },
            include: { movies: true },
        });
    } catch (error) {
        if (error.code === 'P2002') throw httpError(409, 'Movie is already in your watchlist.');
        throw handlePrismaError(error);
    }
}

async function remove(userId, movieId) {
    const result = await prisma.watchlist_items.deleteMany({
        where: { user_id: parseId(userId, 'user_id'), movie_id: parseId(movieId, 'movie_id') },
    });
    if (!result.count) throw httpError(404, 'Watchlist item not found.');
}

module.exports = { list, add, remove };
