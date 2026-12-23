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
    "numeroPoste" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);
INSERT INTO "new_employe" ("dateCreation", "dateModification", "division", "email", "idEmploye", "nom", "numeroPoste", "poste", "prenom", "service", "structure", "telephone") SELECT "dateCreation", "dateModification", "division", "email", "idEmploye", "nom", "numeroPoste", "poste", "prenom", "service", "structure", "telephone" FROM "employe";
DROP TABLE "employe";
ALTER TABLE "new_employe" RENAME TO "employe";
CREATE TABLE "new_etat_de_besoin" (
    "idEtat" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,
    "idEmploye" INTEGER,
    "date" DATETIME NOT NULL,
    "dateReception" DATETIME NOT NULL,
    CONSTRAINT "etat_de_besoin_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idMotif_fkey" FOREIGN KEY ("idMotif") REFERENCES "motif" ("idMotif") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idEmploye_fkey" FOREIGN KEY ("idEmploye") REFERENCES "employe" ("idEmploye") ON DELETE SET NULL ON UPDATE CASCADE
);
-- Les etats de besoin deja enregistres n'ont pas de date de reception : la date
-- d'envoi sert de valeur initiale pour ne pas invalider les documents existants.
INSERT INTO "new_etat_de_besoin" ("date", "dateReception", "idDocument", "idEtat", "idEmploye", "idMotif") SELECT "date", "date", "idDocument", "idEtat", "idEmploye", "idMotif" FROM "etat_de_besoin";
DROP TABLE "etat_de_besoin";
ALTER TABLE "new_etat_de_besoin" RENAME TO "etat_de_besoin";
CREATE UNIQUE INDEX "etat_de_besoin_idDocument_key" ON "etat_de_besoin"("idDocument");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
