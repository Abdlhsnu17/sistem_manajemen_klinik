# Infrastructure

Docker infrastructure lives in this directory. The root `docker-compose.yml` remains as a compatibility entrypoint while the monorepo migration is in progress.

Production layout:

- `docker/compose.yml` for the full stack
- `packages/database/schema/` for schema and seed entrypoints
- `apps/backend/Dockerfile` for the API image
- `apps/frontend/Dockerfile` for the web image
