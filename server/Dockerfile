FROM oven/bun:1-alpine

WORKDIR /app

# Copy root workspace configuration and core package
COPY package.json bun.lock tsconfig.json ./
COPY core/package.json ./core/
COPY server/package.json ./server/
COPY client/package.json ./client/

# Install dependencies for all workspaces
RUN bun install

# Copy source code
COPY core/ ./core/
COPY server/ ./server/

WORKDIR /app/server

# Expose port
EXPOSE 3002

# Generate Prisma client, apply migrations and start dev server
CMD ["sh", "-c", "bunx prisma generate && bunx prisma migrate deploy && bun --env-file=.env --watch src/index.ts"]
