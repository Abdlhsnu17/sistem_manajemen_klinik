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
RUN npm ci --omit=dev --workspace @sistem-klinik/backend --include-workspace-root && npm cache clean --force

COPY --from=build /app/apps/backend/dist apps/backend/dist
COPY apps/backend/src/data apps/backend/dist/data
COPY packages packages
RUN mkdir -p apps/backend/uploads

EXPOSE 4004

CMD ["npm", "start", "--workspace", "@sistem-klinik/backend"]
