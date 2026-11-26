.PHONY: up dev down logs seed clean env

# Create .env.docker from the example on first run so a fresh clone works.
env:
	@test -f .env.docker || (cp .env.docker.example .env.docker && echo "Created .env.docker from .env.docker.example")

up: env
	docker compose --env-file .env.docker up

dev: env
	docker compose --env-file .env.docker up --build

down: env
	docker compose --env-file .env.docker down

logs: env
	docker compose --env-file .env.docker logs -f

seed: env
	docker compose --env-file .env.docker exec server bun prisma/seed.ts

clean: env
	docker compose --env-file .env.docker down -v
