import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { loadCatalog } from '../src/catalog.js';
process.env.DB_PATH = ':memory:';
const { openDb } = await import('../src/db.js');

test('V9 기록 번호와 상태 보존, 이전 공고 숨김, 재시작 시 중복 방지', () => {
    const db = new DatabaseSync(':memory:');
    db.exec(`
        CREATE TABLE users(id INTEGER PRIMARY KEY);
        INSERT INTO users VALUES(1);
        CREATE TABLE records(id INTEGER PRIMARY KEY,user_id INTEGER,activity INTEGER,status TEXT);
        INSERT INTO records VALUES(7,1,101,'준비 중'),(8,1,1,'관심');
    `);
    loadCatalog(db);
    loadCatalog(db);
    assert.equal(db.prepare('SELECT count(*) AS n FROM activities WHERE active=1').get().n, 500);
    assert.equal(db.prepare('SELECT status FROM records WHERE id=7').get().status, '준비 중');
    assert.equal(db.prepare('SELECT active FROM activities WHERE id=1').get().active, 0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM records').get().n, 2);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    db.close();
});

test('중복 공고 번호 발견 시 이전 목록 복원', () => {
    const db = openDb();
    const row = { id: 101, title: '변경', org: '', field: '', kind: '', deadline: null };
    const before = db.prepare('SELECT title FROM activities WHERE id=101').get();
    assert.throws(() => loadCatalog(db, [row, row]), /번호 오류/);
    assert.deepEqual(db.prepare('SELECT title FROM activities WHERE id=101').get(), before);
    assert.equal(db.prepare('SELECT count(*) AS n FROM activities WHERE active=1').get().n, 500);
    db.close();
});

test('이력 저장 실패 시 상태 유지, 재시도 및 삭제 연동', () => {
    const db = openDb();
    db.exec(`
        INSERT INTO users VALUES(1,'student','test');
        INSERT INTO records(user_id,activity) VALUES(1,101);
        CREATE TEMP TRIGGER fail BEFORE INSERT ON history
        BEGIN SELECT RAISE(ABORT,'이력 저장 실패'); END;
    `);
    const update = db.prepare("UPDATE records SET status='준비 중' WHERE id=1");
    assert.throws(() => update.run(), /이력 저장 실패/);
    assert.equal(db.prepare('SELECT status FROM records').get().status, '관심');
    const log = db.prepare('SELECT status FROM history ORDER BY id');
    assert.equal(log.all().length, 1);
    db.exec('DROP TRIGGER fail');
    update.run();
    assert.deepEqual(
        log.all().map(row => row.status),
        ['관심', '준비 중']
    );
    db.exec('DELETE FROM records WHERE id=1');
    assert.equal(log.all().length, 0);
    assert.throws(() => db.exec('INSERT INTO records(user_id,activity) VALUES(1,9999)'), /FOREIGN KEY/);
    db.close();
});
