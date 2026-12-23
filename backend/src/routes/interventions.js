const { Router } = require("express");
const { prisma } = require("../prisma");
const {
  resolveEmploye,
  resolveOrdinateur,
  affecterEmploye,
  ordinateurFields,
  normalizeName,
} = require("../references");

const router = Router();

const include = {
  taches: true,
  signatures: true,
  formatage: { include: { donneesSauvegardees: true, signateur: true, ordinateur: true, employe: true } },
  etatDeBesoin: {
    include: {
      document: { include: { fichiers: true } },
      motif: true,
      items: true,
      employe: true,
    },
  },
  ordinateur: true,
  employe: true,
};

router.get("/", async (req, res) => {
  const { search, formatage, urgent } = req.query;
  const where = {};
  if (search && String(search).trim()) {
    const s = String(search).trim();
    where.OR = [
      { utilisateur: { contains: s } },
      { numeroSerie: { contains: s } },
      { marqueModele: { contains: s } },
      { numeroPoste: { contains: s } },
      {
        employe: {
          OR: [
            { nom: { contains: s } },
            { prenom: { contains: s } },
            { numeroPoste: { contains: s } },
            { email: { contains: s } },
          ],
        },
      },
      { etatDeBesoin: { document: { reference: { contains: s } } } },
    ];
  }
  // Filtre applique en base : le formatage reste facultatif, mais doit pouvoir
  // etre recherche dans les deux sens sans charger toutes les interventions.
  if (formatage === "avec") where.formatage = { isNot: null };
  if (formatage === "sans") where.formatage = { is: null };
  if (urgent === "1" || urgent === "true") where.interventionUrgente = true;

  const data = await prisma.ficheIntervention.findMany({
    where,
    include: {
      etatDeBesoin: { select: { document: { select: { reference: true, typeDocument: true } } } },
      formatage: { select: { idFormatage: true } },
      employe: {
        select: {
          idEmploye: true,
          nom: true,
          prenom: true,
          poste: true,
          division: true,
          numeroPoste: true,
          structure: true,
          service: true,
        },
      },
      _count: { select: { taches: true } },
    },
    orderBy: { dateCreation: "desc" },
  });
  res.json(data);
});

router.get("/:id", async (req, res) => {
  const intervention = await prisma.ficheIntervention.findUnique({
    where: { idIntervention: Number(req.params.id) },
    include,
  });
  if (!intervention) return res.status(404).json({ error: "Intervention not found" });
  res.json(intervention);
});

/**
 * Détermine l'employé (utilisateur) de la fiche de formatage. C'est en principe
 * le même employé que celui de la fiche d'intervention : on l'hérite par défaut,
 * sauf si le formulaire désigne explicitement une autre personne.
 */
async function resolveEmployeFormatage(tx, body, fallbackEmploye) {
  const f = body || {};
  if (body.idEmploye) {
    const found = await tx.employe.findUnique({ where: { idEmploye: Number(body.idEmploye) } });
    if (found) return found;
  }
  if (hasInlineObjet(body.employe)) {
    return (
      (await resolveEmploye(tx, {
        employe: body.employe,
        defaults: { division: f.division, numeroPoste: f.numeroPoste },
      })) ||
      fallbackEmploye ||
      null
    );
  }
  const nom = String(f.nomUtilisateur || "").trim();
  const prenom = String(f.prenomUtilisateur || "").trim();
  if (!nom || !prenom) return fallbackEmploye || null;
  if (
    fallbackEmploye &&
    normalizeName(nom) === normalizeName(fallbackEmploye.nom) &&
    normalizeName(prenom) === normalizeName(fallbackEmploye.prenom)
  ) {
    return fallbackEmploye;
  }
  return (
    (await resolveEmploye(tx, {
      employe: { nom, prenom, division: f.division, numeroPoste: f.numeroPoste },
    })) ||
    fallbackEmploye ||
    null
  );
}

/**
 * Prépare les données d'une fiche de formatage.
 * Les informations matérielles et le stockage sont repris de l'ordinateur lié
 * (source de vérité) et ne sont écrasés que si le formulaire les redonne.
 * Les informations de l'utilisateur sont reprises de l'employé rattaché.
 */
async function buildFormatageData(tx, f, idOrdinateur, employe = null) {
  if (!f) return undefined;

  const ord = idOrdinateur
    ? await tx.ordinateur.findUnique({ where: { idOrdinateur } })
    : null;
  const base = ord ? ordinateurFields(ord) : {};

  const texte = (v) => (v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim());
  const fusion = (champ, cle) => texte(f[champ]) ?? base[cle] ?? null;

  return {
    idOrdinateur: idOrdinateur ?? null,
    employe: employe ? { connect: { idEmploye: employe.idEmploye } } : undefined,
    nomUtilisateur: texte(f.nomUtilisateur) ?? employe?.nom ?? "",
    prenomUtilisateur: texte(f.prenomUtilisateur) ?? employe?.prenom ?? "",
    division: f.division || employe?.division,
    numeroPoste: texte(f.numeroPoste) ?? employe?.numeroPoste ?? "",
    causeFormatage: f.causeFormatage,
    autreCause: f.autreCause || null,
    motif: f.motif || "",
    intervenantInformatique: Boolean(f.intervenantInformatique),
    nomIntervenant: f.nomIntervenant || null,
    utilisateur: Boolean(f.utilisateur),
    marqueEtModel: fusion("marqueEtModel", "marqueEtModel") || "Inconnue",
    numSerie: fusion("numSerie", "numSerie") || "",
    precesseur: fusion("precesseur", "precesseur") ?? "",
    ram: fusion("ram", "ram") ?? "",
    disqueSsd: fusion("disqueSsd", "disqueSsd") ?? "",
    partitionOs: f.partitionOs || "",
    osInstalle: fusion("osInstalle", "osInstalle") ?? "",
    licenceOs: f.licenceOs || "",
    antivirusInstalle: f.antivirusInstalle || "",
    pcConnecterReseau: Boolean(f.pcConnecterReseau),
    modeConnection: f.modeConnection,
    nomApplication: f.nomApplication || "",
    licence: f.licence || "OPEN_SOURCE",
    dateEntree: f.dateEntree ? new Date(f.dateEntree) : new Date(),
    dateSortie: f.dateSortie ? new Date(f.dateSortie) : null,
    donneesSauvegardees: {
      create: (f.donneesSauvegardees || [])
        .filter((d) => d.typeDonnee)
        .map((d) => ({ typeDonnee: d.typeDonnee, autreDonnee: d.autreDonnee || null })),
    },
    signateur: {
      create: (f.signateurs || []).map((s) => ({ typeSignature: s })),
    },
  };
}

async function syncOrdinateur(tx, body, idOrdinateur) {
  if (!idOrdinateur) return;
  const ord = await tx.ordinateur.findUnique({ where: { idOrdinateur } });
  if (!ord) return;
  const data = {};
  if (body.numeroSerie && String(body.numeroSerie).trim() && String(body.numeroSerie).trim() !== ord.numeroSerie) {
    data.numeroSerie = String(body.numeroSerie).trim();
  }
  if (body.marqueModele && String(body.marqueModele).trim() && (!ord.marque || !ord.modele)) {
    const parts = String(body.marqueModele).trim().split(/\s+/);
    data.marque = ord.marque || parts[0] || "";
    data.modele = ord.modele || parts.slice(1).join(" ") || parts[0] || "";
  }
  if (typeof body.materielTesterEnEtatMarche === "boolean") {
    if (body.materielTesterEnEtatMarche === false) data.statut = "EN_PANNE";
    else if (body.materielRecuParUtilisateur) data.statut = "EN_SERVICE";
  }
  if (Object.keys(data).length) await tx.ordinateur.update({ where: { idOrdinateur }, data });
}

function hasInlineObjet(value) {
  return Boolean(value) && typeof value === "object" && Object.keys(value).length > 0;
}

/**
 * Détermine l'ordinateur de la fiche : sélection d'un ordinateur existant,
 * ou création/recherche automatique à partir des informations saisies.
 * Retourne `undefined` lorsque la fiche ne touche à aucun ordinateur.
 */
async function resolveOrdinateurFiche(tx, body) {
  if (body.idOrdinateur) {
    const found = await tx.ordinateur.findUnique({
      where: { idOrdinateur: Number(body.idOrdinateur) },
      select: { idOrdinateur: true },
    });
    return found ? found.idOrdinateur : null;
  }
  if (!hasInlineObjet(body.ordinateur)) return body.idOrdinateur === null ? null : undefined;

  const statut =
    body.materielTesterEnEtatMarche === false
      ? "EN_PANNE"
      : body.materielRecuParUtilisateur === false
        ? "EN_STOCK"
        : "EN_SERVICE";

  const ord = await resolveOrdinateur(tx, {
    ordinateur: body.ordinateur,
    defaults: {
      marqueModele: body.marqueModele,
      numeroSerie: body.numeroSerie,
      observation: "Créé automatiquement depuis une fiche d'intervention",
      statut,
    },
  });
  return ord ? ord.idOrdinateur : null;
}

/**
 * Détermine l'employé (utilisateur) de la fiche : sélection d'un employé
 * existant, ou création/recherche automatique. L'employé est aussi affecté
 * au poste concerné lorsqu'un ordinateur est associé à la fiche.
 */
async function resolveEmployeFiche(tx, body, idOrdinateur) {
  const employe = await resolveEmploye(tx, {
    idEmploye: body.idEmploye,
    employe: body.employe,
    defaults: {
      nomComplet: body.utilisateur,
      division: body.division,
      numeroPoste: body.numeroPoste,
    },
  });
  if (employe && idOrdinateur) {
    await affecterEmploye(tx, employe.idEmploye, idOrdinateur, body.dateDebutIntervention);
  }
  return employe;
}

router.post("/", async (req, res) => {
  const body = req.body;

  const intervention = await prisma.$transaction(async (tx) => {
    const idOrdinateur = (await resolveOrdinateurFiche(tx, body)) ?? null;
    const employe = await resolveEmployeFiche(tx, body, idOrdinateur);
    const formatage = await buildFormatageData(tx, body.formatage, idOrdinateur, employe);
    // Les champs obligatoires de la fiche sont repris de l'employe et de
    // l'ordinateur cuando ils ne sont pas fournis : la saisie reste possible
    // mais la fiche reste toujours enregistrable.
    const ord = idOrdinateur
      ? await tx.ordinateur.findUnique({ where: { idOrdinateur } })
      : null;
    const marqueModele =
      body.marqueModele || [ord?.marque, ord?.modele].filter(Boolean).join(" ") || "";
    const texte = (v) => (v === undefined || v === null ? "" : String(v));
    const created = await tx.ficheIntervention.create({
      data: {
        etatDeBesoin: { connect: { idEtat: Number(body.idEtat) } },
        interventionUrgente: Boolean(body.interventionUrgente),
        signalePar: texte(body.signalePar),
        apresEtatBesoin: Boolean(body.apresEtatBesoin),
        typeMateriel: body.typeMateriel,
        utilisateur: employe ? `${employe.nom} ${employe.prenom}` : texte(body.utilisateur),
        structure: texte(body.structure || employe?.structure),
        division: body.division || employe?.division,
        numeroPoste: texte(body.numeroPoste || employe?.numeroPoste),
        marqueModele,
        numeroSerie: texte(body.numeroSerie || ord?.numeroSerie),
        defautSignale: texte(body.defautSignale),
        defautConstater: texte(body.defautConstater),
        nomIntervenant: texte(body.nomIntervenant),
        materielTesterEnEtatMarche: Boolean(body.materielTesterEnEtatMarche),
        materielEnvoierParSuitMaintenance: Boolean(body.materielEnvoierParSuitMaintenance),
        materielRecuParUtilisateur: Boolean(body.materielRecuParUtilisateur),
        ordinateur: idOrdinateur ? { connect: { idOrdinateur } } : undefined,
        employe: employe ? { connect: { idEmploye: employe.idEmploye } } : undefined,
        dateDebutIntervention: new Date(body.dateDebutIntervention),
        dateFinIntervention: body.dateFinIntervention ? new Date(body.dateFinIntervention) : null,
        taches: {
          create: (body.taches || [])
            .filter((t) => t.nomTache && String(t.nomTache).trim())
            .map((t) => ({ nomTache: String(t.nomTache).trim() })),
        },
        signatures: {
          create: (body.signateurs || []).map((s) => ({ typeSignature: s })),
        },
        formatage: formatage ? { create: formatage } : undefined,
      },
      include,
    });

    await syncOrdinateur(tx, body, idOrdinateur);
    if (body.dateFinIntervention) {
      await tx.document.updateMany({
        where: { etatDeBesoin: { idEtat: Number(body.idEtat) } },
        data: { statut: "TRAITER" },
      });
    }
    return created;
  });

  res.status(201).json(intervention);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body;
  const data = {};
  const allowed = [
    "interventionUrgente",
    "signalePar",
    "apresEtatBesoin",
    "typeMateriel",
    "utilisateur",
    "structure",
    "division",
    "numeroPoste",
    "marqueModele",
    "numeroSerie",
    "defautSignale",
    "defautConstater",
    "nomIntervenant",
    "materielTesterEnEtatMarche",
    "materielEnvoierParSuitMaintenance",
    "materielRecuParUtilisateur",
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = typeof body[key] === "boolean" ? Boolean(body[key]) : body[key];
  }
  if (body.dateDebutIntervention) data.dateDebutIntervention = new Date(body.dateDebutIntervention);
  if (body.dateFinIntervention !== undefined) {
    data.dateFinIntervention = body.dateFinIntervention ? new Date(body.dateFinIntervention) : null;
  }

  const intervention = await prisma.$transaction(async (tx) => {
    const current = await tx.ficheIntervention.findUnique({
      where: { idIntervention: id },
      select: { idOrdinateur: true },
    });
    const resolved = await resolveOrdinateurFiche(tx, body);
    const idOrdinateur = resolved === undefined ? current?.idOrdinateur ?? null : resolved;
    data.ordinateur = idOrdinateur ? { connect: { idOrdinateur } } : { disconnect: true };

    const touchEmploye =
      body.idEmploye !== undefined || hasInlineObjet(body.employe) || body.idEmploye === null;
    const employe = touchEmploye ? await resolveEmployeFiche(tx, body, idOrdinateur) : null;
    if (employe) {
      data.employe = { connect: { idEmploye: employe.idEmploye } };
      data.utilisateur = `${employe.nom} ${employe.prenom}`;
    } else if (body.idEmploye === null) {
      data.employe = { disconnect: true };
    }

    const updated = await tx.ficheIntervention.update({ where: { idIntervention: id }, data, include });
    if (Array.isArray(body.taches)) {
      await tx.tacheEffectue.deleteMany({ where: { idIntervention: id } });
      await tx.tacheEffectue.createMany({
        data: body.taches
          .filter((t) => t.nomTache && String(t.nomTache).trim())
          .map((t) => ({ idIntervention: id, nomTache: String(t.nomTache).trim() })),
      });
    }
    if (Array.isArray(body.signateurs)) {
      await tx.signatureIntervention.deleteMany({ where: { idIntervention: id } });
      const types = body.signateurs.filter(Boolean);
      if (types.length) {
        await tx.signatureIntervention.createMany({
          data: types.map((s) => ({ idIntervention: id, typeSignature: s })),
        });
      }
    }
    await syncOrdinateur(tx, body, idOrdinateur);
    if (data.dateFinIntervention) {
      await tx.document.updateMany({
        where: { etatDeBesoin: { intervention: { idIntervention: id } } },
        data: { statut: "TRAITER" },
      });
    }
    return await tx.ficheIntervention.findUnique({ where: { idIntervention: id }, include });
  });

  res.json(intervention);
});

router.delete("/:id", async (req, res) => {
  await prisma.ficheIntervention.delete({ where: { idIntervention: Number(req.params.id) } });
  res.status(204).end();
});

router.post("/:id/formatage", async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  const formatage = await prisma.$transaction(async (tx) => {
    // Le formatage peut viser un ordinateur existant, être créé depuis la fiche,
    // ou n'être rattaché à aucun ordinateur.
    const idOrdinateur = (await resolveOrdinateurFiche(tx, body)) ?? null;
    // L'utilisateur du formatage est par défaut le même employé que la fiche
    // d'intervention.
    const intervention = await tx.ficheIntervention.findUnique({
      where: { idIntervention: id },
      select: { idEmploye: true, employe: true },
    });
    const employe = await resolveEmployeFormatage(tx, body, intervention?.employe ?? null);
    const { idOrdinateur: _ignore, ...data } = await buildFormatageData(tx, body, idOrdinateur, employe);
    return tx.ficheFormatage.create({
      data: {
        intervention: { connect: { idIntervention: id } },
        ...data,
        ordinateur: idOrdinateur ? { connect: { idOrdinateur } } : undefined,
        signateur: {
          create: (body.signateurs || []).map((s) => ({ typeSignature: s })),
        },
      },
      include: { donneesSauvegardees: true, signateur: true, ordinateur: true, employe: true },
    });
  });
  res.status(201).json(formatage);
});

router.patch("/formatage/:idFormatage", async (req, res) => {
  const idFormatage = Number(req.params.idFormatage);
  const body = req.body || {};

  const formatage = await prisma.$transaction(async (tx) => {
    const current = await tx.ficheFormatage.findUnique({
      where: { idFormatage },
      include: { employe: true, intervention: { select: { idEmploye: true, employe: true } } },
    });
    if (!current) return null;

    // L'ordinateur peut etre change (idOrdinateur fourni), detache
    // (idOrdinateur === null) ou laisse tel quel (non fourni).
    const choisi = await resolveOrdinateurFiche(tx, body);
    const idOrdinateur = choisi === undefined ? current.idOrdinateur : choisi;

    // L'utilisateur est resolu comme a la creation : selection d'un employe
    // existant ou saisie libre retrouvee/creee. La fiche courante sert de
    // reference pour ne pas detacher l'employe deja rattache.
    const employe = await resolveEmployeFormatage(
      tx,
      body,
      current.employe ?? current.intervention?.employe ?? null,
    );

// Les champs non renvoyes par le formulaire conservent leur valeur.
    const texte = (v) => (v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim());
    // Colonnes declarees NOT NULL : une valeur explicitement vide est memorisee
    // comme chaine vide, une valeur absente conserve l'existant.
    const texteRequis = (v, existant) => (v === undefined ? existant : texte(v) ?? "");
    const data = {
      idOrdinateur: idOrdinateur ?? null,
      idEmploye: employe ? employe.idEmploye : current.idEmploye ?? null,
      nomUtilisateur: texteRequis(body.nomUtilisateur, employe?.nom ?? current.nomUtilisateur),
      prenomUtilisateur: texteRequis(body.prenomUtilisateur, employe?.prenom ?? current.prenomUtilisateur),
      division: body.division || employe?.division || current.division,
      numeroPoste: texteRequis(body.numeroPoste, employe?.numeroPoste ?? current.numeroPoste),
      causeFormatage: body.causeFormatage ?? current.causeFormatage,
      autreCause: texte(body.autreCause) ?? current.autreCause,
      motif: texteRequis(body.motif, current.motif),
      intervenantInformatique:
        body.intervenantInformatique === undefined
          ? current.intervenantInformatique
          : Boolean(body.intervenantInformatique),
      nomIntervenant: texte(body.nomIntervenant) ?? current.nomIntervenant,
      utilisateur: body.utilisateur === undefined ? current.utilisateur : Boolean(body.utilisateur),
      marqueEtModel: texteRequis(body.marqueEtModel, current.marqueEtModel),
      numSerie: texteRequis(body.numSerie, current.numSerie),
      precesseur: texte(body.precesseur) ?? current.precesseur,
      ram: texte(body.ram) ?? current.ram,
      disqueSsd: texte(body.disqueSsd) ?? current.disqueSsd,
      partitionOs: texteRequis(body.partitionOs, current.partitionOs),
      osInstalle: texteRequis(body.osInstalle, current.osInstalle),
      licenceOs: texteRequis(body.licenceOs, current.licenceOs),
      antivirusInstalle: texteRequis(body.antivirusInstalle, current.antivirusInstalle),
      pcConnecterReseau:
        body.pcConnecterReseau === undefined ? current.pcConnecterReseau : Boolean(body.pcConnecterReseau),
      modeConnection: body.modeConnection ?? current.modeConnection,
      nomApplication: texteRequis(body.nomApplication, current.nomApplication),
      licence: body.licence || current.licence,
      dateEntree: body.dateEntree ? new Date(body.dateEntree) : current.dateEntree,

      dateSortie:
        body.dateSortie !== undefined ? (body.dateSortie ? new Date(body.dateSortie) : null) : current.dateSortie,
    };

    await tx.ficheFormatage.update({ where: { idFormatage }, data });

    // Relations remplacees integralement quand le formulaire les renvoie.
    if (Array.isArray(body.donneesSauvegardees)) {
      await tx.donneeSauvegardeeFormatage.deleteMany({ where: { idFormatage } });
      const lignes = body.donneesSauvegardees
        .filter((d) => d && d.typeDonnee)
        .map((d) => ({
          idFormatage,
          typeDonnee: d.typeDonnee,
          autreDonnee: d.autreDonnee ? String(d.autreDonnee).trim() || null : null,
        }));
      if (lignes.length) await tx.donneeSauvegardeeFormatage.createMany({ data: lignes });
    }

    if (Array.isArray(body.signateurs)) {
      await tx.signatureFormatage.deleteMany({ where: { idFormatage } });
      const types = [...new Set(body.signateurs.filter(Boolean))];
      if (types.length) {
        await tx.signatureFormatage.createMany({
          data: types.map((typeSignature) => ({ idFormatage, typeSignature })),
        });
      }
    }

    return tx.ficheFormatage.findUnique({
      where: { idFormatage },
      include: { donneesSauvegardees: true, signateur: true, ordinateur: true, employe: true },
    });
  });

  if (!formatage) return res.status(404).json({ error: "Fiche de formatage not found" });
  res.json(formatage);
});

router.delete("/formatage/:idFormatage", async (req, res) => {
  await prisma.ficheFormatage.delete({ where: { idFormatage: Number(req.params.idFormatage) } });
  res.status(204).end();
});

module.exports = router;