const MIN_MARQUE = "Inconnue";

const CHAMPS_EMPLOYE_REMPLISSABLES = [
  "poste",
  "division",
  "structure",
  "service",
  "numeroPoste",
  "telephone",
  "email",
];

function clean(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function nullable(value) {
  const v = clean(value);
  return v ? v : null;
}

function token(length = 8) {
  const raw = Math.random().toString(36).slice(2, 2 + length).toUpperCase();
  return raw.padEnd(length, "X");
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function splitFullName(raw) {
  const parts = clean(raw).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { nom: "", prenom: "" };
  if (parts.length === 1) return { nom: parts[0], prenom: parts[0] };
  return { nom: parts.slice(0, -1).join(" "), prenom: parts[parts.length - 1] };
}

/**
 * Normalise un libellé de personne pour comparer deux saisies : minuscules,
 * sans accents ni ponctuation, espaces condensés.
 */
function normalizeName(value) {
  return clean(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

  /**
 * Recherche un employe deja enregistre correspondant aux informations fournies
 * (email, ou nom + prenom), sans tenir compte de la casse, des accents, de la
 * ponctuation ni de l'ordre nom/prenom.
 * Renvoie null si la personne est inconnue.
 *
 * SQLite ne gere pas la recherche insensible a la casse de Prisma : on tente
 * d'abord une correspondance exacte (rapide, indexee), puis on compare les
 * formes normalisees si la saisie differe des valeurs stockees.
 */
async function findExistingEmploye(tx, { nom, prenom, email }) {
  const wantedEmail = normalizeName(email);
  const wantedNom = normalizeName(nom);
  const wantedPrenom = normalizeName(prenom);
  if (![wantedEmail, wantedNom, wantedPrenom].some(Boolean)) return null;

  const cibles = [];
  if (email) cibles.push({ email: clean(email) });
  if (nom && prenom) {
    cibles.push({ AND: [{ nom: clean(nom) }, { prenom: clean(prenom) }] });
    cibles.push({ AND: [{ nom: clean(prenom) }, { prenom: clean(nom) }] });
  }
  for (const where of cibles) {
    const trouve = await tx.employe.findFirst({ where });
    if (trouve) return trouve;
  }

  const tous = await tx.employe.findMany();
  if (wantedEmail) {
    const byEmail = tous.find((e) => normalizeName(e.email) === wantedEmail);
    if (byEmail) return byEmail;
  }
  if (wantedNom && wantedPrenom) {
    const same = tous.find(
      (e) => normalizeName(e.nom) === wantedNom && normalizeName(e.prenom) === wantedPrenom,
    );
    if (same) return same;
    // Meme personne saisie dans l'autre sens (prenom NOM).
    return (
      tous.find((e) => normalizeName(e.nom) === wantedPrenom && normalizeName(e.prenom) === wantedNom) ||
      null
    );
  }
  return null;
}

/** Complete les champs vides de l'employe a partir de la saisie. */
async function fillEmploye(tx, employe, source) {
  const data = {};
  for (const field of CHAMPS_EMPLOYE_REMPLISSABLES) {
    const v = nullable(source[field]);
    if (v && !clean(employe[field])) data[field] = v;
  }
  if (Object.keys(data).length === 0) return employe;
  return tx.employe.update({ where: { idEmploye: employe.idEmploye }, data });
}

function splitMarqueModele(raw) {
  const parts = clean(raw).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { marque: "", modele: "" };
  return { marque: parts[0], modele: parts.slice(1).join(" ") || parts[0] };
}

async function freeInventaire(tx, wanted, seed) {
  const base = clean(wanted);
  if (base) {
    const taken = await tx.ordinateur.findUnique({ where: { numeroInventaire: base }, select: { idOrdinateur: true } });
    if (!taken) return base;
  }
  const prefix = base || seed;
  for (let i = 0; i < 10; i += 1) {
    const candidate = `${prefix}-${token(5)}`;
    const taken = await tx.ordinateur.findUnique({ where: { numeroInventaire: candidate }, select: { idOrdinateur: true } });
    if (!taken) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

async function freeNumeroSerie(tx, wanted) {
  const base = clean(wanted);
  if (base) {
    const taken = await tx.ordinateur.findUnique({ where: { numeroSerie: base }, select: { idOrdinateur: true } });
    if (!taken) return base;
  }
  const seed = base || "NC";
  for (let i = 0; i < 10; i += 1) {
    const candidate = `${seed}-${token(5)}`;
    const taken = await tx.ordinateur.findUnique({ where: { numeroSerie: candidate }, select: { idOrdinateur: true } });
    if (!taken) return candidate;
  }
  return `${seed}-${Date.now().toString(36).toUpperCase()}`;
}

async function freeAdresseMac(tx, wanted) {
  const base = clean(wanted);
  if (!base) return null;
  const taken = await tx.ordinateur.findUnique({ where: { adresseMac: base }, select: { idOrdinateur: true } });
  return taken ? null : base;
}

async function fillOrdinateur(tx, ord, source, defaults) {
  const marque = clean(source.marque) || clean(defaults.marque);
  const modele = clean(source.modele) || clean(defaults.modele);
  const data = {};
  if (marque && !clean(ord.marque)) data.marque = marque;
  if (modele && !clean(ord.modele)) data.modele = modele;
  for (const [field, value] of Object.entries({
    processeur: source.processeur,
    ram: source.ram,
    stockage: source.stockage,
    systemeExploitation: source.systemeExploitation,
    adresseIp: source.adresseIp,
    domaine: source.domaine,
    observation: source.observation,
  })) {
    const v = nullable(value);
    if (v && !clean(ord[field])) data[field] = v;
  }
  if (Object.keys(data).length === 0) return ord;
  // Materialise le stockage en entree structuree pour l'edition du parc.
  if (data.stockage) data.stockages = { create: [{ capacite: data.stockage }] };
  return tx.ordinateur.update({ where: { idOrdinateur: ord.idOrdinateur }, data });
}

/**
 * Retourne l'employé identifié par idEmploye, sinon un employé déjà
 * enregistré correspondant aux informations fournies (même personne), sinon le
 * crée automatiquement. Cette fonction est la source de vérité : tous les
 * formulaires passent par elle pour rattacher un employé à un document.
 */
async function resolveEmploye(tx, options = {}) {
  const { idEmploye, employe, defaults = {} } = options;

  if (idEmploye) {
    const found = await tx.employe.findUnique({ where: { idEmploye: Number(idEmploye) } });
    if (found) return found;
  }

  const source = employe && typeof employe === "object" ? employe : {};
  const fromDefault = splitFullName(defaults.nomComplet || "");
  const nom = clean(source.nom) || clean(defaults.nom) || fromDefault.nom;
  const prenom = clean(source.prenom) || clean(defaults.prenom) || fromDefault.prenom;
  if (!nom || !prenom) return null;

  const existing = await findExistingEmploye(tx, { nom, prenom, email: clean(source.email) });
  if (existing) return fillEmploye(tx, existing, { ...defaults, ...source });

  return tx.employe.create({
    data: {
      nom,
      prenom,
      poste: nullable(source.poste) || nullable(defaults.poste),
      division: nullable(source.division) || nullable(defaults.division),
      structure: nullable(source.structure) || nullable(defaults.structure),
      service: nullable(source.service) || nullable(defaults.service),
      numeroPoste: nullable(source.numeroPoste) || nullable(defaults.numeroPoste),
      telephone: nullable(source.telephone) || nullable(defaults.telephone),
      email: nullable(source.email) || nullable(defaults.email),
    },
  });
}

/**
 * Retourne l'ordinateur identifié par idOrdinateur, sinon recherche un
 * ordinateur correspondant (inventaire ou numéro de série) et le complète,
 * sinon le crée automatiquement.
 */
async function resolveOrdinateur(tx, options = {}) {
  const { idOrdinateur, ordinateur, defaults = {} } = options;

  if (idOrdinateur) {
    const found = await tx.ordinateur.findUnique({ where: { idOrdinateur: Number(idOrdinateur) } });
    if (found) return found;
  }

  const source = ordinateur && typeof ordinateur === "object" ? ordinateur : {};
  const merged = {
    ...defaults,
    ...source,
  };

  const numeroSerie = clean(merged.numeroSerie);
  const numeroInventaire = clean(merged.numeroInventaire);

  let existing = null;
  if (numeroSerie) existing = await tx.ordinateur.findUnique({ where: { numeroSerie } });
  if (!existing && numeroInventaire) existing = await tx.ordinateur.findUnique({ where: { numeroInventaire } });
  if (existing) return fillOrdinateur(tx, existing, source, defaults);

  const marqueModele = splitMarqueModele(clean(merged.marqueModele));
  const marque = clean(merged.marque) || marqueModele.marque || MIN_MARQUE;
  const modele = clean(merged.modele) || marqueModele.modele || marque;
  const seed = numeroInventaire || numeroSerie || marque;

  return tx.ordinateur.create({
    data: {
      numeroInventaire: await freeInventaire(tx, numeroInventaire, seed),
      numeroSerie: await freeNumeroSerie(tx, numeroSerie),
      marque,
      modele,
      processeur: nullable(merged.processeur),
      ram: nullable(merged.ram),
      stockage: nullable(merged.stockage),
      stockages: nullable(merged.stockage) ? { create: [{ capacite: clean(merged.stockage) }] } : undefined,
      systemeExploitation: nullable(merged.systemeExploitation),
      adresseMac: await freeAdresseMac(tx, merged.adresseMac),
      adresseIp: nullable(merged.adresseIp),
      domaine: nullable(merged.domaine),
      statut: merged.statut || defaults.statut || "EN_STOCK",
      observation: nullable(merged.observation),
    },
  });
}

async function affecterEmploye(tx, idEmploye, idOrdinateur, dateDebut) {
  if (!idEmploye || !idOrdinateur) return;
  const current = await tx.affectation.findFirst({
    where: { idEmploye, idOrdinateur, statut: "ACTIVE" },
    select: { idAffectation: true },
  });
  if (current) return;
  await tx.affectation.create({
    data: {
      idEmploye,
      idOrdinateur,
      dateDebut: dateDebut ? new Date(dateDebut) : new Date(),
      statut: "ACTIVE",
    },
  });
}

/**
 * Champs d'un document derives d'un employe enregistre.
 * Les documents gardent une copie de ces informations pour rester lisibles et
 * imprimables meme si la fiche employe change ensuite ; a chaque creation, la
 * source de verite reste la table Employe.
 */
function employeFields(employe = {}) {
  return {
    nom: nullable(employe.nom),
    prenom: nullable(employe.prenom),
    poste: nullable(employe.poste),
    structure: nullable(employe.structure),
    service: nullable(employe.service),
    division: nullable(employe.division),
    numeroPoste: nullable(employe.numeroPoste),
    telephone: nullable(employe.telephone),
    email: nullable(employe.email),
  };
}

/**
 * Champs materiels d'une fiche de formatage derives d'un ordinateur enregistre.
 * Evite de ressaisir le stockage, le numero de serie ou la RAM dans chaque fiche.
 */
function ordinateurFields(ordinateur = {}) {
  const marqueEtModel = [clean(ordinateur.marque), clean(ordinateur.modele)].filter(Boolean).join(" ");
  return {
    marqueEtModel: marqueEtModel || MIN_MARQUE,
    numSerie: nullable(ordinateur.numeroSerie),
    disqueSsd: nullable(ordinateur.stockage),
    precesseur: nullable(ordinateur.processeur),
    ram: nullable(ordinateur.ram),
    osInstalle: nullable(ordinateur.systemeExploitation),
  };
}

module.exports = {
  clean,
  nullable,
  splitFullName,
  splitMarqueModele,
  normalizeName,
  findExistingEmploye,
  resolveEmploye,
  resolveOrdinateur,
  affecterEmploye,
  employeFields,
  ordinateurFields,
  httpError,
};
