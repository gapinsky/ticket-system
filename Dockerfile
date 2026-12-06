# Stages: deps → build → migrate (Prisma CLI and seed) and runner (the application, the default).
FROM node:24.20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
# The Prisma CLI picks its engine by the installed OpenSSL.
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY . .
RUN npx prisma generate
# Placeholders: the build only needs the variables to exist, the real ones come at run time.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    BETTER_AUTH_SECRET="build-only-placeholder-never-used-at-run-time" \
    BETTER_AUTH_URL="https://localhost" \
    npm run build

# One-off job: the standalone output has no Prisma CLI.
FROM deps AS migrate
ENV NODE_ENV=production
COPY prisma ./prisma
COPY prisma.config.ts tsconfig.json ./
COPY lib/schemas/password.ts ./lib/schemas/
COPY server/modules/auth/password.ts ./server/modules/auth/
COPY scripts/migrate.sh ./scripts/
COPY --from=build /app/generated ./generated
USER node
CMD ["sh", "scripts/migrate.sh"]

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
