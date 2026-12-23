-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ordinateur" (
    "idOrdinateur" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "numeroInventaire" TEXT,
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
INSERT INTO "new_ordinateur" ("adresseIp", "adresseMac", "dateCreation", "dateModification", "domaine", "idOrdinateur", "marque", "modele", "numeroInventaire", "numeroSerie", "observation", "processeur", "ram", "statut", "stockage", "systemeExploitation") SELECT "adresseIp", "adresseMac", "dateCreation", "dateModification", "domaine", "idOrdinateur", "marque", "modele", "numeroInventaire", "numeroSerie", "observation", "processeur", "ram", "statut", "stockage", "systemeExploitation" FROM "ordinateur";
DROP TABLE "ordinateur";
ALTER TABLE "new_ordinateur" RENAME TO "ordinateur";
CREATE UNIQUE INDEX "ordinateur_numeroInventaire_key" ON "ordinateur"("numeroInventaire");
CREATE UNIQUE INDEX "ordinateur_numeroSerie_key" ON "ordinateur"("numeroSerie");
CREATE UNIQUE INDEX "ordinateur_adresseMac_key" ON "ordinateur"("adresseMac");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
