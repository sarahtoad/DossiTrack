const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Database = require("better-sqlite3");

const MIGRATIONS_TABLE = "_prisma_migrations";

function migrationsDir() {
  return process.env.APP_MIGRATIONS_DIR || path.join(__dirname, "..", "prisma", "migrations");
}

function databaseFile() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required to apply migrations.");
  if (!url.startsWith("file:")) throw new Error(`Unsupported database URL: ${url}`);
  return path.resolve(url.slice("file:".length));
}

function ensureTable(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS "${MIGRATIONS_TABLE}" (
  id TEXT PRIMARY KEY NOT NULL,
  checksum TEXT NOT NULL,
  finished_at DATETIME,
  migration_name TEXT NOT NULL,
  logs TEXT,
  rolled_back_at DATETIME,
  started_at DATETIME NOT NULL,
  applied_steps_count INTEGER UNSIGNED NULL
)`);
}

function appliedNames(db) {
  const rows = db
    .prepare(
      `SELECT migration_name FROM "${MIGRATIONS_TABLE}"
       WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
    )
    .all();
  return new Set(rows.map((r) => r.migration_name));
}

function pendingMigrations() {
  const dir = migrationsDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .map((name) => {
      const file = path.join(dir, name, "migration.sql");
      if (!fs.existsSync(file)) return null;
      return { name, sql: fs.readFileSync(file, "utf8") };
    })
    .filter(Boolean);
}

function applyOne(db, migration) {
  const startedAt = new Date();
  db.exec("BEGIN");
  try {
    db.exec(migration.sql);
    db.prepare(
      `INSERT INTO "${MIGRATIONS_TABLE}"
         (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
       VALUES (?, ?, ?, ?, ?, 1)`,
    ).run(
      crypto.randomUUID(),
      crypto.createHash("sha256").update(migration.sql).digest("hex"),
      new Date().toISOString(),
      migration.name,
      startedAt.toISOString(),
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw new Error(`Migration ${migration.name}: ${err.message}`);
  }
}

function appliquerMigrations() {
  const file = databaseFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  try {
    ensureTable(db);
    const dejaAppliquees = appliedNames(db);
    const enAttente = pendingMigrations().filter((m) => !dejaAppliquees.has(m.name));
    for (const migration of enAttente) {
      applyOne(db, migration);
      console.log(`Migration applied: ${migration.name}`);
    }
    return enAttente.map((m) => m.name);
  } finally {
    db.close();
  }
}

module.exports = { appliquerMigrations };
