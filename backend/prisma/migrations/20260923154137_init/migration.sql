/*
  Warnings:

  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "User";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "document" (
    "idDocument" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "typeDocument" TEXT NOT NULL,
    "typeFichier" TEXT NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'EN_COURS',
    "division" TEXT NOT NULL,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "etat_de_besoin" (
    "idEtat" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "typeEtat" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    CONSTRAINT "etat_de_besoin_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "signature_etatbesoin" (
    "idSignature" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEtatBesoin" INTEGER NOT NULL,
    "typeSignature" TEXT NOT NULL,
    CONSTRAINT "signature_etatbesoin_idEtatBesoin_fkey" FOREIGN KEY ("idEtatBesoin") REFERENCES "etat_de_besoin" ("idEtat") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "motif" (
    "idMotif" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "etat_motif" (
    "idEtat" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,

    PRIMARY KEY ("idEtat", "idMotif"),
    CONSTRAINT "etat_motif_idEtat_fkey" FOREIGN KEY ("idEtat") REFERENCES "etat_de_besoin" ("idEtat") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "etat_motif_idMotif_fkey" FOREIGN KEY ("idMotif") REFERENCES "motif" ("idMotif") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "item_besoin" (
    "idItem" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEtat" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,
    "designation" TEXT NOT NULL,
    "quantite" INTEGER NOT NULL,
    "observation" TEXT,
    CONSTRAINT "item_besoin_idEtat_idMotif_fkey" FOREIGN KEY ("idEtat", "idMotif") REFERENCES "etat_motif" ("idEtat", "idMotif") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "fichier_document" (
    "idFichier" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "cheminFichier" TEXT NOT NULL,
    "typeMime" TEXT,
    "taille" INTEGER,
    "dateAjout" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fichier_document_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "fiche_intervention" (
    "idIntervention" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEtat" INTEGER NOT NULL,
    "interventionUrgente" BOOLEAN NOT NULL DEFAULT false,
    "signalePar" TEXT NOT NULL,
    "apresEtatBesoin" BOOLEAN NOT NULL DEFAULT false,
    "typeMateriel" TEXT NOT NULL,
    "utilisateur" TEXT NOT NULL,
    "structure" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "numeroPoste" TEXT NOT NULL,
    "marqueModele" TEXT NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "defautSignale" TEXT NOT NULL,
    "defautConstater" TEXT NOT NULL,
    "nomIntervenant" TEXT NOT NULL,
    "materielTesterEnEtatMarche" BOOLEAN NOT NULL,
    "materielEnvoierParSuitMaintenance" BOOLEAN NOT NULL,
    "materielRecuParUtilisateur" BOOLEAN NOT NULL,
    "idOrdinateur" INTEGER,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL,
    "dateDebutIntervention" DATETIME NOT NULL,
    "dateFinIntervention" DATETIME,
    CONSTRAINT "fiche_intervention_idEtat_fkey" FOREIGN KEY ("idEtat") REFERENCES "etat_de_besoin" ("idEtat") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "fiche_intervention_idOrdinateur_fkey" FOREIGN KEY ("idOrdinateur") REFERENCES "ordinateur" ("idOrdinateur") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tache_effectue" (
    "idTache" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idIntervention" INTEGER NOT NULL,
    "nomTache" TEXT NOT NULL,
    CONSTRAINT "tache_effectue_idIntervention_fkey" FOREIGN KEY ("idIntervention") REFERENCES "fiche_intervention" ("idIntervention") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "signature_intervention" (
    "idSignature" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idIntervention" INTEGER NOT NULL,
    "typeSignature" TEXT NOT NULL,
    CONSTRAINT "signature_intervention_idIntervention_fkey" FOREIGN KEY ("idIntervention") REFERENCES "fiche_intervention" ("idIntervention") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "fiche_formatage" (
    "idFormatage" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idIntervention" INTEGER NOT NULL,
    "nomUtilisateur" TEXT NOT NULL,
    "prenomUtilisateur" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "numeroPoste" TEXT NOT NULL,
    "causeFormatage" TEXT NOT NULL,
    "autreCause" TEXT,
    "motif" TEXT NOT NULL,
    "intervenantInformatique" BOOLEAN NOT NULL,
    "nomIntervenant" TEXT,
    "utilisateur" BOOLEAN NOT NULL,
    "marqueEtModel" TEXT NOT NULL,
    "numSerie" TEXT NOT NULL,
    "precesseur" TEXT NOT NULL,
    "ram" TEXT NOT NULL,
    "disqueSsd" TEXT NOT NULL,
    "partitionOs" TEXT NOT NULL,
    "osInstalle" TEXT NOT NULL,
    "licenceOs" TEXT NOT NULL,
    "antivirusInstalle" TEXT NOT NULL,
    "pcConnecterReseau" BOOLEAN NOT NULL,
    "modeConnection" TEXT NOT NULL,
    "nomApplication" TEXT NOT NULL,
    "licence" TEXT NOT NULL,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL,
    "dateEntree" DATETIME NOT NULL,
    "dateSortie" DATETIME,
    CONSTRAINT "fiche_formatage_idIntervention_fkey" FOREIGN KEY ("idIntervention") REFERENCES "fiche_intervention" ("idIntervention") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "signature_formatage" (
    "idSignature" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idFormatage" INTEGER NOT NULL,
    "typeSignature" TEXT NOT NULL,
    CONSTRAINT "signature_formatage_idFormatage_fkey" FOREIGN KEY ("idFormatage") REFERENCES "fiche_formatage" ("idFormatage") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "donnee_sauvegardee" (
    "idDonnee" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idFormatage" INTEGER NOT NULL,
    "typeDonnee" TEXT NOT NULL,
    "autreDonnee" TEXT,
    CONSTRAINT "donnee_sauvegardee_idFormatage_fkey" FOREIGN KEY ("idFormatage") REFERENCES "fiche_formatage" ("idFormatage") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "demande_domaine" (
    "idDemande" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idEmploye" INTEGER NOT NULL,
    "nomDemandeur" TEXT NOT NULL,
    "prenomDemandeur" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "service" TEXT,
    "departement" TEXT,
    "posteGarde" TEXT NOT NULL,
    "domaine" TEXT,
    "raisonChangement" TEXT NOT NULL,
    "raisonAutre" TEXT,
    "visaSecteur" BOOLEAN NOT NULL DEFAULT false,
    "signatureDemandeur" BOOLEAN NOT NULL,
    "dateDemande" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "demande_domaine_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "demande_domaine_idEmploye_fkey" FOREIGN KEY ("idEmploye") REFERENCES "employe" ("idEmploye") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "employe" (
    "idEmploye" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "matricule" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "fonction" TEXT NOT NULL,
    "division" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ordinateur" (
    "idOrdinateur" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "numeroInventaire" TEXT NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "marque" TEXT NOT NULL,
    "modele" TEXT NOT NULL,
    "processeur" TEXT,
    "ram" TEXT,
    "stockage" TEXT,
    "systemeExploitation" TEXT,
    "adresseMac" TEXT,
    "adresseIp" TEXT,
    "domaine" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'EN_SERVICE',
    "observation" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "affectation" (
    "idAffectation" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEmploye" INTEGER NOT NULL,
    "idOrdinateur" INTEGER NOT NULL,
    "dateDebut" DATETIME NOT NULL,
    "dateFin" DATETIME,
    "statut" TEXT NOT NULL DEFAULT 'ACTIVE',
    "observation" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "affectation_idEmploye_fkey" FOREIGN KEY ("idEmploye") REFERENCES "employe" ("idEmploye") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "affectation_idOrdinateur_fkey" FOREIGN KEY ("idOrdinateur") REFERENCES "ordinateur" ("idOrdinateur") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "document_reference_key" ON "document"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "etat_de_besoin_idDocument_key" ON "etat_de_besoin"("idDocument");

-- CreateIndex
CREATE UNIQUE INDEX "motif_nom_key" ON "motif"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "fiche_intervention_idEtat_key" ON "fiche_intervention"("idEtat");

-- CreateIndex
CREATE UNIQUE INDEX "fiche_formatage_idIntervention_key" ON "fiche_formatage"("idIntervention");

-- CreateIndex
CREATE UNIQUE INDEX "demande_domaine_idDocument_key" ON "demande_domaine"("idDocument");

-- CreateIndex
CREATE UNIQUE INDEX "employe_matricule_key" ON "employe"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "ordinateur_numeroInventaire_key" ON "ordinateur"("numeroInventaire");

-- CreateIndex
CREATE UNIQUE INDEX "ordinateur_numeroSerie_key" ON "ordinateur"("numeroSerie");

-- CreateIndex
CREATE UNIQUE INDEX "ordinateur_adresseMac_key" ON "ordinateur"("adresseMac");
