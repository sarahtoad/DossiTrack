const fs = require("fs");
const os = require("os");
const path = require("path");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dossitrack-migrate-"));
const db = path.join(tmp, "dev.db");
process.env.DATABASE_URL = `file:${db}`;

const { appliquerMigrations } = require("../backend/src/migrate");

(async () => {
  const appliquees = appliquerMigrations();
  console.log("appliquees:", appliquees.length);
  const deuxieme = appliquerMigrations();
  console.log("idempotent (0 attendu):", deuxieme.length);
const Database = require("../backend/node_modules/better-sqlite3");

  const conn = new Database(db);
  const tables = conn
    .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    .all()
    .map((r) => r.name);
  console.log("tables:", tables.join(", "));
  const migrations = conn.prepare("SELECT migration_name FROM _prisma_migrations ORDER BY migration_name").all();
  console.log("lignes _prisma_migrations:", migrations.length);
  const stockageCols = conn.prepare("PRAGMA table_info('ordinateur')").all().map((c) => `${c.name}:${c.notnull ? 1 : 0}`);
  console.log("ordinateur:", stockageCols.join(" "));
  const idx = conn.prepare("PRAGMA index_list('ordinateur')").all().length;
  console.log("index ordinateur:", idx);
  conn.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("OK");
})().catch((e) => {
  console.error("ECHEC:", e);
  process.exit(1);
});

