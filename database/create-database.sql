-- Run as the PostgreSQL superuser:  sudo -u postgres psql -f create-database.sql
-- You will be asked to type the application password, so it is never saved in a file.
CREATE ROLE housedesign_app LOGIN;
\password housedesign_app
CREATE DATABASE housedesign OWNER housedesign_app ENCODING 'UTF8';
REVOKE ALL ON DATABASE housedesign FROM PUBLIC;
