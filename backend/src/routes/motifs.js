const { Router } = require("express");
const { prisma } = require("../prisma");

const router = Router();

router.get("/", async (req, res) => {
  const { actif } = req.query;
  const where = actif === "true" ? { actif: true } : {};
  const motifs = await prisma.motif.findMany({
    where,
    orderBy: { nom: "asc" },
    include: { _count: { select: { etatsDeBesoin: true } } },
  });
  res.json(motifs);
});

router.post("/", async (req, res) => {
  const { nom } = req.body;
  if (!nom || typeof nom !== "string" || !nom.trim()) {
    return res.status(400).json({ error: "nom is required" });
  }
  const motif = await prisma.motif.create({ data: { nom: nom.trim() } });
  res.status(201).json(motif);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nom, actif } = req.body;
  const data = {};
  if (nom !== undefined && String(nom).trim()) data.nom = String(nom).trim();
  if (typeof actif === "boolean") data.actif = actif;
  const motif = await prisma.motif.update({ where: { idMotif: id }, data });
  res.json(motif);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await prisma.motif.delete({ where: { idMotif: id } });
  res.status(204).end();
});

module.exports = router;