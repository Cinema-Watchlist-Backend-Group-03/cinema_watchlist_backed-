const crypto = require('node:crypto');
const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

function code(prefix) { return `${prefix}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`; }
const include = { tickets: { include: { seats: { include: { showtimes: { include: { movies: true } } } }, bookings: true } }, users: { select: { id: true, full_name: true } } };

async function listAvailable() {
    return prisma.resales.findMany({ where: { resale_status: 'available', tickets: { ticket_status: 'valid' } }, include, orderBy: { created_at: 'desc' } });
}

async function get(id) {
    const resale = await prisma.resales.findUnique({ where: { id: parseId(id) }, include });
    if (!resale) throw httpError(404, 'Resale listing not found.');
    return resale;
}

async function create(userId, ticketId, price) {
    const sellerId = parseId(userId);
    const id = parseId(ticketId, 'ticket_id');
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) throw httpError(400, 'resale_price must be greater than zero and at most 1000000.');
    const ticket = await prisma.tickets.findUnique({ where: { id }, include: { bookings: true, seats: { include: { showtimes: true } } } });
    if (!ticket || ticket.bookings.user_id !== sellerId) throw httpError(404, 'Owned ticket not found.');
    if (ticket.ticket_status !== 'valid') throw httpError(409, 'Only valid tickets can be listed.');
    const showDateTime = new Date(ticket.seats.showtimes.show_date);
    const time = new Date(ticket.seats.showtimes.start_time);
    showDateTime.setUTCHours(time.getUTCHours(), time.getUTCMinutes(), time.getUTCSeconds(), 0);
    if (showDateTime <= new Date()) throw httpError(409, 'Tickets for past showtimes cannot be resold.');
    try {
        const existing = await prisma.resales.findUnique({ where: { ticket_id: id } });
        if (existing) {
            if (existing.resale_status === 'available') throw httpError(409, 'Ticket is already listed for resale.');
            if (existing.resale_status === 'sold') throw httpError(409, 'Sold tickets cannot be listed again.');
            return prisma.resales.update({ where: { id: existing.id }, data: { seller_id: sellerId, resale_price: amount.toFixed(2), resale_status: 'available' }, include });
        }
        return await prisma.resales.create({ data: { ticket_id: id, seller_id: sellerId, resale_price: amount.toFixed(2) }, include });
    } catch (error) { throw handlePrismaError(error); }
}

async function cancel(userId, resaleId) {
    const sellerId = parseId(userId);
    const id = parseId(resaleId);
    const result = await prisma.resales.updateMany({ where: { id, seller_id: sellerId, resale_status: 'available' }, data: { resale_status: 'cancelled' } });
    if (!result.count) throw httpError(404, 'Available resale listing not found.');
    return get(id);
}

async function listMine(userId) {
    return prisma.resales.findMany({ where: { seller_id: parseId(userId) }, include, orderBy: { created_at: 'desc' } });
}

async function purchase(userId, resaleId, phone) {
    const buyerId = parseId(userId);
    const id = parseId(resaleId);
    if (typeof phone !== 'string' || !phone.trim() || phone.trim().length > 20) throw httpError(400, 'A valid phone number is required.');
    try {
        return await prisma.$transaction(async (tx) => {
            const listing = await tx.resales.findUnique({ where: { id }, include: { tickets: { include: { seats: true } } } });
            if (!listing || listing.resale_status !== 'available') throw httpError(409, 'This resale listing is no longer available.');
            if (listing.seller_id === buyerId) throw httpError(400, 'You cannot purchase your own ticket.');
            if (listing.tickets.ticket_status !== 'valid') throw httpError(409, 'This ticket is not eligible for resale.');
            const showtime = await tx.showtimes.findUnique({ where: { id: listing.tickets.seats.showtime_id }, select: { show_date: true, start_time: true } });
            const showtimeAt = new Date(showtime.show_date);
            const showtimeTime = new Date(showtime.start_time);
            showtimeAt.setUTCHours(showtimeTime.getUTCHours(), showtimeTime.getUTCMinutes(), showtimeTime.getUTCSeconds(), 0);
            if (showtimeAt <= new Date()) throw httpError(409, 'Tickets for past showtimes cannot be purchased.');

            const lock = await tx.resales.updateMany({ where: { id, resale_status: 'available' }, data: { resale_status: 'processing' } });
            if (!lock.count) throw httpError(409, 'This resale listing is no longer available.');

            const buyer = await tx.users.findUnique({ where: { id: buyerId }, select: { full_name: true } });
            if (!buyer) throw httpError(401, 'Buyer account not found.');
            const price = Number(listing.resale_price);
            const commission = (price * 0.05).toFixed(2);
            const booking = await tx.bookings.create({
                data: {
                    user_id: buyerId,
                    showtime_id: listing.tickets.seats.showtime_id,
                    booking_code: code('RSB'),
                    customer_name: buyer.full_name,
                    phone: phone.trim(),
                    total_price: price.toFixed(2),
                    booking_status: 'confirmed',
                    booking_seats: { create: [{ seat_id: listing.tickets.seat_id }] },
                },
            });

            await tx.booking_seats.deleteMany({ where: { seat_id: listing.tickets.seat_id, bookings: { user_id: listing.seller_id } } });
            const ticket = await tx.tickets.update({ where: { id: listing.ticket_id }, data: { booking_id: booking.id }, include: { seats: true } });
            await tx.resales.update({ where: { id }, data: { resale_status: 'sold' } });
            const transaction = await tx.resale_transactions.create({
                data: {
                    resale_id: id,
                    buyer_id: buyerId,
                    seller_id: listing.seller_id,
                    sale_price: price.toFixed(2),
                    commission,
                    seller_amount: (price - Number(commission)).toFixed(2),
                    transaction_status: 'completed',
                },
            });
            return { transaction, ticket, booking, payment_mode: 'demo_simulated' };
        }, { isolationLevel: 'Serializable' });
    } catch (error) { throw handlePrismaError(error); }
}

async function listTransactions(userId) {
    const id = parseId(userId);
    return prisma.resale_transactions.findMany({
        where: { OR: [{ buyer_id: id }, { seller_id: id }] },
        include: { resales: true, users_resale_transactions_buyer_idTousers: { select: { id: true, full_name: true } }, users_resale_transactions_seller_idTousers: { select: { id: true, full_name: true } } },
        orderBy: { created_at: 'desc' },
    });
}

module.exports = { listAvailable, get, create, cancel, listMine, purchase, listTransactions };
