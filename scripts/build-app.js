const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const RACINE = path.join(__dirname, "..");
const BACKEND = path.join(RACINE, "backend");
const FRONTEND = path.join(RACINE, "frontend");
const ETAPE = path.join(RACINE, "build", "app");
const MODULES = path.join(BACKEND, "node_modules");
const DEST_MODULES = path.join(ETAPE, "server", "node_modules");

const MOINS = ["prisma"]; // CLI de developpement : inutile a l'execution

function dire(message) {
  console.log(`[build-app] ${message}`);
}

function lireJson(fichier) {
  return JSON.parse(fs.readFileSync(fichier, "utf8"));
}

function resoudre(nom, depuis) {
  let courant = depuis;
  while (true) {
    const candidat = path.join(courant, "node_modules", nom);
    if (fs.existsSync(path.join(candidat, "package.json"))) return candidat;
    const parent = path.dirname(courant);
    if (parent === courant || !courant.startsWith(BACKEND)) return null;
    courant = parent;
  }
}

function fermeture(roots) {
  const vus = new Set();
  const trouves = [];
  const pile = roots.map((nom) => ({ nom, depuis: BACKEND }));
  while (pile.length) {
    const { nom, depuis } = pile.pop();
    const dossier = resoudre(nom, depuis);
    if (!dossier) {
      if (MOINS.includes(nom)) continue;
      throw new Error(`Dependance introuvable : ${nom} (depuis ${depuis})`);
    }
    if (vus.has(dossier)) continue;
    vus.add(dossier);
    trouves.push(dossier);
    const manifeste = lireJson(path.join(dossier, "package.json"));
    const suivants = {
      ...(manifeste.dependencies || {}),
      ...(manifeste.optionalDependencies || {}),
    };
    for (const suivant of Object.keys(suivants)) pile.push({ nom: suivant, depuis: dossier });
  }

  const retenus = [];
  for (const dossier of trouves) {
    const relatif = path.relative(MODULES, dossier).split(path.sep).join("/");
    if (retenus.some((r) => relatif.startsWith(`${r}/`))) continue;
    retenus.push(relatif);
  }
  return retenus.sort();
}

function copier(origine, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(origine, destination, { recursive: true, force: true });
}

function versionNode(binaire) {
  try {
    return execFileSync(binaire, ["-v"], { encoding: "utf8" }).trim();
  } catch {
    return "inconnue";
  }
}

function trouverRuntime() {
  // Le runtime embarque doit correspondre au binaire natif better-sqlite3 :
  // on privilegie le node du poste de developpement, puis le runtime deja copie.
  const candidats = [
    process.env.DSTSR_RUNTIME,
    process.execPath,
    path.join(BACKEND, "build", "release", "runtime", "node.exe"),
  ].filter(Boolean);
  for (const candidat of candidats) {
    if (fs.existsSync(candidat) && path.basename(candidat).toLowerCase() === "node.exe") return candidat;
  }
  throw new Error("Aucun runtime node.exe trouve pour l'executable.");
}

function verifierAbi(runtime) {
  const test = path.join(ETAPE, "server", "verif-abi.cjs");
  fs.writeFileSync(test, "new (require('better-sqlite3'))(':memory:').close();\n");
  try {
    execFileSync(runtime, [test], { cwd: path.join(ETAPE, "server"), stdio: "pipe" });
    dire("Compatibilite binaire native : OK");
  } catch (err) {
    throw new Error(
      `Le runtime ${runtime} (${versionNode(runtime)}) ne peut pas charger better-sqlite3.\n` +
        `Version du binaire : ${versionNode(process.execPath)}\n${err.stderr || err.message}`,
    );
  } finally {
    fs.rmSync(test, { force: true });
  }
}

function construireFront() {
  const indexHtml = path.join(FRONTEND, "dist", "index.html");
  if (!fs.existsSync(indexHtml)) {
    dire("Construction du front...");
    execFileSync("npm", ["run", "build"], { cwd: FRONTEND, stdio: "inherit", shell: true });
  }
}

function principal() {
  construireFront();

  dire("Nettoyage de l'etape...");
  fs.rmSync(ETAPE, { recursive: true, force: true });
  fs.mkdirSync(ETAPE, { recursive: true });

  const serveur = path.join(ETAPE, "server");
  dire("Copie du serveur...");
  copier(path.join(BACKEND, "index.js"), path.join(serveur, "index.js"));
  copier(path.join(BACKEND, "src"), path.join(serveur, "src"));
  copier(path.join(BACKEND, "prisma", "migrations"), path.join(serveur, "prisma", "migrations"));
  copier(path.join(FRONTEND, "dist"), path.join(ETAPE, "web"));

  const manifeste = lireJson(path.join(BACKEND, "package.json"));
  const roots = Object.keys(manifeste.dependencies || {}).filter((nom) => !MOINS.includes(nom));
  const retenus = fermeture(roots);
  dire(`Dependances de production : ${retenus.length} paquets`);
  for (const relatif of retenus) {
    copier(path.join(MODULES, relatif), path.join(DEST_MODULES, relatif));
  }
  copier(path.join(MODULES, ".prisma"), path.join(DEST_MODULES, ".prisma"));

  const runtime = trouverRuntime();
  dire(`Runtime : ${runtime} (${versionNode(runtime)})`);
  copier(runtime, path.join(ETAPE, "runtime", "node.exe"));

  verifierAbi(path.join(ETAPE, "runtime", "node.exe"));

  const taille = (fs.statSync(path.join(ETAPE, "runtime", "node.exe")).size);
  const total = (function tailleRepertoire() {
    let somme = 0;
    const pile = [ETAPE];
    while (pile.length) {
      const courant = pile.pop();
      for (const entree of fs.readdirSync(courant, { withFileTypes: true })) {
        const complet = path.join(courant, entree.name);
        if (entree.isDirectory()) pile.push(complet);
        else somme += fs.statSync(complet).size;
      }
    }
    return somme;
  })();
  dire(`Etape prete : ${ETAPE} (${(total / 1048576).toFixed(0)} Mo, runtime ${(taille / 1048576).toFixed(0)} Mo)`);
}

principal();
