const { PrismaClient } = require('../generated/prisma');

const prisma = new PrismaClient();

async function connectDB() {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log('PostgreSQL connected through Prisma.');
}

async function disconnectDB() {
    await prisma.$disconnect();
}

module.exports = { prisma, connectDB, disconnectDB };
