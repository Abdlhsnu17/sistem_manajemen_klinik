FROM node:20-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/backend/package.json packages/backend/package.json
COPY packages/frontend/package.json packages/frontend/package.json
RUN npm ci --workspace @sistem-klinik/backend --include-workspace-root

FROM dependencies AS build

COPY packages/backend/tsconfig.json packages/backend/tsconfig.json
COPY packages/backend/src packages/backend/src
RUN npm run build --workspace @sistem-klinik/backend

FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/backend/package.json packages/backend/package.json
COPY packages/frontend/package.json packages/frontend/package.json
RUN npm ci --omit=dev --workspace @sistem-klinik/backend --include-workspace-root && npm cache clean --force

COPY --from=build /app/packages/backend/dist packages/backend/dist
COPY packages/backend/src/data packages/backend/dist/data
COPY packages/db/schema.sql packages/db/schema.sql
RUN mkdir -p packages/backend/uploads

EXPOSE 4004

CMD ["npm", "start", "--workspace", "@sistem-klinik/backend"]
