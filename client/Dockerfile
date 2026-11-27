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

# Run as the non-root `bun` user (uid/gid 1000) so Vite's cache and the generated
# files in the bind mounts stay owned by the host user, not root.
USER bun

# `--frozen-lockfile` fails the build if bun.lock is out of sync instead of
# silently resolving and writing a different lockfile inside the image.
RUN bun install --frozen-lockfile

COPY --chown=bun:bun core/ ./core/
COPY --chown=bun:bun client/ ./client/

WORKDIR /app/client

EXPOSE 5174

# Dev server; `host: true` in vite.config.ts makes it reachable from the host.
CMD ["bun", "run", "dev"]
