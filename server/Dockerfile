# Pinned so the image is reproducible (the previous `1-alpine` floated to newer Bun).
FROM oven/bun:1.4.5-alpine

WORKDIR /app

# WORKDIR creates /app as root; hand it to the unprivileged user before installing.
RUN chown bun:bun /app

# Copy the workspace manifests first so dependency installation is cached
# independently of source changes.
COPY --chown=bun:bun package.json bun.lock tsconfig.json ./
COPY --chown=bun:bun core/package.json ./core/
COPY --chown=bun:bun server/package.json ./server/
COPY --chown=bun:bun client/package.json ./client/

# Everything below runs as the non-root `bun` user (uid/gid 1000), which matches
# the default Linux host user. Files written into bind mounts and named volumes
# therefore belong to the host user instead of root.
USER bun

# `--frozen-lockfile` fails the build if bun.lock is out of sync instead of
# silently resolving and writing a different lockfile inside the image.
RUN bun install --frozen-lockfile

COPY --chown=bun:bun core/ ./core/
COPY --chown=bun:bun server/ ./server/

# Generate at build time so the image is usable on its own. At runtime the
# generated client is regenerated inside a volume (see docker-compose.yml) so the
# Alpine/musl engine never overwrites the host's Debian engine.
RUN cd server && bunx prisma generate

WORKDIR /app/server

EXPOSE 3002

# No `--env-file`: Bun auto-loads `.env` from the working directory, and Compose
# already injects `.env.docker` through `env_file`. This keeps the container
# working even though `.env` is (correctly) not baked into the image.
CMD ["sh", "-c", "bunx prisma generate && bunx prisma migrate deploy && bun --watch src/index.ts"]
