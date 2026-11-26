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
COPY client/ ./client/

WORKDIR /app/client

# Expose Vite dev server port
EXPOSE 5174

# Run client dev server (host is set in vite.config.ts for Docker access)
CMD ["bun", "run", "dev"]
