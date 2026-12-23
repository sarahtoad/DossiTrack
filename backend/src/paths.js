const os = require("os");
const path = require("path");

function dataDir() {
  if (process.env.APP_DATA_DIR) return process.env.APP_DATA_DIR;
  if (process.env.DATABASE_URL) return path.join(__dirname, "..", "..");
  return path.join(os.homedir(), "AppData", "Local", "DossiTrack", "data");
}

function uploadsDir() {
  if (process.env.APP_DATA_DIR) return path.join(process.env.APP_DATA_DIR, "data", "uploads");
  return path.join(dataDir(), "uploads");
}

module.exports = { dataDir, uploadsDir };
