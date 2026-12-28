require('dotenv').config();

const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const databaseAvailable = Boolean(process.env.DATABASE_URL);

let server;
let baseUrl;
let prisma;

if (databaseAvailable) {
    process.env.JWT_SECRET ||= 'integration_test_secret_with_more_than_32_chars';
    const app = require('../src/app');
    ({ prisma } = require('../src/config/database'));

    before(async () => {
        server = app.listen(0);
        await new Promise((resolve) => server.once('listening', resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
        await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
        await prisma.$disconnect();
    });
}

test('public movie, genre, and showtime routes read PostgreSQL data', { skip: !databaseAvailable }, async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    const healthBody = await health.json();
    assert.equal(health.status, 200);
    assert.equal(healthBody.data.status, 'ok');
    assert.equal(healthBody.data.database, 'connected');

    for (const path of ['/api/movies', '/api/movie', '/api/genres', '/api/showtimes']) {
        const response = await fetch(`${baseUrl}${path}`);
        const body = await response.json();
        assert.equal(response.status, 200, `${path} should return HTTP 200`);
        assert.equal(body.success, true, `${path} should return a success envelope`);
    }
});

test('booking calculates its price, prevents double booking, and frees seats on cancellation', { skip: !databaseAvailable }, async () => {
    const suffix = crypto.randomUUID();
    const users = await Promise.all([
        prisma.users.create({ data: { full_name: 'Booking Test One', email: `booking-one-${suffix}@example.test`, password_hash: 'test-only' } }),
        prisma.users.create({ data: { full_name: 'Booking Test Two', email: `booking-two-${suffix}@example.test`, password_hash: 'test-only' } }),
        prisma.users.create({ data: { full_name: 'Booking Test Three', email: `booking-three-${suffix}@example.test`, password_hash: 'test-only' } }),
    ]);
    let showtime;

    try {
        const movie = await prisma.movies.findFirst({ select: { id: true } });
        assert.ok(movie, 'Seed at least one movie before running integration tests.');
        const showDate = new Date();
        showDate.setUTCDate(showDate.getUTCDate() + 2);
        showDate.setUTCHours(0, 0, 0, 0);
        showtime = await prisma.showtimes.create({
            data: {
                movie_id: movie.id,
                show_date: showDate,
                start_time: new Date(Date.UTC(1970, 0, 1, 12, 0)),
                ticket_price: '275.00',
                seats: { create: [{ seat_number: `T${suffix.slice(0, 6).toUpperCase()}` }] },
            },
            include: { seats: true },
        });

        const tokens = users.map((user) => jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { algorithm: 'HS256' }));
        const seatId = showtime.seats[0].id;
        const book = (token) => fetch(`${baseUrl}/api/bookings`, {
            method: 'POST',
            headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
            body: JSON.stringify({ showtime_id: showtime.id, seat_ids: [seatId], customer_name: 'Booking Integration', phone: '0000000000' }),
        });

        const firstResponse = await book(tokens[0]);
        const firstBody = await firstResponse.json();
        assert.equal(firstResponse.status, 201);
        assert.equal(Number(firstBody.data.booking.total_price), 275);
        assert.equal(firstBody.data.booking.tickets.length, 1);
        assert.equal(firstBody.data.booking.payment_mode, 'demo_simulated');

        const duplicateResponse = await book(tokens[1]);
        assert.equal(duplicateResponse.status, 409);

        const cancelResponse = await fetch(`${baseUrl}/api/bookings/${firstBody.data.booking.id}/cancel`, {
            method: 'PATCH', headers: { authorization: `Bearer ${tokens[0]}` },
        });
        assert.equal(cancelResponse.status, 200);
        assert.equal((await prisma.seats.findUnique({ where: { id: seatId } })).is_available, true);

        const retryResponse = await book(tokens[1]);
        const retryBody = await retryResponse.json();
        assert.equal(retryResponse.status, 201, JSON.stringify(retryBody));

        const myTickets = await fetch(`${baseUrl}/api/tickets/mine`, { headers: { authorization: `Bearer ${tokens[1]}` } });
        const myTicketsBody = await myTickets.json();
        assert.equal(myTickets.status, 200);
        assert.equal(myTicketsBody.data.tickets.length, 1);
        const ticketId = myTicketsBody.data.tickets[0].id;

        const listingResponse = await fetch(`${baseUrl}/api/resales`, {
            method: 'POST',
            headers: { authorization: `Bearer ${tokens[1]}`, 'content-type': 'application/json' },
            body: JSON.stringify({ ticket_id: ticketId, resale_price: 300 }),
        });
        const listingBody = await listingResponse.json();
        assert.equal(listingResponse.status, 201);

        const ownPurchase = await fetch(`${baseUrl}/api/resales/${listingBody.data.listing.id}/purchase`, {
            method: 'POST', headers: { authorization: `Bearer ${tokens[1]}`, 'content-type': 'application/json' }, body: JSON.stringify({ phone: '0000000000' }),
        });
        assert.equal(ownPurchase.status, 400);

        const purchase = await fetch(`${baseUrl}/api/resales/${listingBody.data.listing.id}/purchase`, {
            method: 'POST', headers: { authorization: `Bearer ${tokens[2]}`, 'content-type': 'application/json' }, body: JSON.stringify({ phone: '0000000001' }),
        });
        const purchaseBody = await purchase.json();
        assert.equal(purchase.status, 201, JSON.stringify(purchaseBody));
        assert.equal(Number(purchaseBody.data.transaction.commission), 15);
        assert.equal(Number(purchaseBody.data.transaction.seller_amount), 285);
        assert.equal(purchaseBody.data.payment_mode, 'demo_simulated');

        const repeatedPurchase = await fetch(`${baseUrl}/api/resales/${listingBody.data.listing.id}/purchase`, {
            method: 'POST', headers: { authorization: `Bearer ${tokens[0]}`, 'content-type': 'application/json' }, body: JSON.stringify({ phone: '0000000002' }),
        });
        assert.equal(repeatedPurchase.status, 409);
    } finally {
        const userIds = users.map((user) => user.id);
        await prisma.resale_transactions.deleteMany({ where: { seller_id: { in: userIds } } });
        await prisma.resales.deleteMany({ where: { seller_id: { in: userIds } } });
        await prisma.tickets.deleteMany({ where: { bookings: { user_id: { in: userIds } } } });
        await prisma.bookings.deleteMany({ where: { user_id: { in: userIds } } });
        if (showtime) {
            await prisma.seats.deleteMany({ where: { showtime_id: showtime.id } });
            await prisma.showtimes.delete({ where: { id: showtime.id } });
        }
        await prisma.users.deleteMany({ where: { id: { in: userIds } } });
    }
});

test('booking routes reject unauthenticated requests', { skip: !databaseAvailable }, async () => {
    const response = await fetch(`${baseUrl}/api/bookings/mine`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
});

test('movie, seat, activity, and feedback controllers enforce their main rules', { skip: !databaseAvailable }, async () => {
    const suffix = crypto.randomUUID();
    let user;
    let admin;
    let movieId;
    let genreId;
    let showtimeId;
    let feedbackId;
    let adminCreatedUserId;
    const send = async (path, { method = 'GET', token, body } = {}) => {
        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { response, body: await response.json() };
    };

    try {
        const registration = await send('/api/auth/register', { method: 'POST', body: { full_name: 'Logic Test User', email: `logic-${suffix}@example.test`, password: 'CinemaTestPass123' } });
        assert.equal(registration.response.status, 201);
        user = await prisma.users.findUnique({ where: { email: `logic-${suffix}@example.test` } });
        const login = await send('/api/auth/login', { method: 'POST', body: { email: user.email, password: 'CinemaTestPass123' } });
        assert.equal(login.response.status, 200);
        const userToken = login.body.data.token;
        assert.equal((await send('/api/users/me', { token: userToken })).response.status, 200);
        assert.equal((await send('/api/users/me', { method: 'PATCH', token: userToken, body: { full_name: 'Updated Logic User' } })).response.status, 200);
        assert.equal((await send('/api/auth/login', { method: 'POST', body: { email: user.email, password: 'DefinitelyWrong123' } })).response.status, 401);

        admin = await prisma.users.create({ data: { full_name: 'Logic Test Admin', email: `logic-admin-${suffix}@example.test`, password_hash: 'test-only', role: 'admin' } });
        const adminToken = jwt.sign({ id: admin.id, role: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256' });
        const forbidden = await send('/api/movies', { method: 'POST', token: userToken, body: { title: 'Should Not Be Created' } });
        assert.equal(forbidden.response.status, 403);
        assert.equal((await send('/api/users', { token: userToken })).response.status, 403);
        assert.equal((await send('/api/users', { token: adminToken })).response.status, 200);
        const createdUser = await send('/api/users', {
            method: 'POST', token: adminToken,
            body: { full_name: 'Admin Created User', email: `created-${suffix}@example.test`, password: 'CreatedUserPass123', role: 'user' },
        });
        assert.equal(createdUser.response.status, 201);
        assert.equal(Object.hasOwn(createdUser.body.data.user, 'password_hash'), false);
        adminCreatedUserId = createdUser.body.data.user.id;
        assert.equal((await send(`/api/users/${adminCreatedUserId}`, { method: 'PATCH', token: adminToken, body: { role: 'cinema_owner' } })).response.status, 200);
        assert.equal((await send(`/api/users/${adminCreatedUserId}`, { method: 'DELETE', token: adminToken })).response.status, 200);
        adminCreatedUserId = undefined;

        const createdGenre = await send('/api/genres', { method: 'POST', token: adminToken, body: { name: `Genre ${suffix.slice(0, 8)}` } });
        assert.equal(createdGenre.response.status, 201);
        genreId = createdGenre.body.data.genre.id;
        const createdMovie = await send('/api/movies', {
            method: 'POST', token: adminToken,
            body: { title: `Logic Movie ${suffix}`, genre_ids: [genreId], duration: 100 },
        });
        assert.equal(createdMovie.response.status, 201);
        movieId = createdMovie.body.data.movie.id;
        assert.equal((await send(`/api/movies?genre=${encodeURIComponent(createdGenre.body.data.genre.name)}`)).body.data.total, 1);

        const showDate = new Date();
        showDate.setUTCDate(showDate.getUTCDate() + 3);
        const createdShowtime = await send('/api/showtimes', {
            method: 'POST', token: adminToken,
            body: { movie_id: movieId, show_date: showDate.toISOString().slice(0, 10), start_time: '18:30', ticket_price: 150, seat_numbers: ['A1', 'A2'] },
        });
        assert.equal(createdShowtime.response.status, 201);
        showtimeId = createdShowtime.body.data.showtime.id;
        assert.equal(createdShowtime.body.data.showtime.seats.length, 2);
        const seat = createdShowtime.body.data.showtime.seats[0];
        assert.equal((await send(`/api/showtimes/${showtimeId}/seats/${seat.id}`, { method: 'PATCH', token: adminToken, body: { is_available: false } })).response.status, 200);

        assert.equal((await send(`/api/watchlist/${movieId}`, { method: 'POST', token: userToken })).response.status, 201);
        assert.equal((await send(`/api/watchlist/${movieId}`, { method: 'POST', token: userToken })).response.status, 409);
        assert.equal((await send('/api/watchlist', { token: userToken })).body.data.items.length, 1);
        assert.equal((await send(`/api/watchlist/${movieId}`, { method: 'DELETE', token: userToken })).response.status, 200);

        assert.equal((await send(`/api/movies/${movieId}/ratings`, { method: 'POST', token: userToken, body: { rating: 6 } })).response.status, 400);
        assert.equal((await send(`/api/movies/${movieId}/ratings`, { method: 'POST', token: userToken, body: { rating: 5 } })).response.status, 201);
        assert.equal((await send(`/api/movies/${movieId}/ratings`, { method: 'PUT', token: userToken, body: { rating: 4 } })).response.status, 200);

        const review = await send(`/api/movies/${movieId}/reviews`, { method: 'POST', token: userToken, body: { review_text: 'A useful integration review.' } });
        assert.equal(review.response.status, 201);
        assert.equal((await send(`/api/reviews/${review.body.data.review.id}`, { method: 'PATCH', token: userToken, body: { review_text: 'Updated review.' } })).response.status, 200);
        assert.equal((await send(`/api/reviews/${review.body.data.review.id}`, { method: 'DELETE', token: userToken })).response.status, 200);

        const comment = await send(`/api/movies/${movieId}/comments`, { method: 'POST', token: userToken, body: { comment_text: 'A useful integration comment.' } });
        assert.equal(comment.response.status, 201);
        assert.equal((await send(`/api/comments/${comment.body.data.comment.id}`, { method: 'PATCH', token: adminToken, body: { comment_text: 'Cannot edit another user comment.' } })).response.status, 404);
        assert.equal((await send(`/api/comments/${comment.body.data.comment.id}`, { method: 'DELETE', token: userToken })).response.status, 200);

        const feedback = await send('/api/feedback', { method: 'POST', token: userToken, body: { subject: 'Test', message: 'Feedback test.' } });
        assert.equal(feedback.response.status, 201);
        feedbackId = feedback.body.data.feedback.id;
        assert.equal((await send('/api/feedback', { token: adminToken })).response.status, 200);
        assert.equal((await send(`/api/feedback/${feedbackId}`, { method: 'DELETE', token: adminToken })).response.status, 200);
        feedbackId = undefined;
    } finally {
        if (adminCreatedUserId) await prisma.users.deleteMany({ where: { id: adminCreatedUserId } });
        if (feedbackId) await prisma.feedback.deleteMany({ where: { id: feedbackId } });
        if (user) await prisma.users.deleteMany({ where: { id: user.id } });
        if (admin) await prisma.users.deleteMany({ where: { id: admin.id } });
        if (showtimeId) await prisma.showtimes.deleteMany({ where: { id: showtimeId } });
        if (movieId) await prisma.movies.deleteMany({ where: { id: movieId } });
        if (genreId) await prisma.genres.deleteMany({ where: { id: genreId } });
    }
});
