const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function list(showtimeId) {
    return prisma.seats.findMany({ where: { showtime_id: parseId(showtimeId, 'showtime_id') }, orderBy: { seat_number: 'asc' } });
}

async function setAvailability(showtimeId, seatId, isAvailable) {
    const showtime_id = parseId(showtimeId, 'showtime_id');
    const id = parseId(seatId, 'seat_id');
    if (typeof isAvailable !== 'boolean') throw httpError(400, 'is_available must be a boolean.');
    const seat = await prisma.seats.findFirst({ where: { id, showtime_id } });
    if (!seat) throw httpError(404, 'Seat not found for this showtime.');
    if (isAvailable) {
        const ticket = await prisma.tickets.findUnique({ where: { seat_id: id }, select: { id: true } });
        if (ticket) throw httpError(409, 'A ticket has already been issued for this seat.');
        const activeBooking = await prisma.booking_seats.findFirst({
            where: { seat_id: id, bookings: { booking_status: { not: 'cancelled' } } },
            select: { id: true },
        });
        if (activeBooking) throw httpError(409, 'An active booking still holds this seat.');
    }
    try { return await prisma.seats.update({ where: { id }, data: { is_available: isAvailable } }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { list, setAvailability };
