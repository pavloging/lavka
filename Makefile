# Команды проекта. Нужны Docker Desktop и Go.
.PHONY: up down mock accept test lint logs reset

up: ## магазин на вашем api и Postgres, http://localhost:8080
	docker compose up -d --build --wait web api postgres
	@echo "Магазин: http://localhost:8080"

down: ## остановить всё
	docker compose --profile mock --profile accept down

mock: ## магазин на заглушке по контракту, бэкенд не нужен
	API_UPSTREAM=mock:4010 docker compose --profile mock up -d --build web mock
	@echo "Магазин на заглушке: http://localhost:8080"

accept: up ## приёмка базы в браузере
	docker compose --profile accept run --rm accept

test: ## Go-тесты с гонками
	go test -race ./...

lint:
	gofmt -l . | (! grep .)
	go vet ./...
	golangci-lint run

logs:
	docker compose logs -f api

reset: ## снести базу и поднять заново (сид загрузится снова)
	docker compose down -v
	$(MAKE) up
