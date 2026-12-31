const crypto = require('node:crypto');
const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');
const { notifyAdmins } = require('./admin-notification.service');

function code(prefix) { return `${prefix}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`; }
const include = { tickets: { include: { seats: { include: { showtimes: { include: { movies: true } } } }, bookings: true } }, users: { select: { id: true, full_name: true } } };

async function listAvailable() {
    return prisma.resale_listings.findMany({ where: { resale_status: 'available', tickets: { ticket_status: 'valid' } }, include, orderBy: { created_at: 'desc' } });
}

async function get(id) {
    const resale = await prisma.resale_listings.findUnique({ where: { id: parseId(id) }, include });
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
        const existing = await prisma.resale_listings.findUnique({ where: { ticket_id: id } });
        if (existing) {
            if (existing.resale_status === 'available') throw httpError(409, 'Ticket is already listed for resale.');
            if (existing.resale_status === 'sold') throw httpError(409, 'Sold tickets cannot be listed again.');
            const listing = await prisma.resale_listings.update({ where: { id: existing.id }, data: { seller_id: sellerId, resale_price: amount.toFixed(2), resale_status: 'available' }, include });
            await notifyAdmins({ title: 'New resale listing', message: `${listing.users.full_name} listed ticket ${listing.tickets.ticket_code} for $${amount.toFixed(2)}.`, type: 'resale' });
            return listing;
        }
        const listing = await prisma.resale_listings.create({ data: { ticket_id: id, seller_id: sellerId, resale_price: amount.toFixed(2) }, include });
        await notifyAdmins({ title: 'New resale listing', message: `${listing.users.full_name} listed ticket ${listing.tickets.ticket_code} for $${amount.toFixed(2)}.`, type: 'resale' });
        return listing;
    } catch (error) { throw handlePrismaError(error); }
}

async function updatePrice(userId, resaleId, price) {
    const sellerId = parseId(userId);
    const id = parseId(resaleId);
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) throw httpError(400, 'resale_price must be greater than zero and at most 1000000.');
    const result = await prisma.resale_listings.updateMany({
        where: { id, seller_id: sellerId, resale_status: 'available' },
        data: { resale_price: amount.toFixed(2) },
    });
    if (!result.count) throw httpError(404, 'Available resale listing not found.');
    return get(id);
}

async function cancel(userId, resaleId) {
    const sellerId = parseId(userId);
    const id = parseId(resaleId);
    const result = await prisma.resale_listings.updateMany({ where: { id, seller_id: sellerId, resale_status: 'available' }, data: { resale_status: 'cancelled' } });
    if (!result.count) throw httpError(404, 'Available resale listing not found.');
    return get(id);
}

async function listMine(userId) {
    return prisma.resale_listings.findMany({ where: { seller_id: parseId(userId) }, include, orderBy: { created_at: 'desc' } });
}

async function purchase(userId, resaleId) {
    const buyerId = parseId(userId);
    const id = parseId(resaleId);
    try {
        const transaction = await prisma.$transaction(async (tx) => {
            const listing = await tx.resale_listings.findUnique({ where: { id }, include: { tickets: { include: { seats: true } } } });
            if (!listing || listing.resale_status !== 'available') throw httpError(409, 'This resale listing is no longer available.');
            if (listing.seller_id === buyerId) throw httpError(400, 'You cannot purchase your own ticket.');
            if (listing.tickets.ticket_status !== 'valid') throw httpError(409, 'This ticket is not eligible for resale.');
            const showtime = await tx.showtimes.findUnique({ where: { id: listing.tickets.seats.showtime_id }, select: { show_date: true, start_time: true } });
            const showtimeAt = new Date(showtime.show_date);
            const showtimeTime = new Date(showtime.start_time);
            showtimeAt.setUTCHours(showtimeTime.getUTCHours(), showtimeTime.getUTCMinutes(), showtimeTime.getUTCSeconds(), 0);
            if (showtimeAt <= new Date()) throw httpError(409, 'Tickets for past showtimes cannot be purchased.');

            const lock = await tx.resale_listings.updateMany({ where: { id, resale_status: 'available' }, data: { resale_status: 'pending_payment' } });
            if (!lock.count) throw httpError(409, 'This resale listing is no longer available.');

            const buyer = await tx.users.findUnique({ where: { id: buyerId }, select: { full_name: true } });
            if (!buyer) throw httpError(401, 'Buyer account not found.');
            const price = Number(listing.resale_price);
            const commission = (price * 0.05).toFixed(2);
            const created = await tx.resale_transactions.create({
                data: {
                    resale_id: id,
                    buyer_id: buyerId,
                    seller_id: listing.seller_id,
                    sale_price: price.toFixed(2),
                    commission,
                    seller_amount: (price - Number(commission)).toFixed(2),
                    transaction_status: 'pending_payment',
                },
            });
            await tx.payments.create({
                data: {
                    resale_transaction_id: created.id,
                    amount: price.toFixed(2),
                    payment_method: 'manual_qr',
                    payment_status: 'pending',
                },
            });
            return created;
        }, { isolationLevel: 'Serializable' });
        await notifyAdmins({ title: 'Resale purchase requested', message: `A buyer requested ticket resale #${id} for $${Number(transaction.sale_price).toFixed(2)}.`, type: 'resale' });
        const listing = await get(id);
        return {
            ...listing,
            id: String(transaction.id),
            transactionId: String(transaction.id),
            listingId: String(id),
            ticketId: String(listing.ticket_id),
            amount: Number(transaction.sale_price),
            commission: Number(transaction.commission),
            sellerPayout: Number(transaction.seller_amount),
            status: transaction.transaction_status,
            createdAt: transaction.created_at,
        };
    } catch (error) { throw handlePrismaError(error); }
}

async function submitReceipt(userId, transactionId, receiptData) {
    const buyerId = parseId(userId);
    const id = parseId(transactionId);
    if (typeof receiptData !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(receiptData)) {
        throw httpError(400, 'Upload a PNG, JPG, or WebP payment receipt.');
    }
    const base64 = receiptData.slice(receiptData.indexOf(',') + 1);
    if (Math.ceil(base64.length * 3 / 4) > 5 * 1024 * 1024) throw httpError(400, 'Payment receipt must be 5 MB or smaller.');
    const result = await prisma.$transaction(async tx => {
        const transaction = await tx.resale_transactions.findUnique({ where: { id }, include: { resales: true } });
        if (!transaction || transaction.buyer_id !== buyerId) throw httpError(404, 'Your resale purchase request was not found.');
        if (!['pending_payment', 'payment_rejected'].includes(transaction.transaction_status)) throw httpError(409, 'This request is not waiting for a payment receipt.');
        await tx.payments.updateMany({
            where: { resale_transaction_id: id },
            data: { receipt_data: receiptData, payment_status: 'pending_verification', rejection_reason: null, submitted_at: new Date() },
        });
        await tx.resale_transactions.update({ where: { id }, data: { transaction_status: 'pending_verification' } });
        await tx.resale_listings.update({ where: { id: transaction.resale_id }, data: { resale_status: 'pending_verification' } });
        return transaction;
    });
    await notifyAdmins({ title: 'Resale payment receipt submitted', message: `A buyer uploaded a payment receipt for resale request #${id}.`, type: 'resale' });
    return result;
}

async function listAdminTransactions() {
    const rows = await prisma.resale_transactions.findMany({
        include: {
            resales: { include },
            payments: { select: { payment_status: true, rejection_reason: true, submitted_at: true, verified_at: true, seller_paid_at: true } },
            users_resale_transactions_buyer_idTousers: { select: { id: true, full_name: true, email: true } },
            users_resale_transactions_seller_idTousers: { select: { id: true, full_name: true, email: true } },
        },
        orderBy: { created_at: 'desc' },
    });
    return rows.map(row => ({
        ...row,
        paymentReceiptData: row.payments.find(payment => payment.receipt_data)?.receipt_data || null,
        rejectionReason: row.payments.find(payment => payment.rejection_reason)?.rejection_reason || null,
    }));
}

async function listAdmin() {
    const [listings, transactions] = await Promise.all([
        prisma.resale_listings.findMany({ include, orderBy: { created_at: 'desc' } }),
        prisma.resale_transactions.findMany({ select: { sale_price: true, commission: true, seller_amount: true, transaction_status: true } }),
    ]);
    const completed = transactions.filter(item => item.transaction_status === 'completed');
    const sum = field => completed.reduce((total, item) => total + Number(item[field]), 0);
    return {
        stats: {
            totalListings: listings.length,
            activeListings: listings.filter(item => item.resale_status === 'available').length,
            soldTickets: listings.filter(item => item.resale_status === 'sold').length,
            transactionValue: sum('sale_price'),
            cinemaCommission: sum('commission'),
            sellerPayouts: sum('seller_amount'),
        },
        listings,
    };
}

async function adminConfirmPayment(transactionId) {
    const id = parseId(transactionId);
    const transaction = await prisma.resale_transactions.findUnique({ where: { id } });
    if (!transaction || transaction.transaction_status !== 'pending_verification') throw httpError(409, 'This resale receipt is not waiting for verification.');
    const payment = await prisma.payments.findFirst({ where: { resale_transaction_id: id } });
    if (!payment?.receipt_data) throw httpError(409, 'The buyer receipt is missing.');
    await prisma.$transaction([
        prisma.payments.update({ where: { id: payment.id }, data: { payment_status: 'confirmed', paid_at: new Date(), verified_at: new Date() } }),
        prisma.resale_transactions.update({ where: { id }, data: { transaction_status: 'pending_seller_payout' } }),
        prisma.resale_listings.update({ where: { id: transaction.resale_id }, data: { resale_status: 'pending_seller_payout' } }),
        prisma.notifications.create({ data: { user_id: transaction.seller_id, title: 'Resale payment verified', message: `The buyer payment for resale request #${id} was verified. The cinema will now arrange your payout.`, type: 'resale', is_read: false } }),
    ]);
    return { id: String(id), status: 'pending_seller_payout' };
}

async function adminRejectPayment(transactionId, reason) {
    const id = parseId(transactionId);
    const message = String(reason || '').trim();
    if (!message) throw httpError(400, 'Enter a reason for rejecting this payment.');
    const transaction = await prisma.resale_transactions.findUnique({ where: { id } });
    if (!transaction || transaction.transaction_status !== 'pending_verification') throw httpError(409, 'This resale receipt is not waiting for review.');
    const payment = await prisma.payments.findFirst({ where: { resale_transaction_id: id } });
    await prisma.$transaction([
        prisma.payments.update({ where: { id: payment.id }, data: { payment_status: 'rejected', rejection_reason: message } }),
        prisma.resale_transactions.update({ where: { id }, data: { transaction_status: 'payment_rejected' } }),
        prisma.resale_listings.update({ where: { id: transaction.resale_id }, data: { resale_status: 'available' } }),
        prisma.notifications.create({ data: { user_id: transaction.buyer_id, title: 'Resale payment needs attention', message: `The receipt was rejected: ${message}. Upload a corrected receipt from your resale purchase history.`, type: 'resale', is_read: false } }),
    ]);
    return { id: String(id), status: 'payment_rejected', rejectionReason: message };
}

async function adminConfirmPayout(transactionId) {
    const id = parseId(transactionId);
    return prisma.$transaction(async tx => {
        const transaction = await tx.resale_transactions.findUnique({ where: { id }, include: { resales: { include: { tickets: { include: { seats: true } } } } } });
        if (!transaction || transaction.transaction_status !== 'pending_seller_payout') throw httpError(409, 'Verify buyer payment before recording seller payout.');
        const listing = transaction.resales;
        const ticket = listing.tickets;
        if (ticket.owner_id !== transaction.seller_id) throw httpError(409, 'Ticket ownership changed before payout.');
        const buyer = await tx.users.findUnique({ where: { id: transaction.buyer_id }, select: { full_name: true } });
        const booking = await tx.bookings.create({ data: {
            user_id: transaction.buyer_id,
            showtime_id: ticket.seats.showtime_id,
            booking_code: code('RSB'),
            customer_name: buyer.full_name,
            phone: 'Resale transfer',
            total_price: transaction.sale_price,
            booking_status: 'confirmed',
            booking_seats: { create: [{ seat_id: ticket.seat_id }] },
        } });
        await tx.tickets.update({ where: { id: ticket.id }, data: { booking_id: booking.id, owner_id: transaction.buyer_id } });
        await tx.booking_seats.deleteMany({ where: { seat_id: ticket.seat_id, bookings: { user_id: transaction.seller_id, id: { not: booking.id } } } });
        await tx.resale_listings.update({ where: { id: listing.id }, data: { resale_status: 'sold' } });
        await tx.resale_transactions.update({ where: { id }, data: { transaction_status: 'completed' } });
        await tx.payments.updateMany({ where: { resale_transaction_id: id }, data: { seller_paid_at: new Date() } });
        await tx.notifications.createMany({ data: [
            { user_id: transaction.seller_id, title: 'Resale payout recorded', message: `The cinema recorded the $${Number(transaction.seller_amount).toFixed(2)} payout for your ticket.`, type: 'resale', is_read: false },
            { user_id: transaction.buyer_id, title: 'Resale ticket transferred', message: `Your resale ticket is now in your account. Booking code: ${booking.booking_code}.`, type: 'resale', is_read: false },
        ] });
        return { id: String(id), status: 'completed', bookingCode: booking.booking_code };
    });
}

async function adminCancel(userId, resaleId) {
    const id = parseId(resaleId);
    const result = await prisma.resale_listings.updateMany({ where: { id, resale_status: 'available' }, data: { resale_status: 'cancelled' } });
    if (!result.count) throw httpError(404, 'Available resale listing not found.');
    return get(id);
}

async function listTransactions(userId) {
    const id = parseId(userId);
    return prisma.resale_transactions.findMany({
        where: { OR: [{ buyer_id: id }, { seller_id: id }] },
        include: {
            resales: {
                include: {
                    tickets: {
                        include: {
                            seats: {
                                include: {
                                    showtimes: { include: { movies: true } },
                                },
                            },
                        },
                    },
                },
            },
            users_resale_transactions_buyer_idTousers: { select: { id: true, full_name: true } },
            users_resale_transactions_seller_idTousers: { select: { id: true, full_name: true } },
            payments: true,
        },
        orderBy: { created_at: 'desc' },
    });
}

module.exports = { listAvailable, get, create, updatePrice, cancel, listMine, purchase, submitReceipt, listTransactions, listAdmin, listAdminTransactions, adminConfirmPayment, adminRejectPayment, adminConfirmPayout, adminCancel };
