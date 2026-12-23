const { app, BrowserWindow, Menu, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const net = require("net");
const http = require("http");
const { spawn } = require("child_process");

const APP_NAME = "Gestion Documentaire";
const HOST = "127.0.0.1";
const PORTS_CANDIDATS = [3000, 3001, 3002, 3003, 3004, 3005];

let fenetre = null;
let serveur = null;
let port = null;
let crashSignale = false;

function dossierDonnees() {
  return process.env.APP_DATA_DIR || path.join(app.getPath("appData"), "DocumentManager");
}

function dossierJournal() {
  return path.join(dossierDonnees(), "logs");
}

function premierDossier(candidats, fichier) {
  return candidats.find((dossier) => fs.existsSync(path.join(dossier, fichier))) || candidats[0];
}

function dossierServeur() {
  if (!app.isPackaged) return path.join(__dirname, "backend");
  const racines = [process.resourcesPath, path.join(process.resourcesPath, "app")];
  return premierDossier(
    racines.map((racine) => path.join(racine, "server")),
    "index.js",
  );
}

function executableServeur() {
  if (!app.isPackaged) return process.env.DSTSR_NODE || "node";
  const racines = [process.resourcesPath, path.join(process.resourcesPath, "app")];
  return path.join(premierDossier(racines.map((racine) => path.join(racine, "runtime")), "node.exe"), "node.exe");
}

function portLibre(candidats) {
  return new Promise((resolve) => {
    let i = 0;
    const suivant = () => {
      if (i >= candidats.length) return resolve(0);
      const cible = candidats[i++];
      const test = net.createServer();
      test.once("error", suivant);
      test.once("listening", () => test.close(() => resolve(cible)));
      test.listen(cible, HOST);
    };
    suivant();
  });
}

function ajouterJournal(source, texte) {
  if (!texte) return;
  const ligne = `[${new Date().toISOString()}] ${source} ${texte}`;
  process.stdout.write(ligne);
  try {
    fs.mkdirSync(dossierJournal(), { recursive: true });
    fs.appendFileSync(path.join(dossierJournal(), "serveur.log"), ligne);
  } catch {
    /* le journal est un confort, pas une obligation */
  }
}

function demarrerServeur() {
  return new Promise((resolve, reject) => {
    const dossier = dossierServeur();
    const binaire = executableServeur();
    if (!fs.existsSync(path.join(dossier, "index.js"))) {
      return reject(new Error(`Server not found: ${dossier}`));
    }
    if (!fs.existsSync(binaire) && binaire !== "node") {
      return reject(new Error(`Runtime not found: ${binaire}`));
    }

    const donnees = dossierDonnees();
    fs.mkdirSync(path.join(donnees, "data", "uploads"), { recursive: true });

    const enfant = spawn(binaire, ["index.js"], {
      cwd: dossier,
      windowsHide: true,
      env: {
        ...process.env,
        NODE_ENV: "production",
        APP_DATA_DIR: donnees,
        APP_PARENT_PID: String(process.pid),
        DATABASE_URL: `file:${path.join(donnees, "data", "dev.db")}`,
        PORT: String(port),
      },
    });

    serveur = enfant;
    enfant.stdout.on("data", (b) => ajouterJournal("serveur", b.toString()));
    enfant.stderr.on("data", (b) => ajouterJournal("serveur", b.toString()));
    enfant.on("error", (err) => ajouterJournal("erreur", err.message));
    enfant.on("exit", (code) => {
      serveur = null;
      if (code !== 0 && code !== null && !app.isQuitting) {
        ajouterJournal("erreur", `Server stopped (code ${code}).`);
        if (!crashSignale) {
          crashSignale = true;
          erreurFatale(new Error(`Server stopped (code ${code}).`));
          app.quit();
        }
      }
    });

    attendreSante()
      .then(resolve)
      .catch((err) => {
        arreterServeur();
        reject(err);
      });
  });
}

function arreterServeur() {
  if (!serveur) return;
  const enfant = serveur;
  serveur = null;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(enfant.pid), "/f", "/t"], { windowsHide: true });
  } else {
    enfant.kill("SIGTERM");
  }
}

function attendreSante(delaiMax = 45000) {
  const origine = Date.now();
  return new Promise((resolve, reject) => {
    const essai = () => {
      const requete = http.get({ host: HOST, port, path: "/api/health", timeout: 2000 }, (reponse) => {
        reponse.resume();
        if (reponse.statusCode === 200) return resolve(port);
        reporter();
      });
      requete.on("error", reporter);
      requete.on("timeout", () => {
        requete.destroy();
        reporter();
      });
    };
    const reporter = () => {
      if (Date.now() - origine > delaiMax) return reject(new Error("Le serveur n'a pas demarre a temps."));
      setTimeout(essai, 300);
    };
    essai();
  });
}

function construireMenu() {
  return Menu.buildFromTemplate([
    {
      label: "File",
      submenu: [
        {
          label: "Open data folder",
          click: () => shell.openPath(dossierDonnees()),
        },
        { type: "separator" },
        { label: "Quit", accelerator: "CmdOrCtrl+Q", click: () => app.quit() },
      ],
    },
    {
      label: "View",
      submenu: [
        { label: "Reload", accelerator: "F5", click: () => fenetre?.webContents.reload() },
        { type: "separator" },
        { role: "zoomIn", label: "Zoom in" },
        { role: "zoomOut", label: "Zoom out" },
        { role: "resetZoom", label: "Reset zoom" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Fullscreen" },
        { role: "toggleDevTools", label: "Developer tools" },
      ],
    },
  ]);
}

function ouvrirFenetre() {
  fenetre = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: "#f8fafc",
    title: APP_NAME,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  fenetre.once("ready-to-show", () => fenetre.show());
  fenetre.on("closed", () => {
    fenetre = null;
  });
  fenetre.webContents.on("page-title-updated", (evenement) => {
    evenement.preventDefault();
    fenetre.setTitle(APP_NAME);
  });

  fenetre.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  fenetre.webContents.on("will-navigate", (evenement, url) => {
    if (!url.startsWith(`http://${HOST}:${port}`)) {
      evenement.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  fenetre.loadURL(`http://${HOST}:${port}/`);
}

function erreurFatale(err) {
  ajouterJournal("erreur", err.stack || err.message);
  const journal = path.join(dossierJournal(), "serveur.log");
  dialog.showMessageBoxSync({
    type: "error",
    title: `${APP_NAME} - startup error`,
    message: "The application could not start.",
    detail: `${err.message}\n\nLog: ${journal}`,
  });
}

const instanceUnique = app.requestSingleInstanceLock();
if (!instanceUnique) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!fenetre) return;
    if (fenetre.isMinimized()) fenetre.restore();
    fenetre.focus();
  });

  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    app.isQuitting = true;
    arreterServeur();
  });
  app.on("will-quit", arreterServeur);

  app.whenReady().then(async () => {
    if (process.platform === "win32") app.setAppUserModelId("com.example.documentmanager");
    Menu.setApplicationMenu(construireMenu());
    try {
      port = await portLibre(process.env.APP_PORT ? [Number(process.env.APP_PORT)] : PORTS_CANDIDATS);
      await demarrerServeur();
      ouvrirFenetre();
    } catch (err) {
      erreurFatale(err);
      app.quit();
    }
  });
}
