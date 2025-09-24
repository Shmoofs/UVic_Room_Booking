#!/bin/sh
set -e

# Ensure Prisma client is present
npx prisma generate

# Run migrations (creates the SQLite DB file on first run)
npx prisma migrate deploy

node dist/main.js