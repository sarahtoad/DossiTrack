require("dotenv/config");
const path = require("path");
const fs = require("fs");
const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
const { PrismaClient } = require("@prisma/client");
const { dataDir, uploadsDir } = require("./paths");

const dbUrl = process.env.DATABASE_URL || `file:${path.join(dataDir(), "dev.db")}`;
fs.mkdirSync(uploadsDir(), { recursive: true });

const adapter = new PrismaBetterSqlite3({
  url: dbUrl,
  timestampFormat: "unixepoch-ms",
});

const prisma = new PrismaClient({ adapter });

module.exports = { prisma };