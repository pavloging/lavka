# Образ вашего api. Бинарь собирается из ./cmd/api (его пишет команда в LAV-1).
FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/api ./cmd/api

FROM alpine:3.20
RUN adduser -D app
USER app
COPY --from=build /out/api /api
COPY migrations /migrations
EXPOSE 8081
ENTRYPOINT ["/api"]
