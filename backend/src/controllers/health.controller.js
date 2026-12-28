const { prisma } = require('../config/database');
const { success, failure } = require('../utils/response');

async function health(req, res) {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return success(res, 200, 'API and database are healthy.', {
            status: 'ok',
            database: 'connected',
            uptime_seconds: Math.floor(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Health check database query failed:', error.message);
        return failure(res, 503, 'API is running but the database is unavailable.');
    }
}

module.exports = { health };
