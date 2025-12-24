# Docker Setup for TaskFlow

This guide explains how to run TaskFlow using Docker.

## Prerequisites

- Docker installed on your system
- Docker Compose installed (usually comes with Docker Desktop)

## Quick Start

### Using Docker Compose (Recommended)

1. **Build and start the container:**
   ```bash
   docker-compose up -d
   ```

2. **Access the application:**
   Open your browser and navigate to: `http://localhost:8080`

3. **Stop the container:**
   ```bash
   docker-compose down
   ```

### Using Docker directly

1. **Build the image:**
   ```bash
   docker build -t taskflow-app .
   ```

2. **Run the container:**
   ```bash
   docker run -d -p 8080:80 --name taskflow-app taskflow-app
   ```

3. **Access the application:**
   Open your browser and navigate to: `http://localhost:8080`

4. **Stop the container:**
   ```bash
   docker stop taskflow-app
   docker rm taskflow-app
   ```

## Port Configuration

By default, the application runs on port **8080**. To change the port, edit `docker-compose.yml`:

```yaml
ports:
  - "YOUR_PORT:80"  # Change YOUR_PORT to your desired port
```

## Development Mode

If you want to mount local files for live development (changes reflect immediately), uncomment the volume mounts in `docker-compose.yml`:

```yaml
volumes:
  - ./index.html:/usr/share/nginx/html/index.html
  - ./style.css:/usr/share/nginx/html/style.css
  - ./script.js:/usr/share/nginx/html/script.js
```

Then restart:
```bash
docker-compose down
docker-compose up -d
```

## Viewing Logs

```bash
docker-compose logs -f
```

## Rebuilding After Changes

If you make changes to the files and want to rebuild:

```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Notes

- The application uses browser LocalStorage, so data persists in your browser, not in the container
- The container runs nginx Alpine (lightweight Linux distribution)
- All static files are served from `/usr/share/nginx/html/`

