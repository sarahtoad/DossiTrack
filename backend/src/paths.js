const os = require("os");
const path = require("path");

function dataDir() {
  if (process.env.APP_DATA_DIR) return process.env.APP_DATA_DIR;
  if (process.env.DATABASE_URL) return path.join(__dirname, "..", "..");
  return path.join(os.homedir(), "AppData", "Local", "GestionDocumentaire", "data");
}

function uploadsDir() {
  return path.join(dataDir(), "uploads");
}

module.exports = { dataDir, uploadsDir };
