import { loadCatalog } from './catalog.js';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dbPath = process.env.DB_PATH || fileURLToPath(new URL('../data/career.sqlite', import.meta.url));

export function openDb() {
    mkdirSync(dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);

    db.exec('PRAGMA foreign_keys = ON;');

    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id),
            title TEXT NOT NULL,
            role TEXT NOT NULL,
            skills TEXT NOT NULL,
            result TEXT NOT NULL,
            link TEXT NOT NULL,
            UNIQUE(user_id, title)
        );
    `);
    loadCatalog(db);
    db.exec(`
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY,
            record_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
            status TEXT NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS history_record ON history(record_id);
        CREATE TRIGGER IF NOT EXISTS saved AFTER INSERT ON records
        BEGIN
            INSERT INTO history(record_id,status) VALUES (NEW.id,NEW.status);
        END;
        CREATE TRIGGER IF NOT EXISTS changed AFTER UPDATE OF status ON records
        WHEN OLD.status <> NEW.status
        BEGIN
            INSERT INTO history(record_id,status) VALUES (NEW.id,NEW.status);
        END;
    `);
    return db;
}
