-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "signature_etatbesoin";
PRAGMA foreign_keys=on;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_employe" (
    "idEmploye" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "poste" TEXT,
    "division" TEXT,
    "structure" TEXT,
    "service" TEXT,
    "departement" TEXT,
    "numeroPoste" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);
INSERT INTO "new_employe" ("dateCreation", "dateModification", "division", "email", "idEmploye", "nom", "prenom", "telephone") SELECT "dateCreation", "dateModification", "division", "email", "idEmploye", "nom", "prenom", "telephone" FROM "employe";
DROP TABLE "employe";
ALTER TABLE "new_employe" RENAME TO "employe";
CREATE TABLE "new_etat_de_besoin" (
    "idEtat" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,
    "idEmploye" INTEGER,
    "date" DATETIME NOT NULL,
    CONSTRAINT "etat_de_besoin_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idMotif_fkey" FOREIGN KEY ("idMotif") REFERENCES "motif" ("idMotif") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idEmploye_fkey" FOREIGN KEY ("idEmploye") REFERENCES "employe" ("idEmploye") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_etat_de_besoin" ("date", "idDocument", "idEtat", "idMotif") SELECT "date", "idDocument", "idEtat", "idMotif" FROM "etat_de_besoin";
DROP TABLE "etat_de_besoin";
ALTER TABLE "new_etat_de_besoin" RENAME TO "etat_de_besoin";
CREATE UNIQUE INDEX "etat_de_besoin_idDocument_key" ON "etat_de_besoin"("idDocument");
CREATE TABLE "new_fiche_formatage" (
    "idFormatage" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idIntervention" INTEGER NOT NULL,
    "idOrdinateur" INTEGER,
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
    "precesseur" TEXT,
    "ram" TEXT,
    "disqueSsd" TEXT,
    "partitionOs" TEXT,
    "osInstalle" TEXT,
    "licenceOs" TEXT,
    "antivirusInstalle" TEXT,
    "pcConnecterReseau" BOOLEAN NOT NULL,
    "modeConnection" TEXT NOT NULL,
    "nomApplication" TEXT NOT NULL,
    "licence" TEXT NOT NULL,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL,
    "dateEntree" DATETIME NOT NULL,
    "dateSortie" DATETIME,
    CONSTRAINT "fiche_formatage_idIntervention_fkey" FOREIGN KEY ("idIntervention") REFERENCES "fiche_intervention" ("idIntervention") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "fiche_formatage_idOrdinateur_fkey" FOREIGN KEY ("idOrdinateur") REFERENCES "ordinateur" ("idOrdinateur") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_fiche_formatage" ("antivirusInstalle", "autreCause", "causeFormatage", "dateCreation", "dateEntree", "dateModification", "dateSortie", "disqueSsd", "division", "idFormatage", "idIntervention", "intervenantInformatique", "licence", "licenceOs", "marqueEtModel", "modeConnection", "motif", "nomApplication", "nomIntervenant", "nomUtilisateur", "numSerie", "numeroPoste", "osInstalle", "partitionOs", "pcConnecterReseau", "precesseur", "prenomUtilisateur", "ram", "utilisateur") SELECT "antivirusInstalle", "autreCause", "causeFormatage", "dateCreation", "dateEntree", "dateModification", "dateSortie", "disqueSsd", "division", "idFormatage", "idIntervention", "intervenantInformatique", "licence", "licenceOs", "marqueEtModel", "modeConnection", "motif", "nomApplication", "nomIntervenant", "nomUtilisateur", "numSerie", "numeroPoste", "osInstalle", "partitionOs", "pcConnecterReseau", "precesseur", "prenomUtilisateur", "ram", "utilisateur" FROM "fiche_formatage";
DROP TABLE "fiche_formatage";
ALTER TABLE "new_fiche_formatage" RENAME TO "fiche_formatage";
CREATE UNIQUE INDEX "fiche_formatage_idIntervention_key" ON "fiche_formatage"("idIntervention");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
