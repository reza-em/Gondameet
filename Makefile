.PHONY: run build clean

run:
	CGO_ENABLED=1 go run ./cmd/server/

build:
	CGO_ENABLED=1 go build -o gondameet ./cmd/server/

clean:
	rm -f gondameet gondameet.db gondameet.db-wal gondameet.db-shm
