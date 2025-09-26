// lib/db.ts
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'db/database.sqlite');
const db = new Database(dbPath);

export default db;
