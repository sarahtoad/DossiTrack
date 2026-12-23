const { httpError } = require("./references");

const CHAMP_TYPES = new Set(["TEXTE", "TEXTE_LONG", "NOMBRE", "DATE", "BOOLEEN", "LISTE"]);
const SENS = new Set(["UNIDIRECTIONNEL", "BIDIRECTIONNEL"]);
const CARDINALITES = new Set(["UN", "PLUSIEURS"]);
const DIVISIONS = new Set(["DIV1", "DIV2", "DIV3", "DIV4", "DIV5", "DIV6", "DIV7", "DIV8", "DIV9", "DIV10", "DIV11", "DIV12", "DIV13"]);
const VERSIONS = new Set(["V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9", "V10"]);

function slug(value, fallback = "champ") {
  const s = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return s || fallback;
}

function parseOptions(options) {
  if (!options) return [];
  try {
    const parsed = typeof options === "string" ? JSON.parse(options) : options;
    return Array.isArray(parsed) ? parsed.map((o) => String(o).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function normaliserValeur(champ, entree) {
  const brut = entree === undefined || entree === null ? "" : String(entree).trim();
  if (!brut) {
    if (champ.obligatoire) throw httpError(400, `Le champ « ${champ.nom} » est obligatoire.`);
    return null;
  }
  if (champ.type === "NOMBRE") {
    const n = Number(brut);
    if (!Number.isFinite(n)) throw httpError(400, `Le champ « ${champ.nom} » doit être un nombre.`);
    return String(n);
  }
  if (champ.type === "DATE") {
    if (Number.isNaN(Date.parse(brut))) throw httpError(400, `Le champ « ${champ.nom} » doit être une date valide.`);
    return new Date(brut).toISOString().slice(0, 10);
  }
  if (champ.type === "BOOLEEN") {
    return ["true", "1", "oui", "yes"].includes(brut.toLowerCase()) ? "true" : "false";
  }
  if (champ.type === "LISTE") {
    const options = parseOptions(champ.options);
    if (options.length && !options.includes(brut)) {
      throw httpError(400, `Valeur invalide pour « ${champ.nom} ».`);
    }
  }
  return brut;
}

async function enregistrerValeurs(tx, idDocument, idDocumentType, valeurs) {
  const champs = await tx.champDocument.findMany({ where: { idDocumentType } });
  const connues = new Set(champs.map((c) => c.cle));
  const entrees = valeurs && typeof valeurs === "object" ? valeurs : {};
  for (const cle of Object.keys(entrees)) {
    if (!connues.has(cle)) throw httpError(400, `Champ inconnu : ${cle}`);
  }
  await tx.valeurChamp.deleteMany({ where: { idDocument } });
  const lignes = [];
  for (const champ of champs) {
    const valeur = normaliserValeur(champ, entrees[champ.cle]);
    if (valeur !== null) lignes.push({ idDocument, idChamp: champ.idChamp, valeur });
  }
  if (lignes.length) await tx.valeurChamp.createMany({ data: lignes });
}

async function creerLien(tx, { idRelationType, idDocumentSource, idDocumentCible }) {
  const sourceId = Number(idDocumentSource);
  const cibleId = Number(idDocumentCible);
  if (!sourceId || !cibleId) throw httpError(400, "Les deux documents sont requis.");
  if (sourceId === cibleId) throw httpError(400, "Un document ne peut pas être lié à lui-même.");

  const relation = await tx.relationType.findUnique({ where: { idRelationType: Number(idRelationType) } });
  if (!relation || !relation.actif) throw httpError(400, "Type de relation introuvable ou inactif.");

  const [source, cible] = await Promise.all([
    tx.document.findUnique({ where: { idDocument: sourceId }, select: { idDocument: true, idDocumentType: true } }),
    tx.document.findUnique({ where: { idDocument: cibleId }, select: { idDocument: true, idDocumentType: true } }),
  ]);
  if (!source || !cible) throw httpError(404, "Document source ou cible introuvable.");

  let src = source;
  let dst = cible;
  let rel = relation;
  const direct = source.idDocumentType === relation.idTypeSource && cible.idDocumentType === relation.idTypeCible;
  const inverse = source.idDocumentType === relation.idTypeCible && cible.idDocumentType === relation.idTypeSource;
  if (!direct) {
    if (relation.sens === "BIDIRECTIONNEL" && inverse) {
      src = cible;
      dst = source;
    } else {
      throw httpError(400, `La relation « ${relation.libelle} » ne s'applique pas à ces types de documents.`);
    }
  }

  if (rel.cardinalite === "UN") {
    const existant = await tx.lienDocument.findFirst({
      where: { idRelationType: rel.idRelationType, idDocumentSource: src.idDocument },
    });
    if (existant) throw httpError(409, `Une relation « ${rel.libelle} » existe déjà pour ce document.`);
  }

  return tx.lienDocument.create({
    data: {
      idRelationType: rel.idRelationType,
      idDocumentSource: src.idDocument,
      idDocumentCible: dst.idDocument,
    },
  });
}

module.exports = {
  CHAMP_TYPES,
  SENS,
  CARDINALITES,
  DIVISIONS,
  VERSIONS,
  slug,
  parseOptions,
  normaliserValeur,
  enregistrerValeurs,
  creerLien,
};
