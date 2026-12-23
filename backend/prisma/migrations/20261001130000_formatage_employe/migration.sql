-- AlterTable
ALTER TABLE "fiche_formatage" ADD COLUMN "idEmploye" INTEGER REFERENCES "employe" ("idEmploye") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill : l'utilisateur du formatage est le meme employe que celui de
-- l'intervention (ou retrouve par nom + prenom).
UPDATE "fiche_formatage"
SET "idEmploye" = (
  SELECT i."idEmploye"
  FROM "fiche_intervention" i
  WHERE i."idIntervention" = "fiche_formatage"."idIntervention"
    AND i."idEmploye" IS NOT NULL
)
WHERE "idEmploye" IS NULL;

UPDATE "fiche_formatage"
SET "idEmploye" = (
  SELECT e."idEmploye"
  FROM "employe" e
  WHERE (e."nom" || ' ' || e."prenom") = ("fiche_formatage"."prenomUtilisateur" || ' ' || "fiche_formatage"."nomUtilisateur")
     OR (e."prenom" || ' ' || e."nom") = ("fiche_formatage"."prenomUtilisateur" || ' ' || "fiche_formatage"."nomUtilisateur")
  LIMIT 1
)
WHERE "idEmploye" IS NULL;
