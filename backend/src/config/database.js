const { Pool } = require('pg');
require('dotenv').config();

// Create PostgreSQL connection pool
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Test database connection
const connectDB = async () => {
    try {
        const result = await pool.query('SELECT NOW()');

        console.log('PostgreSQL Connected Successfully!');
        console.log('Database Time:', result.rows[0].now);
    } catch (error) {
        console.error('PostgreSQL Connection Failed:', error.message);
        process.exit(1);
    }
};

module.exports = {
    pool,
    connectDB,
};