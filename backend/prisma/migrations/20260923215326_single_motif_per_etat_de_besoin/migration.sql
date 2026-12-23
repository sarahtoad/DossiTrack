/*
  Warnings:

  - You are about to drop the `etat_motif` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `idMotif` on the `item_besoin` table. All the data in the column will be lost.
  - Added the required column `idMotif` to the `etat_de_besoin` table without a default value. This is not possible if the table is not empty.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "etat_motif";
PRAGMA foreign_keys=on;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_etat_de_besoin" (
    "idEtat" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,
    "typeEtat" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    CONSTRAINT "etat_de_besoin_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idMotif_fkey" FOREIGN KEY ("idMotif") REFERENCES "motif" ("idMotif") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_etat_de_besoin" ("date", "idDocument", "idEtat", "typeEtat") SELECT "date", "idDocument", "idEtat", "typeEtat" FROM "etat_de_besoin";
DROP TABLE "etat_de_besoin";
ALTER TABLE "new_etat_de_besoin" RENAME TO "etat_de_besoin";
CREATE UNIQUE INDEX "etat_de_besoin_idDocument_key" ON "etat_de_besoin"("idDocument");
CREATE TABLE "new_item_besoin" (
    "idItem" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEtat" INTEGER NOT NULL,
    "designation" TEXT NOT NULL,
    "quantite" INTEGER NOT NULL,
    "observation" TEXT,
    CONSTRAINT "item_besoin_idEtat_fkey" FOREIGN KEY ("idEtat") REFERENCES "etat_de_besoin" ("idEtat") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_item_besoin" ("designation", "idEtat", "idItem", "observation", "quantite") SELECT "designation", "idEtat", "idItem", "observation", "quantite" FROM "item_besoin";
DROP TABLE "item_besoin";
ALTER TABLE "new_item_besoin" RENAME TO "item_besoin";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
