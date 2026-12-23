const { Router } = require("express");
const { prisma } = require("../prisma");
const { clean, nullable, resolveEmploye, httpError } = require("../references");

const router = Router();

const CHAMPS_EDITABLES = [
  "nom",
  "prenom",
  "poste",
  "division",
  "structure",
  "service",
  "numeroPoste",
  "telephone",
  "email",
];

router.get("/", async (req, res) => {
  const { search } = req.query;
  const where = {};
  const s = search && String(search).trim();
  if (s) {
    where.OR = [
      { nom: { contains: s } },
      { prenom: { contains: s } },
      { poste: { contains: s } },
      { service: { contains: s } },
      { structure: { contains: s } },
      { numeroPoste: { contains: s } },
      { email: { contains: s } },
      { telephone: { contains: s } },
    ];
  }
  const employes = await prisma.employe.findMany({
    where,
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    include: {
      _count: { select: { demandesDomaine: true, affectations: true } },
    },
  });
  res.json(employes);
});

router.get("/:id", async (req, res) => {
  const employe = await prisma.employe.findUnique({
    where: { idEmploye: Number(req.params.id) },
    include: {
      demandesDomaine: { include: { document: true } },
      affectations: { include: { ordinateur: true }, orderBy: { dateDebut: "desc" } },
      interventions: {
        include: { etatDeBesoin: { select: { document: { select: { reference: true } } } } },
        orderBy: { dateCreation: "desc" },
      },
    },
  });
  if (!employe) return res.status(404).json({ error: "Employe not found" });
  res.json(employe);
});

router.post("/", async (req, res) => {
  const body = req.body;
  const nom = clean(body.nom);
  const prenom = clean(body.prenom);
  if (!nom || !prenom) {
    return res.status(400).json({ error: "Le nom et le prénom sont obligatoires" });
  }
  // Réutilise un employé déjà connu (email, ou nom/prénom sans tenir compte
  // de la casse, des accents ni de l'ordre) au lieu de créer un doublon.
  const employe = await prisma.$transaction((tx) =>
    resolveEmploye(tx, {
      employe: {
        nom,
        prenom,
        poste: clean(body.poste),
        division: body.division,
        structure: clean(body.structure),
        service: clean(body.service),
        numeroPoste: clean(body.numeroPoste),
        telephone: clean(body.telephone),
        email: clean(body.email),
      },
    }),
  );
  if (!employe) throw httpError(400, "Employé invalide");
  res.status(201).json(employe);
});

router.patch("/:id", async (req, res) => {
  const body = req.body || {};
  const data = {};
  for (const field of CHAMPS_EDITABLES) {
    if (body[field] === undefined) continue;
    if (["nom", "prenom"].includes(field)) {
      const value = clean(body[field]);
      if (!value) return res.status(400).json({ error: "Le nom et le prénom ne peuvent pas être vides" });
      data[field] = value;
    } else {
      data[field] = nullable(body[field]);
    }
  }
  const employe = await prisma.employe.update({ where: { idEmploye: Number(req.params.id) }, data });
  res.json(employe);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await prisma.$transaction(async (tx) => {
    await tx.affectation.deleteMany({ where: { idEmploye: id } });
    await tx.employe.delete({ where: { idEmploye: id } });
  });
  res.status(204).end();
});

module.exports = router;