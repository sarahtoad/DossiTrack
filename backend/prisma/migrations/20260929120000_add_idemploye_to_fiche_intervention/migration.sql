-- AlterTable
ALTER TABLE "fiche_intervention" ADD COLUMN "idEmploye" INTEGER REFERENCES "employe" ("idEmploye") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill : rattache les fiches existantes a l'employe correspondant
-- (meme nom + meme prenom) lorsqu'il existe.
UPDATE "fiche_intervention"
SET "idEmploye" = (
  SELECT e."idEmploye"
  FROM "employe" e
  WHERE e."nom" = "fiche_intervention"."utilisateur"
     OR (e."nom" || ' ' || e."prenom") = "fiche_intervention"."utilisateur"
     OR e."prenom" || ' ' || e."nom" = "fiche_intervention"."utilisateur"
  LIMIT 1
)
WHERE "idEmploye" IS NULL;
