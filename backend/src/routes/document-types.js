const { Router } = require("express");
const { prisma } = require("../prisma");
const { httpError } = require("../references");
const { CHAMP_TYPES, SENS, CARDINALITES, slug, parseOptions } = require("../documentConfig");

const router = Router();
const champsRouter = Router();
const relationsRouter = Router();

const champInclude = {
  documentType: { select: { idDocumentType: true, nom: true, code: true, couleur: true } },
  valeurs: { select: { idValeur: true } },
};

const typeInclude = {
  champs: { orderBy: { ordre: "asc" } },
  relationsDepuis: {
    include: { cible: { select: { idDocumentType: true, nom: true, code: true } } },
    orderBy: { idRelationType: "asc" },
  },
  relationsVers: {
    include: { source: { select: { idDocumentType: true, nom: true, code: true } } },
    orderBy: { idRelationType: "asc" },
  },
  _count: { select: { documents: true } },
};

const relationInclude = {
  source: { select: { idDocumentType: true, nom: true, code: true, couleur: true } },
  cible: { select: { idDocumentType: true, nom: true, code: true, couleur: true } },
  _count: { select: { liens: true } },
};

function normalizeChamp(body) {
  const nom = String(body.nom || "").trim();
  if (!nom) throw httpError(400, "Le nom du champ est requis.");
  const type = body.type || "TEXTE";
  if (!CHAMP_TYPES.has(type)) throw httpError(400, "Type de champ invalide.");
  const cle = slug(body.cle || nom, `champ_${Date.now()}`);
  const options = type === "LISTE" ? parseOptions(body.options) : [];
  if (type === "LISTE" && options.length === 0) {
    throw httpError(400, "Une liste de valeurs est requise pour un champ de type LISTE.");
  }
  return {
    cle,
    nom,
    type,
    options: options.length ? JSON.stringify(options) : null,
    obligatoire: Boolean(body.obligatoire),
    ordre: Number.isFinite(Number(body.ordre)) ? Number(body.ordre) : 0,
  };
}

router.get("/", async (req, res) => {
  const where = req.query.actif === "true" ? { actif: true } : {};
  const types = await prisma.documentType.findMany({ where, include: typeInclude, orderBy: { nom: "asc" } });
  res.json(types);
});

router.post("/", async (req, res) => {
  const nom = String(req.body.nom || "").trim();
  if (!nom) return res.status(400).json({ error: "Le nom du type est requis." });
  const code = slug(req.body.code || nom, `type_${Date.now()}`).toUpperCase();
  const champs = Array.isArray(req.body.champs) ? req.body.champs.map(normalizeChamp) : [];
  const cleSet = new Set();
  for (const c of champs) {
    if (cleSet.has(c.cle)) throw httpError(400, `Clé de champ dupliquée : ${c.cle}`);
    cleSet.add(c.cle);
  }
  const type = await prisma.documentType.create({
    data: {
      nom,
      code,
      description: req.body.description ? String(req.body.description).trim() : null,
      couleur: req.body.couleur ? String(req.body.couleur).trim() : null,
      actif: req.body.actif !== false,
      champs: champs.length ? { create: champs } : undefined,
    },
    include: typeInclude,
  });
  res.status(201).json(type);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const data = {};
  if (req.body.nom !== undefined) {
    const nom = String(req.body.nom).trim();
    if (nom) data.nom = nom;
  }
  if (req.body.code !== undefined) {
    const code = slug(req.body.code, "").toUpperCase();
    if (code) data.code = code;
  }
  if (req.body.description !== undefined) data.description = req.body.description ? String(req.body.description).trim() : null;
  if (req.body.couleur !== undefined) data.couleur = req.body.couleur ? String(req.body.couleur).trim() : null;
  if (typeof req.body.actif === "boolean") data.actif = req.body.actif;
  const type = await prisma.documentType.update({ where: { idDocumentType: id }, data, include: typeInclude });
  res.json(type);
});

router.delete("/:id", async (req, res) => {
  await prisma.documentType.delete({ where: { idDocumentType: Number(req.params.id) } });
  res.status(204).end();
});

router.post("/:id/champs", async (req, res) => {
  const idDocumentType = Number(req.params.id);
  const type = await prisma.documentType.findUnique({ where: { idDocumentType } });
  if (!type) return res.status(404).json({ error: "Type de document introuvable." });
  const data = normalizeChamp(req.body);
  const champ = await prisma.champDocument.create({
    data: { ...data, idDocumentType },
    include: champInclude,
  });
  res.status(201).json(champ);
});

champsRouter.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const existant = await prisma.champDocument.findUnique({ where: { idChamp: id } });
  if (!existant) return res.status(404).json({ error: "Champ introuvable." });
  const merged = {
    nom: req.body.nom !== undefined ? req.body.nom : existant.nom,
    cle: req.body.cle !== undefined ? req.body.cle : existant.cle,
    type: req.body.type !== undefined ? req.body.type : existant.type,
    options: req.body.options !== undefined ? req.body.options : existant.options,
    obligatoire: req.body.obligatoire !== undefined ? req.body.obligatoire : existant.obligatoire,
    ordre: req.body.ordre !== undefined ? req.body.ordre : existant.ordre,
  };
  const data = normalizeChamp(merged);
  const champ = await prisma.champDocument.update({ where: { idChamp: id }, data, include: champInclude });
  res.json(champ);
});

champsRouter.delete("/:id", async (req, res) => {
  await prisma.champDocument.delete({ where: { idChamp: Number(req.params.id) } });
  res.status(204).end();
});

relationsRouter.get("/", async (req, res) => {
  const where = req.query.actif === "true" ? { actif: true } : {};
  const relations = await prisma.relationType.findMany({ where, include: relationInclude, orderBy: { libelle: "asc" } });
  res.json(relations);
});

relationsRouter.post("/", async (req, res) => {
  const idTypeSource = Number(req.body.idTypeSource);
  const idTypeCible = Number(req.body.idTypeCible);
  const libelle = String(req.body.libelle || "").trim();
  const sens = req.body.sens || "UNIDIRECTIONNEL";
  const cardinalite = req.body.cardinalite || "PLUSIEURS";
  if (!idTypeSource || !idTypeCible) throw httpError(400, "Les types source et cible sont requis.");
  if (idTypeSource === idTypeCible) throw httpError(400, "Choisissez deux types de documents différents.");
  if (!libelle) throw httpError(400, "Le libellé de la relation est requis.");
  if (!SENS.has(sens) || !CARDINALITES.has(cardinalite)) throw httpError(400, "Option de relation invalide.");
  const [source, cible] = await Promise.all([
    prisma.documentType.findUnique({ where: { idDocumentType: idTypeSource } }),
    prisma.documentType.findUnique({ where: { idDocumentType: idTypeCible } }),
  ]);
  if (!source || !cible) throw httpError(404, "Type de document introuvable.");
  const relation = await prisma.relationType.create({
    data: { idTypeSource, idTypeCible, libelle, sens, cardinalite, actif: req.body.actif !== false },
    include: relationInclude,
  });
  res.status(201).json(relation);
});

relationsRouter.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const data = {};
  if (req.body.libelle !== undefined) {
    const libelle = String(req.body.libelle).trim();
    if (libelle) data.libelle = libelle;
  }
  if (req.body.sens !== undefined) {
    if (!SENS.has(req.body.sens)) throw httpError(400, "Sens invalide.");
    data.sens = req.body.sens;
  }
  if (req.body.cardinalite !== undefined) {
    if (!CARDINALITES.has(req.body.cardinalite)) throw httpError(400, "Cardinalité invalide.");
    data.cardinalite = req.body.cardinalite;
  }
  if (typeof req.body.actif === "boolean") data.actif = req.body.actif;
  const relation = await prisma.relationType.update({ where: { idRelationType: id }, data, include: relationInclude });
  res.json(relation);
});

relationsRouter.delete("/:id", async (req, res) => {
  await prisma.relationType.delete({ where: { idRelationType: Number(req.params.id) } });
  res.status(204).end();
});

module.exports = { router, champsRouter, relationsRouter };
