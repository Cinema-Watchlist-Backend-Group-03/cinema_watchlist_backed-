const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

const movieInclude = { movie_genres: { include: { genres: true } }, showtimes: { orderBy: [{ show_date: 'asc' }, { start_time: 'asc' }] } };

function normalizeMovieInput(input, partial = false) {
    const data = {};
    for (const key of ['title', 'description', 'genre', 'poster_url']) {
        if (input[key] !== undefined) {
            if (typeof input[key] !== 'string' && input[key] !== null) throw httpError(400, `${key} must be text.`);
            data[key] = typeof input[key] === 'string' ? input[key].trim() : null;
        }
    }
    if (!partial && (!data.title || data.title.length > 200)) throw httpError(400, 'Title is required and must be at most 200 characters.');
    if (data.title !== undefined && (!data.title || data.title.length > 200)) throw httpError(400, 'Title must be between 1 and 200 characters.');
    if (input.duration !== undefined) {
        const duration = Number(input.duration);
        if (!Number.isInteger(duration) || duration < 1 || duration > 1000) throw httpError(400, 'Duration must be a positive number of minutes.');
        data.duration = duration;
    }
    if (input.release_date !== undefined) {
        const date = new Date(input.release_date);
        if (Number.isNaN(date.getTime())) throw httpError(400, 'release_date must be a valid date.');
        data.release_date = date;
    }
    return data;
}

function normalizeGenreIds(value) {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) throw httpError(400, 'genre_ids must be an array.');
    return [...new Set(value.map((id) => parseId(id, 'genre_id')))];
}

async function listMovies({ search, genre, page = 1, limit = 20 } = {}) {
    const requestedPage = Number(page);
    const requestedLimit = Number(limit);
    const safePage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const safeLimit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? Math.min(100, requestedLimit) : 20;
    const where = {};
    if (search) where.title = { contains: String(search).trim(), mode: 'insensitive' };
    if (genre) where.OR = [
        { genre: { contains: String(genre).trim(), mode: 'insensitive' } },
        { movie_genres: { some: { genres: { name: { equals: String(genre).trim(), mode: 'insensitive' } } } } },
    ];
    const [items, total] = await prisma.$transaction([
        prisma.movies.findMany({ where, include: movieInclude, orderBy: { title: 'asc' }, skip: (safePage - 1) * safeLimit, take: safeLimit }),
        prisma.movies.count({ where }),
    ]);
    return { items, page: safePage, limit: safeLimit, total };
}

async function getMovie(id) {
    const movie = await prisma.movies.findUnique({ where: { id: parseId(id) }, include: movieInclude });
    if (!movie) throw httpError(404, 'Movie not found.');
    return movie;
}

async function createMovie(input = {}) {
    const data = normalizeMovieInput(input);
    const genreIds = normalizeGenreIds(input.genre_ids);
    if (genreIds?.length) data.movie_genres = { create: genreIds.map((id) => ({ genres: { connect: { id } } })) };
    try { return await prisma.movies.create({ data, include: movieInclude }); }
    catch (error) { throw handlePrismaError(error); }
}

async function updateMovie(id, input = {}) {
    const movieId = parseId(id);
    const data = normalizeMovieInput(input, true);
    const genreIds = normalizeGenreIds(input.genre_ids);
    try {
        return await prisma.$transaction(async (tx) => {
            if (!(await tx.movies.findUnique({ where: { id: movieId }, select: { id: true } }))) throw httpError(404, 'Movie not found.');
            if (genreIds !== undefined) {
                await tx.movie_genres.deleteMany({ where: { movie_id: movieId } });
                if (genreIds.length) await tx.movie_genres.createMany({ data: genreIds.map((genre_id) => ({ movie_id: movieId, genre_id })) });
            }
            return tx.movies.update({ where: { id: movieId }, data, include: movieInclude });
        });
    } catch (error) { throw handlePrismaError(error); }
}

async function deleteMovie(id) {
    try { return await prisma.movies.delete({ where: { id: parseId(id) } }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { listMovies, getMovie, createMovie, updateMovie, deleteMovie };
