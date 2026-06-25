FROM node:20-alpine AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm install

FROM dependencies AS build

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY src/data ./dist/data
RUN mkdir -p uploads

EXPOSE 4004

CMD ["npm", "start"]
