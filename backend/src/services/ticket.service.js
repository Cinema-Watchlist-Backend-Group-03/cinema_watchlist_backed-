const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

const include = { bookings: { include: { showtimes: { include: { movies: true } } } }, seats: { include: { showtimes: true } }, resale_listings: true };

async function listMine(userId) {
    return prisma.tickets.findMany({ where: { bookings: { user_id: parseId(userId) } }, include, orderBy: { created_at: 'desc' } });
}
async function getMine(ticketId, userId) {
    const ticket = await prisma.tickets.findFirst({ where: { id: parseId(ticketId), bookings: { user_id: parseId(userId) } }, include });
    if (!ticket) throw httpError(404, 'Ticket not found.');
    return ticket;
}
async function setStatus(ticketId, status) {
    if (!['valid', 'used', 'cancelled'].includes(status)) throw httpError(400, 'ticket_status must be valid, used, or cancelled.');
    try { return await prisma.tickets.update({ where: { id: parseId(ticketId) }, data: { ticket_status: status }, include }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { listMine, getMine, setStatus };
