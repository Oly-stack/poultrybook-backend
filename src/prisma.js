require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

// Create the adapter using your Neon connection string from .env
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// Pass the adapter into PrismaClient
const prisma = new PrismaClient({ adapter });

module.exports = prisma;