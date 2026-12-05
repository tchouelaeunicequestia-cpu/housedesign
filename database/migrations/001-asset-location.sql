-- Adds an optional map location to marketplace items.
-- Run once on an EXISTING database, as the application user:
--   psql -h 127.0.0.1 -U housedesign_app -d housedesign -v ON_ERROR_STOP=1 -f 001-asset-location.sql
-- New databases already get these columns from schema.sql.
BEGIN;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS longitude double precision;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS "locationName" varchar(200);
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_location_check;
ALTER TABLE assets ADD CONSTRAINT assets_location_check CHECK (
  (latitude IS NULL) = (longitude IS NULL)
  AND (latitude IS NULL OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
COMMIT;
