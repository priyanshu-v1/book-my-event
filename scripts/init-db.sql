-- Runs once, the first time the PostgreSQL data volume is created.
--
-- The development database (`book_my_event`) is created by the image itself from
-- POSTGRES_DB. This script only adds the isolated database used by the test
-- suite, so `npm run migrate:test` can never touch development data.
--
-- `CREATE DATABASE` cannot run inside a transaction block; the image's entrypoint
-- executes this file with psql, so it is safe here.

CREATE DATABASE book_my_event_test OWNER postgres;
