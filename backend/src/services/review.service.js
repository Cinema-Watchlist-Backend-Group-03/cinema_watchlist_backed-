const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function listReviews(movieId) {
    return prisma.reviews.findMany({ where: { movie_id: parseId(movieId, 'movie_id') }, include: { users: { select: { id: true, full_name: true } } }, orderBy: { created_at: 'desc' } });
}

async function createReview(userId, movieId, input = {}) {
    if (typeof input.review_text !== 'string' || !input.review_text.trim()) throw httpError(400, 'review_text is required.');
    if (input.review_title != null && (typeof input.review_title !== 'string' || input.review_title.length > 200)) throw httpError(400, 'review_title must be at most 200 characters.');
    try {
        return await prisma.reviews.create({ data: { user_id: parseId(userId), movie_id: parseId(movieId), review_title: input.review_title?.trim() || null, review_text: input.review_text.trim() }, include: { users: { select: { id: true, full_name: true } } } });
    } catch (error) { throw handlePrismaError(error); }
}

async function updateReview(userId, reviewId, input = {}) {
    const data = {};
    if (input.review_text !== undefined) {
        if (typeof input.review_text !== 'string' || !input.review_text.trim()) throw httpError(400, 'review_text cannot be empty.');
        data.review_text = input.review_text.trim();
    }
    if (input.review_title !== undefined) {
        if (input.review_title !== null && typeof input.review_title !== 'string') throw httpError(400, 'review_title must be text.');
        if (typeof input.review_title === 'string' && input.review_title.length > 200) throw httpError(400, 'review_title must be at most 200 characters.');
        data.review_title = input.review_title?.trim() || null;
    }
    if (!Object.keys(data).length) throw httpError(400, 'Provide review_title or review_text to update.');
    data.updated_at = new Date();
    const result = await prisma.reviews.updateMany({ where: { id: parseId(reviewId), user_id: parseId(userId) }, data });
    if (!result.count) throw httpError(404, 'Review not found.');
    return prisma.reviews.findUnique({ where: { id: Number(reviewId) } });
}

async function deleteReview(userId, reviewId) {
    const result = await prisma.reviews.deleteMany({ where: { id: parseId(reviewId), user_id: parseId(userId) } });
    if (!result.count) throw httpError(404, 'Review not found.');
}

async function listRatings(movieId) {
    const id = parseId(movieId, 'movie_id');
    const ratings = await prisma.ratings.findMany({ where: { movie_id: id }, include: { users: { select: { id: true, full_name: true } } }, orderBy: { created_at: 'desc' } });
    const average = ratings.length ? ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length : 0;
    return { average: Number(average.toFixed(2)), count: ratings.length, ratings };
}

function validateRating(value) {
    const rating = Number(value);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'rating must be an integer from 1 to 5.');
    return rating;
}

async function rate(userId, movieId, value) {
    try { return await prisma.ratings.create({ data: { user_id: parseId(userId), movie_id: parseId(movieId), rating: validateRating(value) } }); }
    catch (error) { if (error.code === 'P2002') throw httpError(409, 'You have already rated this movie.'); throw handlePrismaError(error); }
}

async function updateRating(userId, movieId, value) {
    const result = await prisma.ratings.updateMany({ where: { user_id: parseId(userId), movie_id: parseId(movieId) }, data: { rating: validateRating(value) } });
    if (!result.count) throw httpError(404, 'Rating not found.');
    return prisma.ratings.findFirst({ where: { user_id: Number(userId), movie_id: Number(movieId) } });
}

async function listMyRatings(userId) {
    return prisma.ratings.findMany({ where: { user_id: parseId(userId) }, include: { movies: true }, orderBy: { updated_at: 'desc' } });
}

module.exports = { listReviews, createReview, updateReview, deleteReview, listRatings, rate, updateRating, listMyRatings };
