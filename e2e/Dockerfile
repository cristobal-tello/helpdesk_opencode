# Playwright needs a glibc-based image and the browser OS dependencies, so this
# one is Debian (not the Alpine images used by the app).
FROM oven/bun:1.4.5-debian

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

WORKDIR /app

# WORKDIR creates /app as root; hand it to the unprivileged user before installing.
RUN chown bun:bun /app

# Workspace manifests first, so dependency installation is cached.
COPY --chown=bun:bun package.json bun.lock tsconfig.json playwright.config.ts ./
COPY --chown=bun:bun core/package.json ./core/
COPY --chown=bun:bun server/package.json ./server/
COPY --chown=bun:bun client/package.json ./client/

USER bun
RUN bun install --frozen-lockfile

# Installing the browser's OS dependencies needs root; the browser itself is kept
# outside the bun user's home so it survives the USER switch.
USER root
RUN bunx playwright install --with-deps chromium \
    && chmod -R 755 /ms-playwright

USER bun

COPY --chown=bun:bun core/ ./core/
COPY --chown=bun:bun server/ ./server/
COPY --chown=bun:bun client/src/lib ./client/src/lib
COPY --chown=bun:bun e2e/ ./e2e/

# The global setup script runs inside `server/` and imports the generated client.
RUN cd server && bunx prisma generate

CMD ["bunx", "playwright", "test"]
