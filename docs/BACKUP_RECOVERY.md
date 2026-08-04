# Database Backup & Recovery Guide

This guide details the standard operating procedures for safeguarding the Campus Management System ERP data.

## 1. Automated Backups (Future Job Architecture)
The backend incorporates a `bullmq` queue named `backup` designed to execute automated logical dumps via `pg_dump`. 
Currently, backups should be executed manually or scheduled via a system cron job until the queue worker is fully active.

## 2. Manual Backup (Logical Dump)

To create a full logical backup of the PostgreSQL database inside the Docker container:

```bash
# Execute pg_dump inside the container
docker exec -t campus_db_prod pg_dump -U postgres -d campus_db -F c > backup_$(date +%Y%m%d).dump
```
> [!TIP]
> Ensure this `.dump` file is securely transferred to off-site storage (e.g., AWS S3, Google Cloud Storage) immediately after creation.

## 3. Restore Process

> [!CAUTION]
> Restoring a database will overwrite the existing data. Proceed with extreme caution and always take a snapshot before restoring.

To restore a `.dump` file to a fresh or existing database instance:

```bash
# 1. Stop backend services to prevent connections
docker-compose -f docker-compose.prod.yml stop backend

# 2. Drop the existing schema and recreate it (Optional but recommended for clean restore)
docker exec -it campus_db_prod psql -U postgres -d campus_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# 3. Restore the dump file
docker exec -i campus_db_prod pg_restore -U postgres -d campus_db -1 < backup_YYYYMMDD.dump

# 4. Restart backend services
docker-compose -f docker-compose.prod.yml start backend
```

## 4. Disaster Recovery Checklist

In the event of a catastrophic failure (e.g., hardware loss, severe corruption):
1. **Provision new infrastructure**: Ensure Docker and Docker Compose are installed.
2. **Clone the repository**: Pull the `v1.0.0` release code.
3. **Configure Environment Variables**: Restore the `.env` production secrets from a secure password manager.
4. **Initialize Containers**: Run `docker-compose -f docker-compose.prod.yml up -d db redis`. Wait for databases to initialize.
5. **Restore Data**: Follow the *Restore Process* above using the latest off-site backup.
6. **Start Application**: Run `docker-compose -f docker-compose.prod.yml up -d backend frontend`.
7. **Verify Operations**: Login via Super Admin to confirm data integrity.
