const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

const include = { movies: true, seats: { orderBy: { seat_number: 'asc' } } };

function normalize(input, partial = false) {
    const data = {};
    if (input.movie_id !== undefined) data.movie_id = parseId(input.movie_id, 'movie_id');
    if (!partial && data.movie_id === undefined) throw httpError(400, 'movie_id is required.');
    if (input.show_date !== undefined) {
        const date = new Date(`${String(input.show_date).slice(0, 10)}T00:00:00.000Z`);
        if (Number.isNaN(date.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(String(input.show_date))) throw httpError(400, 'show_date must use YYYY-MM-DD.');
        data.show_date = date;
    } else if (!partial) throw httpError(400, 'show_date is required.');
    if (input.start_time !== undefined) {
        const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(input.start_time));
        if (!match || Number(match[1]) > 23 || Number(match[2]) > 59 || Number(match[3] || 0) > 59) throw httpError(400, 'start_time must use HH:mm or HH:mm:ss.');
        data.start_time = new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2]), Number(match[3] || 0)));
    } else if (!partial) throw httpError(400, 'start_time is required.');
    if (input.ticket_price !== undefined) {
        const price = Number(input.ticket_price);
        if (!Number.isFinite(price) || price <= 0) throw httpError(400, 'ticket_price must be greater than zero.');
        data.ticket_price = price.toFixed(2);
    } else if (!partial) throw httpError(400, 'ticket_price is required.');
    return data;
}

async function list(filters = {}) {
    const where = {};
    if (filters.movie_id) where.movie_id = parseId(filters.movie_id, 'movie_id');
    if (filters.from) {
        const from = new Date(`${filters.from}T00:00:00.000Z`);
        if (Number.isNaN(from.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(String(filters.from))) throw httpError(400, 'from must use YYYY-MM-DD.');
        where.show_date = { gte: from };
    }
    return prisma.showtimes.findMany({ where, include, orderBy: [{ show_date: 'asc' }, { start_time: 'asc' }] });
}

async function get(id) {
    const showtime = await prisma.showtimes.findUnique({ where: { id: parseId(id) }, include });
    if (!showtime) throw httpError(404, 'Showtime not found.');
    return showtime;
}

async function create(input = {}) {
    const data = normalize(input);
    const seatNumbers = input.seat_numbers === undefined ? [] : input.seat_numbers;
    if (!Array.isArray(seatNumbers) || seatNumbers.some((seat) => typeof seat !== 'string' || !seat.trim())) throw httpError(400, 'seat_numbers must be an array of non-empty strings.');
    const uniqueSeats = [...new Set(seatNumbers.map((seat) => seat.trim().toUpperCase()))];
    try {
        return await prisma.showtimes.create({ data: { ...data, seats: { create: uniqueSeats.map((seat_number) => ({ seat_number })) } }, include });
    } catch (error) { throw handlePrismaError(error); }
}

async function update(id, input = {}) {
    try { return await prisma.showtimes.update({ where: { id: parseId(id) }, data: normalize(input, true), include }); }
    catch (error) { throw handlePrismaError(error); }
}

async function remove(id) {
    try { await prisma.showtimes.delete({ where: { id: parseId(id) } }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { list, get, create, update, remove };
