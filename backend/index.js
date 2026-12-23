require("dotenv/config");
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { uploadsDir } = require("./src/paths");

const app = express();
const port = process.env.PORT || 3000;

app.use("/uploads", express.static(uploadsDir()));
app.use(express.json({ limit: "25mb" }));

app.use("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/motifs", require("./src/routes/motifs"));
const documentTypes = require("./src/routes/document-types");
app.use("/api/document-types", documentTypes.router);
app.use("/api/champs", documentTypes.champsRouter);
app.use("/api/relation-types", documentTypes.relationsRouter);
app.use("/api/documents", require("./src/routes/documents"));
app.use("/api/interventions", require("./src/routes/interventions"));
app.use("/api/employes", require("./src/routes/employes"));
app.use("/api/ordinateurs", require("./src/routes/ordinateurs"));

const webDir = [
  path.join(__dirname, "..", "web"),
  path.join(__dirname, "..", "frontend", "dist"),
  path.join(__dirname, "dist"),
].find((p) => fs.existsSync(p));
const indexHtml = webDir ? path.join(webDir, "index.html") : null;

if (webDir && indexHtml) {
  app.use(express.static(webDir));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.url.startsWith("/api") && !req.url.startsWith("/uploads")) {
      return res.sendFile(indexHtml);
    }
    next();
  });
} else {
  console.log("Frontend build not found (API only).");
}

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === "P2002") return res.status(409).json({ error: "Duplicate value for a unique field." });
  if (err.code === "P2025") return res.status(404).json({ error: "Record not found." });
  if (err.code === "P2003") return res.status(409).json({ error: "This record is referenced by other data." });
  res.status(err.status || 500).json({ error: err.message });
});

const { appliquerMigrations } = require("./src/migrate");
const { prisma } = require("./src/prisma");

async function arreter() {
  const exit = () => process.exit(0);
  process.once("exit", exit);
  setTimeout(exit, 3000).unref();
  try {
    await prisma.$disconnect();
  } catch {
    exit();
  }
  process.exit(0);
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, arreter);

const parentPid = Number(process.env.APP_PARENT_PID);
if (parentPid > 1) {
  setInterval(() => {
    try {
      process.kill(parentPid, 0);
    } catch {
      console.log("Desktop app closed, stopping server.");
      arreter();
    }
  }, 4000).unref();
}

(async () => {
  try {
    appliquerMigrations();
  } catch (err) {
    console.error("Migration error:", err.message);
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
})();
