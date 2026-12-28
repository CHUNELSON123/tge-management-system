# Build the TGE API together with its shared Prisma database package.
FROM node:24-bookworm-slim AS build

WORKDIR /app

# Install dependencies from lockfiles before copying source for better layer caching.
COPY database/package.json database/package-lock.json ./database/
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --prefix database
RUN npm ci --prefix server

COPY database ./database
COPY server ./server

# The server package's prebuild script generates and compiles the shared Prisma client.
RUN npm run build --prefix server

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

# Keep the sibling database package in place because server depends on file:../database.
COPY --from=build /app/database ./database
COPY --from=build /app/server ./server

EXPOSE 4000

# Apply committed database migrations before serving API traffic.
# If migration deployment fails, do not start the API.
CMD ["sh", "-c", "npm run db:migrate:deploy --prefix database && (cd server && npm exec -- tsx scripts/seed-roles.ts) && npm start --prefix server"]
