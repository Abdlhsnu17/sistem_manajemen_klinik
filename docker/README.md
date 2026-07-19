# Infrastructure

Docker infrastructure lives in this directory. Use `docker/compose.yml` from the repository root.

Production layout:

- `docker/compose.yml` for the full stack
- `docker/backend.Dockerfile` for the API image
- `docker/frontend.Dockerfile` for the web image
- `docker/Dockerfile` as the default backend image for Railway
- `docker/compose.override.yml` for local development overrides
- Docker phpMyAdmin is available on `http://localhost:8082` by default.

Run the production-like stack from the repository root:

```bash
docker compose -f docker/compose.yml up --build
```

Run with the development overrides:

```bash
docker compose -f docker/compose.yml -f docker/compose.override.yml up --build
```

The MySQL service only persists `mysql_data`. Schema creation and default-user
bootstrap run from the backend startup path so the Docker database stays aligned
with the active TypeScript SQL adapter.

The backend container and phpMyAdmin both use the same MySQL container through
the Compose service name `mysql`. The MySQL container is also exposed to the
host on port `3307` by default, so external database tools can connect to
`127.0.0.1:3307` and see the same data used by Docker backend.
