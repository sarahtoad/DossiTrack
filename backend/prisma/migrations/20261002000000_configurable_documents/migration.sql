-- CreateTable
CREATE TABLE "document_type" (
    "idDocumentType" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "description" TEXT,
    "couleur" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateModification" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "champ_document" (
    "idChamp" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocumentType" INTEGER NOT NULL,
    "cle" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'TEXTE',
    "options" TEXT,
    "obligatoire" BOOLEAN NOT NULL DEFAULT false,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "champ_document_idDocumentType_fkey" FOREIGN KEY ("idDocumentType") REFERENCES "document_type" ("idDocumentType") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "relation_type" (
    "idRelationType" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idTypeSource" INTEGER NOT NULL,
    "idTypeCible" INTEGER NOT NULL,
    "libelle" TEXT NOT NULL,
    "sens" TEXT NOT NULL DEFAULT 'UNIDIRECTIONNEL',
    "cardinalite" TEXT NOT NULL DEFAULT 'PLUSIEURS',
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "relation_type_idTypeSource_fkey" FOREIGN KEY ("idTypeSource") REFERENCES "document_type" ("idDocumentType") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "relation_type_idTypeCible_fkey" FOREIGN KEY ("idTypeCible") REFERENCES "document_type" ("idDocumentType") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "valeur_champ" (
    "idValeur" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idDocument" INTEGER NOT NULL,
    "idChamp" INTEGER NOT NULL,
    "valeur" TEXT,
    CONSTRAINT "valeur_champ_idDocument_fkey" FOREIGN KEY ("idDocument") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "valeur_champ_idChamp_fkey" FOREIGN KEY ("idChamp") REFERENCES "champ_document" ("idChamp") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "lien_document" (
    "idLien" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "idRelationType" INTEGER NOT NULL,
    "idDocumentSource" INTEGER NOT NULL,
    "idDocumentCible" INTEGER NOT NULL,
    "dateCreation" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lien_document_idRelationType_fkey" FOREIGN KEY ("idRelationType") REFERENCES "relation_type" ("idRelationType") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "lien_document_idDocumentSource_fkey" FOREIGN KEY ("idDocumentSource") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "lien_document_idDocumentCible_fkey" FOREIGN KEY ("idDocumentCible") REFERENCES "document" ("idDocument") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "document_type_code_key" ON "document_type"("code");
CREATE UNIQUE INDEX "document_type_nom_key" ON "document_type"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "champ_document_idDocumentType_cle_key" ON "champ_document"("idDocumentType", "cle");
CREATE INDEX "champ_document_idDocumentType_idx" ON "champ_document"("idDocumentType");

-- CreateIndex
CREATE UNIQUE INDEX "relation_type_idTypeSource_idTypeCible_libelle_key" ON "relation_type"("idTypeSource", "idTypeCible", "libelle");
CREATE INDEX "relation_type_idTypeSource_idx" ON "relation_type"("idTypeSource");
CREATE INDEX "relation_type_idTypeCible_idx" ON "relation_type"("idTypeCible");

-- CreateIndex
CREATE UNIQUE INDEX "valeur_champ_idDocument_idChamp_key" ON "valeur_champ"("idDocument", "idChamp");
CREATE INDEX "valeur_champ_idDocument_idx" ON "valeur_champ"("idDocument");
CREATE INDEX "valeur_champ_idChamp_idx" ON "valeur_champ"("idChamp");

-- CreateIndex
CREATE UNIQUE INDEX "lien_document_idRelationType_idDocumentSource_idDocumentCible_key" ON "lien_document"("idRelationType", "idDocumentSource", "idDocumentCible");
CREATE INDEX "lien_document_idRelationType_idx" ON "lien_document"("idRelationType");
CREATE INDEX "lien_document_idDocumentSource_idx" ON "lien_document"("idDocumentSource");
CREATE INDEX "lien_document_idDocumentCible_idx" ON "lien_document"("idDocumentCible");

-- AlterTable
ALTER TABLE "document" ADD COLUMN "idDocumentType" INTEGER;
CREATE INDEX "document_idDocumentType_idx" ON "document"("idDocumentType");
