-- Local-only init script. Runs once on fresh volume as the postgres superuser.
-- Mirrors the permission model enforced by the Lambda provisioner in AWS.

CREATE USER demoapp_app     WITH LOGIN PASSWORD 'local_app_password';
CREATE USER demoapp_migrate WITH LOGIN PASSWORD 'local_migrate_password';

GRANT CONNECT ON DATABASE devdb TO demoapp_app;
GRANT CONNECT ON DATABASE devdb TO demoapp_migrate;

GRANT USAGE         ON SCHEMA public TO demoapp_app;
GRANT USAGE, CREATE ON SCHEMA public TO demoapp_migrate;

-- When demoapp_migrate creates a table/sequence, demoapp_app gets DML rights automatically.
ALTER DEFAULT PRIVILEGES FOR ROLE demoapp_migrate IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES    TO demoapp_app;
ALTER DEFAULT PRIVILEGES FOR ROLE demoapp_migrate IN SCHEMA public
    GRANT USAGE, SELECT                  ON SEQUENCES TO demoapp_app;
ALTER DEFAULT PRIVILEGES FOR ROLE demoapp_migrate IN SCHEMA public
    GRANT ALL PRIVILEGES                  ON TABLES    TO demoapp_migrate;
ALTER DEFAULT PRIVILEGES FOR ROLE demoapp_migrate IN SCHEMA public
    GRANT ALL PRIVILEGES                  ON SEQUENCES TO demoapp_migrate;
