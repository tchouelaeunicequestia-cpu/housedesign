-- Contact details and social links that the engineer edits in the admin area.
-- Run once on an EXISTING database (the auto-deploy does this for you).
-- New databases already get these columns from schema.sql.
BEGIN;
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "contactPhone" varchar(200);
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "contactEmail" varchar(200);
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "contactLocation" varchar(200);
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "facebookUrl" varchar(300);
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "tiktokUrl" varchar(300);
ALTER TABLE engineer_profile ADD COLUMN IF NOT EXISTS "instagramUrl" varchar(300);
-- Keep what the home page showed before, so nothing disappears until it is edited.
UPDATE engineer_profile SET
  "contactPhone" = COALESCE("contactPhone", '+237 6999788704 / +237 671234567'),
  "contactEmail" = COALESCE("contactEmail", 'contact@housedesign.cm'),
  "contactLocation" = COALESCE("contactLocation", 'Yaoundé, Centre Region, Cameroon');
COMMIT;
