const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildAdminSummary } = require('../src/services/admin-summary.service');

test('admin summary aggregates booking counts, simulated booking value, and movie activity', () => {
    const summary = buildAdminSummary({
        bookings: [
            {
                booking_status: 'confirmed',
                total_price: '30.00',
                created_at: new Date('2026-12-30T09:00:00.000Z'),
                booking_seats: [{ is_active: true }, { is_active: true }],
                showtimes: { movie_id: 1 },
            },
            {
                booking_status: 'confirmed',
                total_price: '20.00',
                created_at: new Date('2026-12-28T09:00:00.000Z'),
                booking_seats: [{ is_active: true }],
                showtimes: { movie_id: 1 },
            },
            {
                booking_status: 'pending',
                total_price: '10.00',
                created_at: new Date('2026-12-29T09:00:00.000Z'),
                booking_seats: [{ is_active: true }],
                showtimes: { movie_id: 1 },
            },
            {
                booking_status: 'cancelled',
                total_price: '99.00',
                created_at: new Date('2026-12-27T09:00:00.000Z'),
                booking_seats: [{ is_active: false }],
                showtimes: { movie_id: 1 },
            },
        ],
        movies: [{
            id: 1,
            title: 'Sample Movie',
            ratings: [{ rating: 4 }, { rating: 5 }],
            reviews: [{ id: 1 }],
        }],
        totalUsers: 7,
    }, new Date('2026-12-30T12:00:00.000Z'));

    assert.equal(summary.totalBookings, 4);
    assert.equal(summary.confirmedBookings, 2);
    assert.equal(summary.pendingBookings, 1);
    assert.equal(summary.cancelledBookings, 1);
    assert.equal(summary.totalTicketsSold, 3);
    assert.equal(summary.totalRevenue, 50);
    assert.equal(summary.dailyRevenue, 30);
    assert.equal(summary.weeklyRevenue, 50);
    assert.equal(summary.monthlyRevenue, 50);
    assert.equal(summary.totalUsers, 7);
    assert.equal(summary.totalReviews, 1);
    assert.equal(summary.popularMovies[0].averageRating, 4.5);
    assert.equal(summary.popularMovies[0].ticketsSold, 3);
    assert.equal(summary.monthly.at(-1).bookings, 4);
    assert.equal(summary.revenueIsSimulated, true);
    assert.equal(summary.branchReportingAvailable, false);
});
