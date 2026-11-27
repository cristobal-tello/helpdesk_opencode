.PHONY: up dev down logs seed db test test-e2e clean env

# Compose project name; must match the `name:` in docker-compose.yml. Override it
# (make up PROJECT=helpdesk2) to run a second copy of this project.
PROJECT ?= helpdesk_opencode

# Create .env.docker from the example on first run so a fresh clone works.
env:
	@test -f .env.docker || (cp .env.docker.example .env.docker && echo "Created .env.docker from .env.docker.example")

# Always rebuild: a changed Dockerfile or bun.lock can never leave a stale image.
up: env
	docker compose --env-file .env.docker -p $(PROJECT) up --build

# Kept as an alias for the name used in older docs/README.
dev: up

down: env
	docker compose --env-file .env.docker -p $(PROJECT) down

logs: env
	docker compose --env-file .env.docker -p $(PROJECT) logs -f

seed: env
	docker compose --env-file .env.docker -p $(PROJECT) exec server bun prisma/seed.ts

# The database is not published on the host (so it cannot clash with another
# project's Postgres); use this for psql instead of a local client.
db: env
	docker compose --env-file .env.docker -p $(PROJECT) exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

# Vitest component tests (client). Nothing else needs to be running.
test: env
	docker compose --env-file .env.docker -p $(PROJECT) --profile test run --rm --build test-client

# Playwright E2E: builds the app, starts the stack, runs the suite and stops it.
test-e2e: env
	docker compose --env-file .env.docker -p $(PROJECT) --profile e2e up --build --abort-on-container-exit --exit-code-from e2e

clean: env
	docker compose --env-file .env.docker -p $(PROJECT) down -v
