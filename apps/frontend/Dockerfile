FROM node:20-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/backend/package.json packages/backend/package.json
COPY packages/frontend/package.json packages/frontend/package.json
RUN npm ci --workspace @sistem-klinik/frontend --include-workspace-root

FROM dependencies AS build

ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

COPY packages/frontend packages/frontend
RUN npm run build --workspace @sistem-klinik/frontend

FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/backend/package.json packages/backend/package.json
COPY packages/frontend/package.json packages/frontend/package.json
RUN npm ci --omit=dev --workspace @sistem-klinik/frontend --include-workspace-root && npm cache clean --force

COPY --from=build /app/packages/frontend/.next packages/frontend/.next
COPY --from=build /app/packages/frontend/public packages/frontend/public
COPY --from=build /app/packages/frontend/next.config.mjs packages/frontend/next.config.mjs

EXPOSE 3000

CMD ["npm", "start", "--workspace", "@sistem-klinik/frontend"]
