-- DropTable hidden backfill already done: etat_de_besoin_type holds the former typeEtat values.
-- Rebuild etat_de_besoin without the typeEtat column.

CREATE TABLE "new_etat_de_besoin" (
    "idEtat" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idMotif" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    CONSTRAINT "etat_de_besoin_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "etat_de_besoin_idMotif_fkey" FOREIGN KEY ("idMotif") REFERENCES "motif" ("idMotif") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_etat_de_besoin" ("idEtat", "idDocument", "idMotif", "date") SELECT "idEtat", "idDocument", "idMotif", "date" FROM "etat_de_besoin";
DROP TABLE "etat_de_besoin";
ALTER TABLE "new_etat_de_besoin" RENAME TO "etat_de_besoin";
CREATE UNIQUE INDEX "etat_de_besoin_idDocument_key" ON "etat_de_besoin"("idDocument");