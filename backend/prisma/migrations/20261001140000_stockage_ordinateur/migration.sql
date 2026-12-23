-- CreateTable
CREATE TABLE "stockage_ordinateur" (
    "idStockage" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idOrdinateur" INTEGER NOT NULL,
    "type" TEXT,
    "capacite" TEXT,
    "observation" TEXT,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL,
    CONSTRAINT "stockage_ordinateur_idOrdinateur_fkey" FOREIGN KEY ("idOrdinateur") REFERENCES "ordinateur" ("idOrdinateur") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Backfill : chaque ancien stockage (texte libre) devient une entree structuree.
INSERT INTO "stockage_ordinateur" ("idOrdinateur", "capacite", "dateModification")
SELECT "idOrdinateur", "stockage", CURRENT_TIMESTAMP
FROM "ordinateur"
WHERE "stockage" IS NOT NULL AND TRIM("stockage") <> '';
