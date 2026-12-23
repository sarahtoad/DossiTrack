-- CreateTable
CREATE TABLE "etat_de_besoin_type" (
    "idEtatBesoinType" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idEtat" INTEGER NOT NULL,
    "typeEtat" TEXT NOT NULL,
    CONSTRAINT "etat_de_besoin_type_idEtat_fkey" FOREIGN KEY ("idEtat") REFERENCES "etat_de_besoin" ("idEtat") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "etat_de_besoin_type_idEtat_typeEtat_key" ON "etat_de_besoin_type"("idEtat", "typeEtat");
