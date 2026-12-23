const { Router } = require("express");
const { prisma } = require("../prisma");

const router = Router();

// Normalise la liste de stockages recue depuis le formulaire.
function cleanStockages(stockages) {
  if (!Array.isArray(stockages)) return [];
  return stockages
    .map((s) => ({
      type: s && s.type ? String(s.type).trim() || null : null,
      capacite: s && s.capacite ? String(s.capacite).trim() || null : null,
      observation: s && s.observation ? String(s.observation).trim() || null : null,
    }))
    .filter((s) => s.type || s.capacite || s.observation);
}

// Resume lisible des stockages, conserve dans l'ancien champ `stockage` pour
// les fiches de formatage qui n'affichent qu'une seule valeur.
function stockageLabel(stockages) {
  const parts = stockages
    .map((s) => [s.type, s.capacite].filter(Boolean).join(" ").trim())
    .filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

router.get("/", async (req, res) => {
  const { search, statut } = req.query;
  const where = {};
  if (search && String(search).trim()) {
    const s = String(search).trim();
    where.OR = [
      { numeroInventaire: { contains: s } },
      { numeroSerie: { contains: s } },
      { marque: { contains: s } },
      { modele: { contains: s } },
    ];
  }
  if (statut && statut !== "TOUS") where.statut = statut;

  const ordinateurs = await prisma.ordinateur.findMany({
    where,
    orderBy: { dateCreation: "desc" },
    include: {
      affectations: {
        where: { statut: "ACTIVE" },
        include: { employe: true },
        orderBy: { dateDebut: "desc" },
      },
      _count: { select: { interventions: true } },
      interventions: { select: { idIntervention: true, dateCreation: true } },
      stockages: { orderBy: { idStockage: "asc" } },
    },
  });

  res.json(
    ordinateurs.map((o) => ({
      ...o,
      affectationActuelle: o.affectations[0] || null,
      affectations: undefined,
    })),
  );
});

router.get("/:id", async (req, res) => {
  const ordinateur = await prisma.ordinateur.findUnique({
    where: { idOrdinateur: Number(req.params.id) },
    include: {
      affectations: { include: { employe: true }, orderBy: { dateDebut: "desc" } },
      interventions: { include: { etatDeBesoin: { select: { document: { select: { reference: true } } } } }, orderBy: { dateCreation: "desc" } },
      stockages: { orderBy: { idStockage: "asc" } },
    },
  });
  if (!ordinateur) return res.status(404).json({ error: "Ordinateur not found" });
  res.json(ordinateur);
});

router.post("/", async (req, res) => {
  const body = req.body;
  const stockages = cleanStockages(body.stockages);
  const ordinateur = await prisma.ordinateur.create({
    data: {
      numeroInventaire: body.numeroInventaire ? String(body.numeroInventaire).trim() || null : null,
      numeroSerie: body.numeroSerie,
      marque: body.marque,
      modele: body.modele,
      processeur: body.processeur || null,
      ram: body.ram || null,
      stockage: stockageLabel(stockages) || body.stockage || null,
      systemeExploitation: body.systemeExploitation || null,
      adresseMac: body.adresseMac || null,
      adresseIp: body.adresseIp || null,
      domaine: body.domaine || null,
      statut: body.statut || "EN_STOCK",
      observation: body.observation || null,
      stockages: stockages.length ? { create: stockages } : undefined,
    },
    include: { stockages: { orderBy: { idStockage: "asc" } } },
  });
  res.status(201).json(ordinateur);
});

router.patch("/:id", async (req, res) => {
  const body = req.body;
  const id = Number(req.params.id);
  delete body.idOrdinateur;
  delete body.affectations;
  delete body.interventions;
  delete body.affectationActuelle;
  delete body.formatages;
  delete body._count;

  // Remplace entierement les stockages quand le formulaire les fournit.
  const remplaceStockages = Array.isArray(body.stockages);
  const stockages = remplaceStockages ? cleanStockages(body.stockages) : [];
  delete body.stockages;
  if (remplaceStockages) body.stockage = stockageLabel(stockages);

  // Un champ texte vide est stocke comme NULL : les colonnes uniques
  // n'accepte qu'une seule chaine vide.
  if ("numeroInventaire" in body) {
    body.numeroInventaire = body.numeroInventaire
      ? String(body.numeroInventaire).trim() || null
      : null;
  }

  const ordinateur = await prisma.$transaction(async (tx) => {
    if (remplaceStockages) {
      await tx.stockageOrdinateur.deleteMany({ where: { idOrdinateur: id } });
      if (stockages.length) {
        await tx.stockageOrdinateur.createMany({
          data: stockages.map((s) => ({ ...s, idOrdinateur: id })),
        });
      }
    }
    return tx.ordinateur.update({
      where: { idOrdinateur: id },
      data: body,
      include: { stockages: { orderBy: { idStockage: "asc" } } },
    });
  });
  res.json(ordinateur);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await prisma.$transaction(async (tx) => {
    await tx.affectation.deleteMany({ where: { idOrdinateur: id } });
    await tx.ordinateur.delete({ where: { idOrdinateur: id } });
  });
  res.status(204).end();
});

router.post("/:id/affectations", async (req, res) => {
  const idOrdinateur = Number(req.params.id);
  const body = req.body;
  const dateDebut = body.dateDebut ? new Date(body.dateDebut) : new Date();

  const result = await prisma.$transaction(async (tx) => {
    const adverses = await tx.affectation.findMany({ where: { idOrdinateur, statut: "ACTIVE" } });
    for (const a of adverses) {
      await tx.affectation.update({ where: { idAffectation: a.idAffectation }, data: { dateFin: dateDebut, statut: "TERMINEE" } });
    }
    const affectation = await tx.affectation.create({
      data: {
        idEmploye: Number(body.idEmploye),
        idOrdinateur,
        dateDebut,
        statut: "ACTIVE",
        observation: body.observation || null,
      },
      include: { employe: true },
    });
    return affectation;
  });

  res.status(201).json(result);
});

router.patch("/affectations/:idAffectation", async (req, res) => {
  const idAffectation = Number(req.params.idAffectation);
  const body = req.body;
  const data = {};
  if (body.dateDebut) data.dateDebut = new Date(body.dateDebut);
  if (body.dateFin !== undefined) data.dateFin = body.dateFin ? new Date(body.dateFin) : null;
  if (body.observation !== undefined) data.observation = body.observation;
  if (body.dateFin) data.statut = "TERMINEE";
  if (body.statut) data.statut = body.statut;
  const affectation = await prisma.affectation.update({ where: { idAffectation }, data });
  res.json(affectation);
});

router.delete("/affectations/:idAffectation", async (req, res) => {
  await prisma.affectation.delete({ where: { idAffectation: Number(req.params.idAffectation) } });
  res.status(204).end();
});

module.exports = router;