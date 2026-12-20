import express from 'express';
import { openDb } from './db.js';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createAccessToken, authMiddleware } from './auth.js';

const app = express();

const port = Number(process.env.PORT || 3000);
export const db = openDb();

const keyPath = fileURLToPath(new URL('../data/jwt-secret.txt', import.meta.url));

let secret = process.env.JWT_SECRET;

if (!secret) {
    mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
    try {
        secret = readFileSync(keyPath, 'utf8').trim();
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;

        secret = randomBytes(48).toString('hex');
        writeFileSync(keyPath, secret, { mode: 0o600, flag: 'wx' });
    }
}
if (secret.length < 32) {
    throw new Error('JWT_SECRET은 32자 이상이어야 합니다.');
}

const requireAuth = authMiddleware(db, secret);

app.use(express.json());

app.use(express.static('public'));

app.post('/api/signup', (req, res) => {
    const { username, password } = req.body ?? {};

    if (
        typeof username !== 'string' ||
        !/^[a-zA-Z0-9]{3,20}$/.test(username) ||
        typeof password !== 'string' ||
        password.length < 8 ||
        password.length > 80
    ) {
        return res
            .status(400)
            .json({ message: '아이디는 영문 및 숫자 3~20자, 비밀번호는 8~80자로 입력해주세요.' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
        return res.status(409).json({ message: '이미 사용중인 아이디입니다.' });
    }

    const salt = randomBytes(16).toString('hex');
    const passwordHash = scryptSync(password, salt, 64).toString('hex');
    const storedPassword = `${salt}:${passwordHash}`;

    try {
        const result = db
            .prepare(
                `
            INSERT INTO users (username, password_hash)
            VALUES (?, ?)
        `
            )
            .run(username, storedPassword);

        const user = { id: Number(result.lastInsertRowid), username };
        const accessToken = createAccessToken(user, secret);

        return res.status(201).json({
            message: '회원가입이 완료되었습니다.',
            accessToken,
            user
        });
    } catch (error) {
        console.error('회원가입 오류:', error);

        return res.status(500).json({ message: '회원가입 중 오류가 발생했습니다.' });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body ?? {};

    if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        username.length > 20 ||
        password.length > 80
    ) {
        return res.status(400).json({ message: '아이디와 비밀번호를 확인해주세요.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
        return res.status(401).json({ message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
    }
    try {
        const [salt, savedHash] = user.password_hash.split(':');
        if (!salt || !savedHash) {
            throw new Error('비밀번호 저장 형식 오류');
        }

        const inputHash = scryptSync(password, salt, 64);
        const storedHash = Buffer.from(savedHash, 'hex');

        const isMatch = inputHash.length === storedHash.length && timingSafeEqual(inputHash, storedHash);
        if (!isMatch) {
            return res.status(401).json({ message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
        }

        const accessToken = createAccessToken(user, secret);

        return res.json({
            message: '아이디와 비밀번호가 확인되었습니다.',
            accessToken,
            user: { id: user.id, username: user.username }
        });
    } catch (error) {
        console.error('로그인 오류:', error);
        return res.status(500).json({ message: '로그인 처리 중 오류가 발생했습니다.' });
    }
});

app.use('/api/portfolio', requireAuth);

app.get('/api/portfolio', (req, res) => {
    const projects = db
        .prepare(
            'SELECT id,title,role,skills,result,link FROM projects WHERE user_id = ? ORDER BY id DESC'
        )
        .all(req.user.id);
    res.json(projects);
});

function saveProject(req, res) {
    const user = req.user.id;
    const { title, role, skills = '', result = '', link = '' } = req.body || {};
    for (const value of [title, role, skills, result, link]) {
        if (typeof value !== 'string') {
            return res.status(400).json({ message: '입력값을 확인해 주세요.' });
        }
    }
    if (
        !title.trim() ||
        !role.trim() ||
        title.length > 80 ||
        role.length > 300 ||
        skills.length > 150 ||
        result.length > 1500 ||
        link.length > 1000
    ) {
        return res.status(400).json({ message: '필수 항목과 입력 길이를 확인해 주세요.' });
    }
    if (link.trim() && (!URL.canParse(link) || new URL(link).protocol !== 'https:')) {
        return res.status(400).json({ message: 'https로 시작하는 링크를 입력해 주세요.' });
    }
    const values = [title.trim(), role.trim(), skills.trim(), result.trim(), link.trim(), user];
    if (req.params.id) {
        const saved = db
            .prepare(
                'UPDATE OR IGNORE projects SET title=?, role=?, skills=?, result=?, link=? WHERE user_id=? AND id=?'
            )
            .run(...values, req.params.id);
        if (saved.changes) return res.json({ message: '수정했습니다.' });
        const mine = db
            .prepare('SELECT id FROM projects WHERE user_id=? AND id=?')
            .get(user, req.params.id);
        if (!mine) return res.status(404).json({ message: '내 프로젝트를 찾을 수 없습니다.' });
    } else {
        const saved = db
            .prepare(
                'INSERT INTO projects (title,role,skills,result,link,user_id) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id,title) DO NOTHING'
            )
            .run(...values);
        if (saved.changes) return res.status(201).json({ id: saved.lastInsertRowid });
    }
    res.status(409).json({ message: '같은 이름의 프로젝트가 있습니다. 제목을 구분해 주세요.' });
}

app.post('/api/portfolio', saveProject);
app.put('/api/portfolio/:id', saveProject);
app.delete('/api/portfolio/:id', (req, res) => {
    const result = db
        .prepare('DELETE FROM projects WHERE id=? AND user_id=?')
        .run(req.params.id, req.user.id);
    if (!result.changes) return res.status(404).json({ message: '내 프로젝트를 찾을 수 없습니다.' });
    res.json({ message: '삭제했습니다.' });
});

app.use('/api/records', requireAuth);

app.get('/api/records', (req, res) => {
    const records = db.prepare(`
        SELECT r.*, a.deadline, a.details FROM records r
        JOIN activities a ON r.activity=a.id
        WHERE r.user_id=? AND a.active=1
    `);
    const rows = records.all(req.user.id);
    const history = db.prepare(`
        SELECT status, datetime(created,'+9 hours') AS time
        FROM history WHERE record_id=? ORDER BY id
    `);
    for (const row of rows) {
        const dates = schedule(readActivity(row));
        row.nextSteps = allowedSteps(row.status, dates);
        row.history = history.all(row.id);
        delete row.details;
        delete row.deadline;
    }
    res.json(rows);
});

function readActivity({ details, ...item }) {
    return { ...item, ...JSON.parse(details) };
}

function findActivity(id) {
    if (!Number.isSafeInteger(id)) return null;
    const row = db.prepare('SELECT * FROM activities WHERE id=? AND active=1').get(id);
    if (row) return readActivity(row);
}

function schedule(item) {
    if (!item.deadline) return { days: null, closed: false, upcoming: false };
    const now = Date.now();
    const today = new Date(now + 9 * 3600000).toISOString().slice(0, 10);
    const days = (Date.parse(item.deadline) - Date.parse(today)) / 86400000;
    let closed = days < 0;
    if (item.time) {
        const end = item.deadline + 'T' + item.time + ':00+09:00';
        closed = now >= Date.parse(end);
    }
    let upcoming = false;
    if (item.start) {
        const offset = item.offset || '+09:00';
        upcoming = now < Date.parse(item.start + 'T00:00:00' + offset);
    }
    return { days, closed, upcoming };
}

app.get('/api/activities', requireAuth, (req, res) => {
    const activities = db
        .prepare('SELECT * FROM activities WHERE active=1 ORDER BY id')
        .all()
        .map(readActivity);
    res.json(activities.map(item => ({ ...item, ...schedule(item) })));
});

app.post('/api/records', (req, res) => {
    const activity = req.body?.activity;
    const item = findActivity(activity);
    if (!item) {
        return res.status(400).json({ message: '활동을 확인해주세요.' });
    }
    if (schedule(item).closed) return res.status(409).json({ message: '모집이 마감되었습니다.' });
    const result = db
        .prepare(
            `
        INSERT INTO records (user_id, activity) VALUES (?, ?)
        ON CONFLICT(user_id, activity) DO NOTHING
    `
        )
        .run(req.user.id, activity);
    if (!result.changes) return res.status(409).json({ message: '이미 저장한 활동입니다.' });
    res.status(201).json({ id: result.lastInsertRowid });
});

function allowedSteps(status, dates) {
    if (status === '지원 완료') return ['합격', '불합격'];
    if (dates.closed) return [];
    if (status === '관심') return ['준비 중'];
    if (status === '준비 중' && !dates.upcoming) return ['지원 완료'];
    return [];
}

app.patch('/api/records/:id', (req, res) => {
    const row = db
        .prepare('SELECT activity, status FROM records WHERE id = ? AND user_id = ?')
        .get(req.params.id, req.user.id);
    if (!row) return res.status(404).json({ message: '내 기록을 찾을 수 없습니다.' });
    const status = req.body?.status;
    const item = findActivity(row.activity);
    if (!item) return res.status(404).json({ message: '활동을 찾을 수 없습니다.' });
    const dates = schedule(item);
    if (!allowedSteps(row.status, dates).includes(status)) {
        let message = '현재 단계에서는 변경할 수 없습니다.';
        if (dates.upcoming && status === '지원 완료')
            message = '접수 시작 전에는 준비 중까지만 기록할 수 있습니다.';
        if (dates.closed && row.status !== '지원 완료')
            message = '마감 후에는 결과만 기록할 수 있습니다.';
        return res.status(409).json({ message });
    }
    const result = db
        .prepare('UPDATE records SET status = ? WHERE id = ? AND user_id = ? AND status = ?')
        .run(status, req.params.id, req.user.id, row.status);
    if (!result.changes) return res.status(409).json({ message: '기록이 변경되었습니다.' });
    res.json({ status });
});

app.delete('/api/records/:id', (req, res) => {
    const result = db
        .prepare(
            'DELETE FROM records WHERE id = ? AND user_id = ? AND activity IN (SELECT id FROM activities WHERE active=1)'
        )
        .run(req.params.id, req.user.id);
    if (!result.changes) return res.status(404).json({ message: '내 기록을 찾을 수 없습니다.' });
    res.json({ message: '삭제했습니다.' });
});

app.use((error, req, res, next) => {
    if (error.status === 400) return res.status(400).json({ message: '요청 형식이 올바르지 않습니다.' });
    if (error.status === 413) return res.status(413).json({ message: '요청이 너무 큽니다.' });
    console.error(error.message);
    res.status(500).json({ message: '처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' });
});

export const server = app.listen(port);
