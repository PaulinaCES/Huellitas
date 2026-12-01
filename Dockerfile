# syntax=docker/dockerfile:1

# ---- Etapa 1: compilar la web (React + Vite) a estáticos ----
FROM node:24-slim AS web-build
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---- Etapa 2: imagen final: API Express que además sirve la web compilada ----
FROM node:24-slim AS runtime
WORKDIR /app/api
COPY api/package.json api/package-lock.json ./
RUN npm ci
COPY api/ ./
COPY --from=web-build /app/web/dist /app/web/dist

# NODE_ENV se define DESPUÉS de "npm ci" a propósito: con NODE_ENV=production npm
# omitiría las devDependencies, y "tsx" (que usa "npm start") es una de ellas.
ENV NODE_ENV=production

# La base SQLite se crea en runtime aquí: monta un volumen persistente en /app/api/data
VOLUME /app/api/data
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "run", "start"]
