# Enterprise Production Deployment Guide

The Campus Management System ERP (v1.0.0) is designed to be fully containerized, utilizing Docker and Docker Compose for orchestrated, predictable, and scalable deployments.

## Prerequisites
- A Linux server (Ubuntu 22.04 LTS recommended)
- Docker & Docker Compose installed
- A domain name pointing to your server's IP address (e.g., `erp.yourschool.com`)
- An external SSL reverse proxy or load balancer (e.g., Cloudflare, AWS ALB, Nginx Proxy Manager)

---

## 1. Environment Configuration

1. Clone the repository to your production server.
2. Navigate to the project root.
3. Copy the production environment example:
   ```bash
   cp backend/.env.production.example backend/.env
   ```
4. Edit `backend/.env` with strong, random secrets for `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `DB_PASSWORD`. 
   > **Never commit your `.env` file to version control.**

---

## 2. Docker Services Overview

Our `docker-compose.prod.yml` defines the following highly-available services:
- **db**: `postgres:17-alpine` (Persistent volumes for `/var/lib/postgresql/data`)
- **redis**: `redis:7-alpine` (For rate limiting, caching, and background jobs)
- **backend**: The Node.js Express API.
- **frontend**: The React application served via `nginx:alpine` (reverse proxies API requests).

---

## 3. Deployment Steps

### Step 1: Build and Initialize
From the project root, run the following command to build the optimized production images:
```bash
docker-compose -f docker-compose.prod.yml build
```

### Step 2: Start the Stack
Start the database and redis containers first:
```bash
docker-compose -f docker-compose.prod.yml up -d db redis
```
Wait a few seconds for PostgreSQL to initialize.

Start the application services:
```bash
docker-compose -f docker-compose.prod.yml up -d backend frontend
```

### Step 3: Run Database Migrations and Seed
To set up the production database schema and load the default Super Admin user:
```bash
docker exec -it campus_backend_prod npx prisma migrate deploy
docker exec -it campus_backend_prod npx prisma db seed
```

---

## 4. Reverse Proxy & SSL (External)

By default, the `frontend` container exposes port **80**. 
We recommend placing an external SSL terminator (like Cloudflare or an AWS ALB) in front of your server's port 80. 
The internal Nginx instance is pre-configured to trust forwarded headers (e.g., `X-Forwarded-For`).

---

## 5. Monitoring & Troubleshooting

### Viewing Logs
The backend uses Winston structured JSON logging. Logs are persisted inside the container at `/app/logs/`.
To view real-time standard output logs:
```bash
docker logs -f campus_backend_prod
```

### Health Checks
The API exposes the following endpoints to verify health (useful for orchestration tools like Kubernetes or Docker Swarm):
- `GET /api/v1/health`
- `GET /api/v1/live`
- `GET /api/v1/ready`

### Common Issues
**"Redis connection failed"**
Ensure that the `REDIS_URL` in `.env` is set to `redis://redis:6379` (referencing the Docker service name, not localhost).

**"Prisma Migration Failed"**
Ensure the PostgreSQL container is fully initialized before running `migrate deploy`. Check `docker logs campus_db_prod`.
