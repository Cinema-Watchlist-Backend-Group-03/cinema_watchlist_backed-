const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication Routes
app.use('/api/auth', authRoutes);

// Welcome Route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Cinema Watchlist API'
    });
});

module.exports = app;