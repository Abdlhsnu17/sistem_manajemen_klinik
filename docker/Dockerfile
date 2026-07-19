# Default deployment image (Railway): backend API.
# Docker Compose uses backend.Dockerfile and frontend.Dockerfile explicitly.
FROM node:20-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/utils/package.json packages/utils/package.json
RUN npm ci --workspace @sistem-klinik/backend --include-workspace-root

FROM dependencies AS build

COPY apps/backend/tsconfig.json apps/backend/tsconfig.json
COPY apps/backend/src apps/backend/src
COPY packages packages
RUN npm run build --workspace @sistem-klinik/config \
  && npm run build --workspace @sistem-klinik/types \
  && npm run build --workspace @sistem-klinik/utils \
  && npm run build --workspace @sistem-klinik/database
RUN npm run build --workspace @sistem-klinik/backend

FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/utils/package.json packages/utils/package.json
RUN npm ci --omit=dev --workspace @sistem-klinik/backend --include-workspace-root \
  && npm cache clean --force

COPY packages packages
COPY --from=build /app/apps/backend/dist apps/backend/dist
COPY --from=build /app/packages/config/dist packages/config/dist
COPY --from=build /app/packages/database/dist packages/database/dist
COPY --from=build /app/packages/types/dist packages/types/dist
COPY --from=build /app/packages/utils/dist packages/utils/dist
COPY apps/backend/src/data apps/backend/dist/data
RUN mkdir -p apps/backend/uploads

EXPOSE 4004

CMD ["npm", "start", "--workspace", "@sistem-klinik/backend"]
