# SatisfeedSchools Docker

## Requirements

- Docker Desktop
- Node.js and npm
- A valid root `.env` file

## Run locally with Docker

Start Docker Desktop and set `SERVER_NAME=localhost` in the root `.env` file. 
From the repository root, run:

```bash
cd docker
npm run build-local
docker compose up -d
```

Open [http://localhost](http://localhost). 

To limit access to your computer, use `"127.0.0.1:80:80"` 
as the only frontend port mapping in `docker/compose.yaml`.

## Firebase key for Manage Admins

Manage Admins needs a private Firebase key so the backend can check accounts and update admin access. 
Save the approved key as `serviceaccountkey.json` in the **repository root**.

In `docker/compose.yaml`, update the existing `backend` block:
Add `GOOGLE_APPLICATION_CREDENTIALS` under `environment` and the read-only key mount under `volumes`

```yaml
  backend:
    image: satisfeed-schools:latest
    env_file:
      - ../.env
    environment:
      GOOGLE_APPLICATION_CREDENTIALS: /run/secrets/firebase-service-account.json
    expose:
      - "3000"
    volumes:
      - schools-data:/app/public/data
      - ../serviceaccountkey.json:/run/secrets/firebase-service-account.json:ro
```

## Refresh the map data

If you updated the map JSON, run these commands from `docker/` with only the backend required to be running. 
The frontend can be stopped.

```bash
docker compose cp ../public/data/schools.json backend:/app/public/data/schools.json
docker compose cp ../public/data/libraries.json backend:/app/public/data/libraries.json
docker compose cp ../public/data/pantries.json backend:/app/public/data/pantries.json
docker compose restart backend
```

## Certbot/HTTPS

1. Set your domain in the root `.env`:

```text
SERVER_NAME=domain.com
```

2. From `docker/`, load the environment variable and create the certificate folder:

```bash
source ../.env
mkdir -p certbot/conf
docker compose stop frontend
```

3. Request the certificate and check:

```bash
MSYS_NO_PATHCONV=1 docker run --rm -it -p 80:80 \
  --mount "type=bind,source=$(pwd)/certbot/conf,target=/etc/letsencrypt" \
  certbot/certbot certonly \
  --standalone \
  --email YOUR_EMAIL_ADDRESS \
  --agree-tos \
  -d "$SERVER_NAME"

ls certbot/conf/live/"$SERVER_NAME"
ls certbot/conf/archive/"$SERVER_NAME"
```

4. Build and start the application:

```bash
npm run build
npm run start
```

## Renew the certificate

From `docker/`, run:

```bash
source ../.env
docker run --rm -it -p 80:80 \
  -v "$(pwd)/certbot/conf:/etc/letsencrypt" \
  certbot/certbot renew
```\