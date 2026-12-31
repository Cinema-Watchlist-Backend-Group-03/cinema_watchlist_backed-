const { prisma } = require('../config/database');

const CONFIRMED_STATUSES = new Set(['confirmed', 'payment confirmed', 'ticket issued', 'ticket used']);
const PENDING_STATUSES = new Set(['pending', 'pending payment', 'pending verification']);
const CANCELLED_STATUSES = new Set(['cancelled', 'canceled', 'payment rejected', 'booking expired']);

function monthKey(date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function dateKey(date) {
    return `${monthKey(date)}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function buildAdminSummary({ bookings, movies, totalUsers }, now = new Date()) {
    const currentDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const confirmed = bookings.filter((booking) => CONFIRMED_STATUSES.has(String(booking.booking_status).toLowerCase()));
    const pending = bookings.filter((booking) => PENDING_STATUSES.has(String(booking.booking_status).toLowerCase()));
    const cancelled = bookings.filter((booking) => CANCELLED_STATUSES.has(String(booking.booking_status).toLowerCase()));
    const bookingValue = (items) => Number(items.reduce((sum, booking) => sum + Number(booking.total_price || 0), 0).toFixed(2));
    const ticketsIn = (booking) => booking.booking_seats?.filter((seat) => seat.is_active).length || 0;
    const ticketsSold = confirmed.reduce((sum, booking) => sum + ticketsIn(booking), 0);
    const currentMonth = monthKey(currentDay);
    const withinLastSevenDays = (booking) => {
        if (!booking.created_at) return false;
        const created = new Date(booking.created_at);
        const start = new Date(currentDay);
        start.setUTCDate(start.getUTCDate() - 6);
        return created >= start && created < new Date(currentDay.getTime() + 86400000);
    };

    const monthly = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(Date.UTC(currentDay.getUTCFullYear(), currentDay.getUTCMonth() - 11 + index, 1));
        const key = monthKey(date);
        const monthBookings = bookings.filter((booking) => booking.created_at && monthKey(new Date(booking.created_at)) === key);
        const monthConfirmed = monthBookings.filter((booking) => CONFIRMED_STATUSES.has(String(booking.booking_status).toLowerCase()));
        return {
            label: date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
            bookings: monthBookings.length,
            revenue: bookingValue(monthConfirmed),
        };
    });

    const movieMetrics = movies.map((movie) => {
        const relatedBookings = bookings.filter((booking) => booking.showtimes?.movie_id === movie.id);
        const relatedConfirmed = relatedBookings.filter((booking) => CONFIRMED_STATUSES.has(String(booking.booking_status).toLowerCase()));
        const ratings = movie.ratings || [];
        return {
            id: movie.id,
            title: movie.title,
            bookings: relatedBookings.length,
            ticketsSold: relatedConfirmed.reduce((sum, booking) => sum + ticketsIn(booking), 0),
            revenue: bookingValue(relatedConfirmed),
            averageRating: ratings.length
                ? Number((ratings.reduce((sum, rating) => sum + Number(rating.rating || 0), 0) / ratings.length).toFixed(1))
                : 0,
            reviewCount: movie.reviews?.length || 0,
        };
    }).sort((left, right) => right.ticketsSold - left.ticketsSold || right.bookings - left.bookings);

    const todayBookings = confirmed.filter((booking) => booking.created_at && dateKey(new Date(booking.created_at)) === dateKey(currentDay));
    const thisMonthBookings = confirmed.filter((booking) => booking.created_at && monthKey(new Date(booking.created_at)) === currentMonth);

    return {
        totalBookings: bookings.length,
        confirmedBookings: confirmed.length,
        pendingBookings: pending.length,
        cancelledBookings: cancelled.length,
        totalTicketsSold: ticketsSold,
        totalRevenue: bookingValue(confirmed),
        dailyRevenue: bookingValue(todayBookings),
        weeklyRevenue: bookingValue(confirmed.filter(withinLastSevenDays)),
        monthlyRevenue: bookingValue(thisMonthBookings),
        totalReviews: movies.reduce((sum, movie) => sum + (movie.reviews?.length || 0), 0),
        totalMovies: movies.length,
        totalUsers,
        revenueIsSimulated: true,
        branchReportingAvailable: false,
        monthly,
        movies: movieMetrics,
        popularMovies: movieMetrics.slice(0, 8),
        // The current schema has no cinema/branch relation to report by.
        branches: [],
    };
}

async function getAdminSummary() {
    const [bookings, movies, totalUsers, totalShowtimes] = await Promise.all([
        prisma.bookings.findMany({
            select: {
                total_price: true,
                booking_status: true,
                created_at: true,
                booking_seats: { select: { is_active: true } },
                showtimes: { select: { movie_id: true } },
            },
        }),
        prisma.movies.findMany({
            select: {
                id: true,
                title: true,
                ratings: { select: { rating: true } },
                reviews: { select: { id: true } },
            },
        }),
        prisma.users.count(),
        prisma.showtimes.count(),
    ]);

    return { ...buildAdminSummary({ bookings, movies, totalUsers }), totalShowtimes };
}

module.exports = { buildAdminSummary, getAdminSummary };
