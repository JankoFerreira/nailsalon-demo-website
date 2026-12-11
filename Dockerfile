# Aurelia booking system: website + admin dashboard + API in one container.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# DEMO_MODE=true: every visitor gets a private sandbox in their browser (for showing prospects).
# DEMO_MODE=false (default): real bookings stored in the server database.
ARG DEMO_MODE=false
RUN if [ "$DEMO_MODE" = "true" ]; then npm run build:demo; else npm run build:live; fi && npm run build:server

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/aurelia.db STATIC_DIR=/app/dist
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
COPY package.json ./
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "dist-server/index.mjs"]
