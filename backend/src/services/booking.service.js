const crypto = require('node:crypto');
const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');
const { notifyAdmins } = require('./admin-notification.service');

const include = { showtimes: { include: { movies: true } }, booking_seats: { include: { seats: true } }, tickets: true };

function newCode(prefix) { return `${prefix}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`; }

async function create(input = {}, userId) {
    const ownerId = parseId(userId, 'user_id');
    const showtimeId = parseId(input.showtime_id, 'showtime_id');
    if (!Array.isArray(input.seat_ids) || !input.seat_ids.length) throw httpError(400, 'seat_ids must contain at least one seat.');
    const seatIds = [...new Set(input.seat_ids.map((id) => parseId(id, 'seat_id')))];
    if (seatIds.length !== input.seat_ids.length) throw httpError(400, 'seat_ids cannot contain duplicates.');
    if (typeof input.customer_name !== 'string' || !input.customer_name.trim() || input.customer_name.trim().length > 100) throw httpError(400, 'customer_name is required and must be at most 100 characters.');
    if (typeof input.phone !== 'string' || !input.phone.trim() || input.phone.trim().length > 20) throw httpError(400, 'A valid phone number is required.');

    try {
        const booking = await prisma.$transaction(async (tx) => {
            const showtime = await tx.showtimes.findUnique({ where: { id: showtimeId } });
            if (!showtime) throw httpError(404, 'Showtime not found.');
            const showtimeAt = new Date(showtime.show_date);
            const showtimeTime = new Date(showtime.start_time);
            showtimeAt.setUTCHours(showtimeTime.getUTCHours(), showtimeTime.getUTCMinutes(), showtimeTime.getUTCSeconds(), 0);
            if (showtimeAt <= new Date()) throw httpError(409, 'Bookings are closed for past showtimes.');
            const update = await tx.seats.updateMany({
                where: { id: { in: seatIds }, showtime_id: showtimeId, is_available: true },
                data: { is_available: false },
            });
            if (update.count !== seatIds.length) throw httpError(409, 'One or more seats are unavailable.');

            const total = Number(showtime.ticket_price) * seatIds.length;
            const booking = await tx.bookings.create({
                data: {
                    user_id: ownerId,
                    showtime_id: showtimeId,
                    booking_code: newCode('BKG'),
                    customer_name: input.customer_name.trim(),
                    phone: input.phone.trim(),
                    total_price: total.toFixed(2),
                    booking_status: 'confirmed',
                    booking_seats: { create: seatIds.map((seat_id) => ({ seat_id })) },
                    tickets: { create: seatIds.map((seat_id) => ({ seat_id, ticket_code: newCode('TKT') })) },
                },
                include,
            });
            return { ...booking, payment_mode: 'demo_simulated' };
        }, { isolationLevel: 'Serializable' });
        try {
            await notifyAdmins({
                title: 'New booking',
                message: `Booking ${booking.booking_code} was created for ${booking.showtimes.movies.title}.`,
                type: 'booking',
            });
        } catch (error) {
            console.error('Could not create admin booking notification:', error.message);
        }
        return booking;
    } catch (error) { throw handlePrismaError(error); }
}

async function listMine(userId) {
    return prisma.bookings.findMany({ where: { user_id: parseId(userId, 'user_id') }, include, orderBy: { created_at: 'desc' } });
}

async function getMine(id, userId) {
    const booking = await prisma.bookings.findFirst({ where: { id: parseId(id), user_id: parseId(userId, 'user_id') }, include });
    if (!booking) throw httpError(404, 'Booking not found.');
    return booking;
}

async function cancel(id, userId) {
    const bookingId = parseId(id);
    const ownerId = parseId(userId, 'user_id');
    return prisma.$transaction(async (tx) => {
        const booking = await tx.bookings.findFirst({ where: { id: bookingId, user_id: ownerId }, include: { booking_seats: true } });
        if (!booking) throw httpError(404, 'Booking not found.');
        if (booking.booking_status === 'cancelled') throw httpError(409, 'Booking is already cancelled.');
        await tx.bookings.update({ where: { id: bookingId }, data: { booking_status: 'cancelled' } });
        await tx.seats.updateMany({ where: { id: { in: booking.booking_seats.map((item) => item.seat_id) } }, data: { is_available: true } });
        await tx.tickets.updateMany({ where: { booking_id: bookingId }, data: { ticket_status: 'cancelled' } });
        return tx.bookings.findUnique({ where: { id: bookingId }, include });
    });
}

module.exports = { create, listMine, getMine, cancel };
