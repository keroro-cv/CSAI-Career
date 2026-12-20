import activities from '../public/activities.json' with { type: 'json' };

export function loadCatalog(db, items = activities) {
    db.exec('BEGIN IMMEDIATE');
    try {
        db.exec(`
            CREATE TABLE IF NOT EXISTS activities (
                id INTEGER PRIMARY KEY,
                title TEXT, org TEXT, field TEXT, kind TEXT, deadline TEXT,
                details TEXT, active INTEGER NOT NULL DEFAULT 0
            );
            UPDATE activities SET active = 0;
        `);
        saveActivities(db, items);
        createRecords(db);
        const keys = db.prepare('PRAGMA foreign_key_list(records)').all();
        if (!keys.some(key => key.table === 'activities')) migrateRecords(db);
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}

function migrateRecords(db) {
    // 이전 버전에서만 사용한 공고 번호도 보존한다.
    db.exec(`
        INSERT OR IGNORE INTO activities(id) SELECT activity FROM records;
        ALTER TABLE records RENAME TO old_records;
    `);
    createRecords(db);
    db.exec(`
        INSERT INTO records SELECT id,user_id,activity,status FROM old_records;
        DROP TABLE old_records;
    `);
}

function createRecords(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id),
            activity INTEGER NOT NULL REFERENCES activities(id),
            status TEXT NOT NULL DEFAULT '관심'
                CHECK(status IN ('관심','준비 중','지원 완료','합격','불합격')),
            UNIQUE(user_id,activity)
        );
    `);
}

function saveActivities(db, items) {
    if (!items.length) throw new Error('공고 목록이 비어 있습니다.');
    const save = db.prepare(`
        INSERT INTO activities (id,title,org,field,kind,deadline,details,active)
        VALUES (?,?,?,?,?,?,?,1)
        ON CONFLICT(id) DO UPDATE SET title=excluded.title, org=excluded.org,
            field=excluded.field, kind=excluded.kind, deadline=excluded.deadline,
            details=excluded.details, active=1
    `);
    const ids = new Set();
    for (const item of items) {
        const { id, title, org, field, kind, deadline, ...details } = item;
        if (!Number.isSafeInteger(id) || ids.has(id)) throw new Error('공고 번호 오류');
        ids.add(id);
        save.run(id, title, org, field, kind, deadline, JSON.stringify(details));
    }
}
