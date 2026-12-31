const express = require('express');
const cors = require('cors');
const env = require('./config/env');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const healthRoutes = require('./routes/health.routes');
const movieRoutes = require('./routes/movie.routes');
const genreRoutes = require('./routes/genre.routes');
const showtimeRoutes = require('./routes/showtime.routes');
const seatRoutes = require('./routes/seat.routes');
const bookingRoutes = require('./routes/booking.routes');
const ticketRoutes = require('./routes/ticket.routes');
const watchlistRoutes = require('./routes/watchlist.routes');
const reviewRoutes = require('./routes/review.routes');
const commentRoutes = require('./routes/comment.routes');
const feedbackRoutes = require('./routes/feedback.routes');
const resaleRoutes = require('./routes/resale.routes');
const adminRoutes = require('./routes/admin.routes');
const errorMiddleware = require('./middleware/error.middleware');

const app = express();

// Middleware
app.use(cors({
    origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(Object.assign(new Error('Origin is not allowed by CORS.'), { statusCode: 403 }));
    },
}));
app.use(express.json({ limit: '100kb' }));

// Authentication Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/movie', movieRoutes);
app.use('/api/genres', genreRoutes);
app.use('/api/showtimes', showtimeRoutes);
app.use('/api', seatRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api', reviewRoutes);
app.use('/api', commentRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/resales', resaleRoutes);

// Welcome Route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Cinema Watchlist API'
    });
});

app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found.' });
});

app.use(errorMiddleware);

module.exports = app;
