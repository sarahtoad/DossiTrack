const { Router } = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { prisma } = require("../prisma");
const { resolveEmploye, employeFields, httpError } = require("../references");
const { enregistrerValeurs, creerLien, DIVISIONS, VERSIONS } = require("../documentConfig");

const router = Router();

const { uploadsDir } = require("../paths");
const uploadPath = uploadsDir();
if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadPath),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

const detailInclude = {
  fichiers: { orderBy: { dateAjout: "desc" } },
  etatDeBesoin: {
    include: {
      typesEtatBesoin: true,
      motif: true,
      items: { orderBy: { idItem: "asc" } },
      employe: true,
      intervention: {
        include: {
          taches: true,
          signatures: true,
          ordinateur: true,
          employe: true,
          formatage: {
            include: { donneesSauvegardees: true, signateur: true, ordinateur: true },
          },
        },
      },
    },
  },
  demandeDomaine: { include: { employe: true } },
  documentType: { include: { champs: { orderBy: { ordre: "asc" } } } },
  valeursChamp: { include: { champ: true } },
  liensDepuis: {
    include: {
      relationType: { include: { source: true, cible: true } },
      cible: {
        select: {
          idDocument: true,
          reference: true,
          statut: true,
          documentType: { select: { nom: true, code: true, couleur: true } },
        },
      },
    },
    orderBy: { dateCreation: "desc" },
  },
  liensVers: {
    include: {
      relationType: { include: { source: true, cible: true } },
      source: {
        select: {
          idDocument: true,
          reference: true,
          statut: true,
          documentType: { select: { nom: true, code: true, couleur: true } },
        },
      },
    },
    orderBy: { dateCreation: "desc" },
  },
};

function listInclude() {
  return {
    fichiers: { select: { idFichier: true } },
    documentType: { select: { idDocumentType: true, nom: true, code: true, couleur: true } },
    _count: { select: { liensDepuis: true, liensVers: true, valeursChamp: true } },
    etatDeBesoin: {
      select: {
        idEtat: true,
        typesEtatBesoin: { select: { typeEtat: true } },
        date: true,
        dateReception: true,
        idMotif: true,
        motif: { select: { nom: true } },
        employe: { select: { idEmploye: true, nom: true, prenom: true, poste: true, division: true } },
        intervention: {
          select: { employe: { select: { idEmploye: true, nom: true, prenom: true } } },
        },
      },
    },
    demandeDomaine: {
      select: {
        idDemande: true,
        nomDemandeur: true,
        prenomDemandeur: true,
        employe: { select: { idEmploye: true, nom: true, prenom: true, poste: true, division: true } },
      },
    },
  };
}

const TYPES_DOCUMENT = new Set(["ARRIVEE", "DEPART"]);
const STATUTS_DOCUMENT = new Set(["EN_COURS", "TRAITER", "REFUSER"]);

function isInvalidDepart(body) {
  return body.typeDocument === "DEPART" && body.division !== "DIV1";
}

function valeurOuIndefini(value) {
  const v = typeof value === "string" ? value.trim() : value;
  return v === undefined || v === null || v === "" ? undefined : v;
}

function entierPositif(value, defaut) {
  const n = Number(valeurOuIndefini(value));
  if (!Number.isInteger(n) || n < 1) return defaut;
  return n;
}

function employeIdsPourDocument(idEmploye) {
  return {
    OR: [
      { demandeDomaine: { employe: { idEmploye } } },
      { etatDeBesoin: { employe: { idEmploye } } },
      { etatDeBesoin: { intervention: { employe: { idEmploye } } } },
    ],
  };
}

function finDeJournee(value) {
  const fin = new Date(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) fin.setHours(23, 59, 59, 999);
  return fin;
}

router.get("/", async (req, res) => {
  const { type, statut, division, documentType, motif, search, employe, dateDebut, dateFin, page, limit } = req.query;
  const and = [];
  const where = {};

  const typeFiltre = valeurOuIndefini(type);
  if (typeFiltre && typeFiltre !== "TOUS" && TYPES_DOCUMENT.has(typeFiltre)) {
    where.typeDocument = typeFiltre;
  }
  const statutFiltre = valeurOuIndefini(statut);
  if (statutFiltre && statutFiltre !== "TOUS" && STATUTS_DOCUMENT.has(statutFiltre)) {
    where.statut = statutFiltre;
  }
  const divisionFiltre = valeurOuIndefini(division);
  if (divisionFiltre && divisionFiltre !== "TOUS") {
    where.division = divisionFiltre;
  }
  const typePersoFiltre = entierPositif(documentType);
  if (typePersoFiltre) where.idDocumentType = typePersoFiltre;
  const motifFiltre = entierPositif(motif);
  if (motifFiltre) where.etatDeBesoin = { idMotif: motifFiltre };
  const recherche = valeurOuIndefini(search);
  if (recherche) {
    where.reference = { contains: recherche };
  }
  const employeFiltre = entierPositif(employe);
  if (employeFiltre) {
    and.push(employeIdsPourDocument(employeFiltre));
  }
  const debut = valeurOuIndefini(dateDebut);
  if (debut && !Number.isNaN(Date.parse(debut))) {
    and.push({ dateCreation: { gte: new Date(debut) } });
  }
  const fin = valeurOuIndefini(dateFin);
  if (fin && !Number.isNaN(Date.parse(fin))) {
    and.push({ dateCreation: { lte: finDeJournee(fin) } });
  }
  if (and.length) where.AND = and;

  const pageCourante = entierPositif(page, 1);
  const take = Math.min(entierPositif(limit, 20) ?? 20, 100);
  const skip = (pageCourante - 1) * take;

  const [data, total] = await Promise.all([
    prisma.document.findMany({ where, include: listInclude(), orderBy: { dateCreation: "desc" }, take, skip }),
    prisma.document.count({ where }),
  ]);

  res.json({ data, total, page: pageCourante, limit: take });
});

router.get("/meta", async (_req, res) => {
  const [total, arrivees, departs, enCours, traites, refuses, motifs, ordinateurs, employes, interventions, urgents] =
    await Promise.all([
      prisma.document.count(),
      prisma.document.count({ where: { typeDocument: "ARRIVEE" } }),
      prisma.document.count({ where: { typeDocument: "DEPART" } }),
      prisma.document.count({ where: { statut: "EN_COURS" } }),
      prisma.document.count({ where: { statut: "TRAITER" } }),
      prisma.document.count({ where: { statut: "REFUSER" } }),
      prisma.motif.count({ where: { actif: true } }),
      prisma.ordinateur.count({ where: { statut: "EN_SERVICE" } }),
      prisma.employe.count(),
      prisma.ficheIntervention.count(),
      prisma.ficheIntervention.count({ where: { interventionUrgente: true } }),
    ]);
  res.json({
    total,
    arrivees,
    departs,
    enCours,
    traites,
    refuses,
    motifs,
    ordinateurs,
    employes,
    interventions,
    urgents,
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const document = await prisma.document.findUnique({ where: { idDocument: id }, include: detailInclude });
  if (!document) return res.status(404).json({ error: "Document not found" });
  res.json(document);
});

router.post("/etat-de-besoin", async (req, res) => {
  const body = req.body;
  if (isInvalidDepart(body)) {
    return res.status(400).json({ error: "Outgoing documents must belong to the main division" });
  }
  const eb = body.etatDeBesoin || {};
  const typesEtat = Array.isArray(eb.types) ? eb.types.filter((t) => typeof t === "string") : [];
  if (typesEtat.length === 0) {
    return res.status(400).json({ error: "Select at least one need type" });
  }
  const dateReception = eb.dateReception ? new Date(eb.dateReception) : new Date(eb.date);
  if (Number.isNaN(dateReception.getTime())) {
    return res.status(400).json({ error: "Invalid reception date" });
  }

  const document = await prisma.$transaction(async (tx) => {
    const employe = await resolveEmploye(tx, {
      idEmploye: eb.idEmploye,
      employe: eb.employe,
      defaults: {
        nomComplet: eb.nomComplet,
        division: eb.division,
        numeroPoste: eb.numeroPoste,
      },
    });

    const doc = await tx.document.create({
      data: {
        reference: body.reference,
        version: body.version,
        typeDocument: body.typeDocument,
        typeFichier: "ETAT_DE_BESOIN",
        statut: "EN_COURS",
        division: body.division,
        etatDeBesoin: {
          create: {
            idMotif: Number(eb.idMotif),
            typesEtatBesoin: {
              create: typesEtat.map((t) => ({ typeEtat: t })),
            },
            date: new Date(eb.date),
            dateReception,
            idEmploye: employe ? employe.idEmploye : null,
            items: {
              create: (eb.items || [])
                .filter((it) => it.designation && String(it.designation).trim())
                .map((it) => ({
                  designation: String(it.designation).trim(),
                  quantite: Number(it.quantite) || 1,
                  observation: it.observation || null,
                })),
            },
          },
        },
      },
      include: detailInclude,
    });
    return doc;
  });

  res.status(201).json(document);
});

router.post("/demande-domaine", async (req, res) => {
  const body = req.body;
  if (isInvalidDepart(body)) {
    return res.status(400).json({ error: "Outgoing documents must belong to the main division" });
  }
  if (body.typeDocument !== "ARRIVEE") {
    return res.status(400).json({ error: "Domain password request must be an incoming document" });
  }
  const dd = body.demandeDomaine || {};

  const document = await prisma.$transaction(async (tx) => {
    const employe = await resolveEmploye(tx, {
      idEmploye: dd.idEmploye,
      employe: dd.employe,
      defaults: {
        nom: dd.nomDemandeur,
        prenom: dd.prenomDemandeur,
        poste: dd.posteGarde,
        division: dd.division,
        service: dd.service,
      },
    });
    if (!employe) {
      throw httpError(400, "Select an employee or provide employee information");
    }
    const depuisEmploye = employeFields(employe);

    const doc = await tx.document.create({
      data: {
        reference: body.reference,
        version: body.version,
        typeDocument: body.typeDocument,
        typeFichier: "DEMANDE_DOMAINE",
        statut: "EN_COURS",
        division: body.division,
        demandeDomaine: {
          create: {
            employe: { connect: { idEmploye: employe.idEmploye } },
            nomDemandeur: dd.nomDemandeur || depuisEmploye.nom,
            prenomDemandeur: dd.prenomDemandeur || depuisEmploye.prenom,
            division: dd.division || depuisEmploye.division,
            service: dd.service || depuisEmploye.service,
            departement: dd.departement || null,
            posteGarde: dd.posteGarde || depuisEmploye.poste || "",
            domaine: dd.domaine || null,
            raisonChangement: dd.raisonChangement,
            raisonAutre: dd.raisonAutre || null,
            visaSecteur: Boolean(dd.visaSecteur),
            signatureDemandeur: Boolean(dd.signatureDemandeur),
            dateDemande: dd.dateDemande ? new Date(dd.dateDemande) : new Date(),
          },
        },
      },
      include: detailInclude,
    });
    return doc;
  });

  res.status(201).json(document);
});

router.post("/libres", async (req, res) => {
  const body = req.body;
  const reference = String(body.reference || "").trim();
  const version = body.version || "V1";
  const typeDocument = body.typeDocument || "ARRIVEE";
  const division = body.division || "DIV1";
  const statut = body.statut || "EN_COURS";
  const idDocumentType = Number(body.idDocumentType);

  if (!reference) throw httpError(400, "La référence est requise.");
  if (!VERSIONS.has(version)) throw httpError(400, "Version invalide.");
  if (!TYPES_DOCUMENT.has(typeDocument)) throw httpError(400, "Type de document invalide.");
  if (!DIVISIONS.has(division)) throw httpError(400, "Division invalide.");
  if (!STATUTS_DOCUMENT.has(statut)) throw httpError(400, "Statut invalide.");
  if (!idDocumentType) throw httpError(400, "Choisissez un type de document.");

  const type = await prisma.documentType.findUnique({
    where: { idDocumentType },
    include: { champs: { orderBy: { ordre: "asc" } } },
  });
  if (!type || !type.actif) throw httpError(400, "Type de document introuvable ou inactif.");

  const liens = Array.isArray(body.liens) ? body.liens : [];

  const document = await prisma.$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        reference,
        version,
        typeDocument,
        typeFichier: "AUTRE",
        statut,
        division,
        idDocumentType,
      },
    });
    await enregistrerValeurs(tx, doc.idDocument, idDocumentType, body.valeurs);
    for (const lien of liens) {
      await creerLien(tx, {
        idRelationType: lien.idRelationType,
        idDocumentSource: lien.inverse ? lien.idDocumentCible : doc.idDocument,
        idDocumentCible: lien.inverse ? doc.idDocument : lien.idDocumentCible,
      });
    }
    return tx.document.findUnique({ where: { idDocument: doc.idDocument }, include: detailInclude });
  });

  res.status(201).json(document);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body;
  const data = {};
  if (body.reference) data.reference = String(body.reference).trim();
  if (body.statut) {
    if (!STATUTS_DOCUMENT.has(body.statut)) throw httpError(400, "Statut invalide.");
    data.statut = body.statut;
  }
  if (body.typeDocument) {
    if (!TYPES_DOCUMENT.has(body.typeDocument)) throw httpError(400, "Type de document invalide.");
    data.typeDocument = body.typeDocument;
  }
  if (body.version) {
    if (!VERSIONS.has(body.version)) throw httpError(400, "Version invalide.");
    data.version = body.version;
  }
  if (body.division) {
    if (!DIVISIONS.has(body.division)) throw httpError(400, "Division invalide.");
    data.division = body.division;
  }
  if (body.idDocumentType !== undefined) {
    data.idDocumentType = body.idDocumentType ? Number(body.idDocumentType) : null;
  }

  const existing = await prisma.document.findUnique({
    where: { idDocument: id },
    select: {
      typeDocument: true,
      division: true,
      idDocumentType: true,
      etatDeBesoin: { select: { idEtat: true } },
      demandeDomaine: { select: { idDemande: true } },
    },
  });
  if (!existing) return res.status(404).json({ error: "Document not found" });

  const effective = {
    typeDocument: data.typeDocument || existing.typeDocument,
    division: data.division || existing.division,
  };
  if (isInvalidDepart(effective)) {
    return res.status(400).json({ error: "Outgoing documents must belong to the main division" });
  }

  const document = await prisma.$transaction(async (tx) => {
    const eb = body.etatDeBesoin;
    if (existing.etatDeBesoin && eb) {
      const ebId = existing.etatDeBesoin.idEtat;
      const ebData = {};
      if (eb.date) ebData.date = new Date(eb.date);
      if (eb.dateReception) ebData.dateReception = new Date(eb.dateReception);
      if (eb.idMotif) ebData.idMotif = Number(eb.idMotif);
      if (eb.idEmploye !== undefined) {
        ebData.idEmploye = eb.idEmploye ? Number(eb.idEmploye) : null;
      } else if (eb.employe || eb.nomComplet) {
        const employe = await resolveEmploye(tx, {
          idEmploye: eb.idEmploye,
          employe: eb.employe,
          defaults: {
            nomComplet: eb.nomComplet,
            division: eb.division,
            numeroPoste: eb.numeroPoste,
          },
        });
        if (employe) ebData.idEmploye = employe.idEmploye;
      }
      if (Object.keys(ebData).length) {
        await tx.etatDeBesoin.update({ where: { idEtat: ebId }, data: ebData });
      }
      if (Array.isArray(eb.types)) {
        await tx.etatDeBesoinType.deleteMany({ where: { idEtat: ebId } });
        await tx.etatDeBesoinType.createMany({
          data: (eb.types || []).map((t) => ({ idEtat: ebId, typeEtat: t })),
        });
      }
      if (Array.isArray(eb.items)) {
        await tx.itemBesoin.deleteMany({ where: { idEtat: ebId } });
        await tx.itemBesoin.createMany({
          data: eb.items
            .filter((it) => it.designation && String(it.designation).trim())
            .map((it) => ({
              idEtat: ebId,
              designation: String(it.designation).trim(),
              quantite: Number(it.quantite) || 1,
              observation: it.observation || null,
            })),
        });
      }
    }

    const dd = body.demandeDomaine;
    if (existing.demandeDomaine && dd) {
      const ddId = existing.demandeDomaine.idDemande;
      const ddData = {};
      if (dd.idEmploye) ddData.idEmploye = Number(dd.idEmploye);
      else if (dd.employe) {
        const employe = await resolveEmploye(tx, {
          idEmploye: dd.idEmploye,
          employe: dd.employe,
          defaults: {
            nom: dd.nomDemandeur,
            prenom: dd.prenomDemandeur,
            poste: dd.posteGarde,
            division: dd.division,
            service: dd.service,
            departement: dd.departement,
          },
        });
        if (employe) ddData.idEmploye = employe.idEmploye;
      }
      if (dd.nomDemandeur !== undefined) ddData.nomDemandeur = dd.nomDemandeur;
      if (dd.prenomDemandeur !== undefined) ddData.prenomDemandeur = dd.prenomDemandeur;
      if (dd.division !== undefined) ddData.division = dd.division;
      if (dd.service !== undefined) ddData.service = dd.service || null;
      if (dd.departement !== undefined) ddData.departement = dd.departement || null;
      if (dd.posteGarde !== undefined) ddData.posteGarde = dd.posteGarde || "";
      if (dd.domaine !== undefined) ddData.domaine = dd.domaine || null;
      if (dd.raisonChangement !== undefined) ddData.raisonChangement = dd.raisonChangement;
      if (dd.raisonAutre !== undefined) ddData.raisonAutre = dd.raisonAutre || null;
      if (dd.visaSecteur !== undefined) ddData.visaSecteur = Boolean(dd.visaSecteur);
      if (dd.signatureDemandeur !== undefined) ddData.signatureDemandeur = Boolean(dd.signatureDemandeur);
      if (dd.dateDemande) ddData.dateDemande = new Date(dd.dateDemande);
      await tx.demandeDomaine.update({ where: { idDemande: ddId }, data: ddData });
    }

    const typeId = data.idDocumentType !== undefined ? data.idDocumentType : existing.idDocumentType;
    if (typeId !== existing.idDocumentType) {
      await tx.valeurChamp.deleteMany({ where: { idDocument: id } });
    }
    if (body.valeurs !== undefined) {
      if (!typeId) throw httpError(400, "Choisissez un type de document pour renseigner ses champs.");
      await enregistrerValeurs(tx, id, typeId, body.valeurs);
    }

    return tx.document.update({ where: { idDocument: id }, data, include: detailInclude });
  });

  res.json(document);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const doc = await prisma.document.findUnique({
    where: { idDocument: id },
    select: { fichiers: { select: { idFichier: true, cheminFichier: true } } },
  });
  if (doc) {
    for (const f of doc.fichiers) {
      try {
        fs.unlinkSync(path.join(uploadPath, path.basename(f.cheminFichier)));
      } catch (_e) {}
    }
  }
  await prisma.document.delete({ where: { idDocument: id } });
  res.status(204).end();
});

router.post("/:id/liens", async (req, res) => {
  const id = Number(req.params.id);
  const lien = await prisma.$transaction((tx) =>
    creerLien(tx, {
      idRelationType: req.body.idRelationType,
      idDocumentSource: id,
      idDocumentCible: req.body.idDocumentCible,
    }),
  );
  res.status(201).json(lien);
});

router.delete("/liens/:idLien", async (req, res) => {
  await prisma.lienDocument.delete({ where: { idLien: Number(req.params.idLien) } });
  res.status(204).end();
});

router.post("/:id/fichiers", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const id = Number(req.params.id);
  const fichier = await prisma.fichierDocument.create({
    data: {
      idDocument: id,
      nomFichier: req.file.originalname,
      cheminFichier: `/uploads/${req.file.filename}`,
      typeMime: req.file.mimetype,
      taille: req.file.size,
    },
  });
  res.status(201).json(fichier);
});

router.delete("/fichiers/:idFichier", async (req, res) => {
  const fichier = await prisma.fichierDocument.findUnique({ where: { idFichier: Number(req.params.idFichier) } });
  if (!fichier) return res.status(404).json({ error: "Fichier not found" });
  try {
    fs.unlinkSync(path.join(uploadPath, path.basename(fichier.cheminFichier)));
  } catch (_e) {}
  await prisma.fichierDocument.delete({ where: { idFichier: Number(req.params.idFichier) } });
  res.status(204).end();
});

module.exports = router;
module.exports.detailInclude = detailInclude;
