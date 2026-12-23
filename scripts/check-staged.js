const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const ETAPE = path.join(__dirname, "..", "build", "app");
const runtime = path.join(ETAPE, "runtime", "node.exe");
const serveur = path.join(ETAPE, "server");
const donnees = fs.mkdtempSync(path.join(os.tmpdir(), "dossitrack-smoke-"));

function requete(chemin) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: "127.0.0.1", port: 3987, path: chemin, timeout: 4000 }, (r) => {
        let corps = "";
        r.on("data", (b) => (corps += b));
        r.on("end", () => resolve({ code: r.statusCode, type: r.headers["content-type"], corps }));
      })
      .on("error", reject);
  });
}

(async () => {
  console.log("données de test:", donnees);
  const enfant = spawn(runtime, ["index.js"], {
    cwd: serveur,
    windowsHide: true,
    env: {
      ...process.env,
      APP_DATA_DIR: donnees,
      DATABASE_URL: `file:${path.join(donnees, "data", "dev.db")}`,
      PORT: "3987",
    },
  });
  const sortie = [];
  enfant.stdout.on("data", (b) => sortie.push(b.toString()));
  enfant.stderr.on("data", (b) => sortie.push(b.toString()));

  const demarre = Date.now();
  let pret = false;
  while (Date.now() - demarre < 40000) {
    try {
      await requete("/api/health");
      pret = true;
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  if (!pret) {
    console.log("JOURNAL:\n" + sortie.join(""));
    throw new Error("le serveur ne repond pas");
  }

  const sante = await requete("/api/health");
  console.log("health:", sante.code, sante.corps);
  const racine = await requete("/");
  console.log("GET /:", racine.code, racine.type, racine.corps.slice(0, 60).replace(/\n/g, " "));
  const api = await requete("/api/ordinateurs");
  console.log("GET /api/ordinateurs:", api.code, api.corps.slice(0, 80));
  const spa = await requete("/interventions");
  console.log("GET /interventions (SPA):", spa.code, spa.type);

  console.log("base creee:", fs.existsSync(path.join(donnees, "data", "dev.db")));
  console.log("dossier uploads:", fs.existsSync(path.join(donnees, "data", "uploads")));

  const env = spawn("taskkill", ["/pid", String(enfant.pid), "/f", "/t"], { windowsHide: true });
  await new Promise((r) => env.on("exit", r));
  console.log("arrete, code", enfant.exitCode);
  console.log("JOURNAL:\n" + sortie.join(""));
  fs.rmSync(donnees, { recursive: true, force: true });
})().catch((e) => {
  console.error("ECHEC:", e.message);
  process.exit(1);
});
