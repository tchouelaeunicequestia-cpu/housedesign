-- HOUSEDESIGN tables. Run once on a new, empty database, as the application user.
-- Requires PostgreSQL 13 or newer.
BEGIN;

CREATE TYPE appointments_status_enum AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
CREATE TYPE assets_category_enum AS ENUM ('design', 'land', 'material', 'object', 'tool');
CREATE TYPE assets_status_enum AS ENUM ('available', 'pending', 'sold');
CREATE TYPE offers_status_enum AS ENUM ('pending', 'accepted', 'rejected');

CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username        varchar NOT NULL UNIQUE,
  email           varchar NOT NULL UNIQUE,
  "passwordHash"  varchar NOT NULL,
  "createdAt"     timestamp NOT NULL DEFAULT now()
);

CREATE TABLE engineer_profile (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                      varchar NOT NULL,
  title                     varchar NOT NULL,
  bio                       text NOT NULL,
  history                   text NOT NULL,
  "experienceYears"         integer NOT NULL,
  "completedProjectsCount"  integer NOT NULL,
  "photoUrl"                varchar,
  "contactPhone"            varchar(200),
  "contactEmail"            varchar(200),
  "contactLocation"         varchar(200),
  "facebookUrl"             varchar(300),
  "tiktokUrl"               varchar(300),
  "instagramUrl"            varchar(300),
  "updatedAt"               timestamp NOT NULL DEFAULT now()
);

CREATE TABLE hero_video (
  id             serial PRIMARY KEY,
  url            varchar(300) NOT NULL,
  "originalName" varchar(200),
  "createdAt"    timestamp NOT NULL DEFAULT now()
);

CREATE TABLE project (
  id           serial PRIMARY KEY,
  title        varchar NOT NULL,
  description  text NOT NULL,
  category     varchar,
  status       varchar,
  "imageUrl"   varchar,
  "videoUrl"   varchar,
  "createdAt"  timestamp NOT NULL DEFAULT now()
);

CREATE TABLE assets (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title           varchar NOT NULL,
  description     text NOT NULL,
  price           numeric(12,2) NOT NULL,
  category        assets_category_enum NOT NULL DEFAULT 'design',
  status          assets_status_enum NOT NULL DEFAULT 'available',
  "mediaUrls"     text,
  "documentUrls"  text,
  latitude        double precision,
  longitude       double precision,
  "locationName"  varchar(200),
  "projectId"     integer REFERENCES project(id) ON DELETE SET NULL,
  "createdAt"     timestamp NOT NULL DEFAULT now(),
  "updatedAt"     timestamp NOT NULL DEFAULT now(),
  CONSTRAINT assets_location_check CHECK (
    (latitude IS NULL) = (longitude IS NULL)
    AND (latitude IS NULL OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
  )
);

CREATE TABLE offers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "offerAmount"  numeric(12,2) NOT NULL,
  message        text,
  "senderName"   varchar NOT NULL,
  "senderEmail"  varchar NOT NULL,
  "senderPhone"  varchar,
  status         offers_status_enum NOT NULL DEFAULT 'pending',
  "assetId"      uuid REFERENCES assets(id) ON DELETE CASCADE,
  "createdAt"    timestamp NOT NULL DEFAULT now(),
  "updatedAt"    timestamp NOT NULL DEFAULT now()
);

CREATE TABLE appointments (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name               varchar NOT NULL,
  email              varchar NOT NULL,
  phone              varchar,
  "appointmentDate"  timestamp NOT NULL,
  "serviceType"      varchar,
  notes              text,
  status             appointments_status_enum NOT NULL DEFAULT 'pending',
  "createdAt"        timestamp NOT NULL DEFAULT now(),
  "updatedAt"        timestamp NOT NULL DEFAULT now()
);

CREATE INDEX assets_project_idx ON assets ("projectId");
CREATE INDEX offers_asset_idx ON offers ("assetId");

COMMIT;
