#!/bin/sh
set -eu

echo "Applying Prisma schema to PostgreSQL..."
npx prisma db push --skip-generate

echo "Seeding networks, plans, and demo accounts..."
npx ts-node --transpile-only prisma/seed.ts

echo "Starting SaniPay API..."
exec node dist/main.js
