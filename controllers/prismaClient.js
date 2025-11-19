const { PrismaClient } = require('@prisma/client');

// single shared Prisma client for the app
const prisma = new PrismaClient();

module.exports = prisma;
