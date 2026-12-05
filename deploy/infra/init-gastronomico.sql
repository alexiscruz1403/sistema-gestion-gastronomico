-- Base y usuario del proyecto, sin permisos sobre las bases de los otros proyectos.
-- Uso: docker exec -i portfolio-postgres psql -U postgres -v pw="'LA_CONTRASEÑA'" < init-gastronomico.sql
CREATE ROLE gastronomico_app LOGIN PASSWORD :pw;
CREATE DATABASE gastronomico_db OWNER gastronomico_app;
REVOKE ALL ON DATABASE gastronomico_db FROM PUBLIC;
\connect gastronomico_db
ALTER SCHEMA public OWNER TO gastronomico_app;
