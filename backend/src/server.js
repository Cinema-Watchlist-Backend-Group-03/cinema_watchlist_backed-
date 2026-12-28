
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/database');
const env = require('./config/env');

const startServer = async () => {
    try {
        // Connect to PostgreSQL
        await connectDB();

        // Start Express Server
        const server = app.listen(env.port, () => {
            console.log('================================');
            console.log(' Server started successfully!');
            console.log(` Local: http://localhost:${env.port}`);
            console.log(` Browser: http://127.0.0.1:${env.port}`);
            console.log('================================');
        });

        const shutdown = () => server.close(async () => {
            await disconnectDB();
            process.exit(0);
        });
        process.once('SIGINT', shutdown);
        process.once('SIGTERM', shutdown);

    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
};

if (require.main === module) startServer();

module.exports = { startServer };
