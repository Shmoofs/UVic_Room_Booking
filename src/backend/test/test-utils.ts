import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const BACKEND_ROOT = path.resolve(__dirname, '..');

const getWorkerDbFilename = () => {
  const workerId = process.env.JEST_WORKER_ID ?? '1';
  return `test-${workerId}.db`;
};

export const TEST_DATABASE_URL = `file:./${getWorkerDbFilename()}`;

export const ensureTestEnv = () => {
  process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';
  process.env.DATABASE_URL = TEST_DATABASE_URL;
};

export const prepareTestDatabase = () => {
  const dbPath = path.join(BACKEND_ROOT, getWorkerDbFilename());
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }

  execSync('npx prisma migrate deploy --schema prisma/schema.prisma', {
    cwd: BACKEND_ROOT,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
};

export const cleanupTestDatabase = () => {
  const dbPath = path.join(BACKEND_ROOT, getWorkerDbFilename());
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }
};

