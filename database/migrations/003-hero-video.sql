-- Background videos of the home page, managed from the admin area.
-- Run once on an EXISTING database (the auto-deploy does this for you).
-- New databases already get this table from schema.sql.
CREATE TABLE IF NOT EXISTS hero_video (
  id             serial PRIMARY KEY,
  url            varchar(300) NOT NULL,
  "originalName" varchar(200),
  "createdAt"    timestamp NOT NULL DEFAULT now()
);
