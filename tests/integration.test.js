import test from 'node:test';
import assert from 'node:assert/strict';

process.env.PORT = '0';
process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-only-'.repeat(4);
const { server, db } = await import('../src/server.js');

import { after, beforeEach } from 'node:test';
import activities from '../public/activities.json' with { type: 'json' };
after(() => server.close());
beforeEach(t => {
    t.mock.method(Date, 'now', () => Date.parse('2026-12-18T14:59:59Z'));
});

async function api(method, path, token, body, expected) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: body ? JSON.stringify(body) : undefined
    });
    assert.equal(response.status, expected, method + ' ' + path);
    return response.json();
}

async function signup(username) {
    const result = await api('POST', 'signup', '', { username, password: 'testonly123' }, 201);
    return result.accessToken;
}

test('회원가입, 중복 아이디, 로그인 실패와 성공', async () => {
    const user = { username: 'student1', password: 'testonly123' };
    await api('GET', 'records', '', null, 401);
    await api('POST', 'signup', '', { username: 'a', password: 'short' }, 400);
    await signup(user.username);
    await api('POST', 'signup', '', user, 409);
    await api('POST', 'login', '', { ...user, password: 'wrongpass' }, 401);
    await api('POST', 'login', '', user, 200);
});

test('마감 직전까지 지원 가능하고 마감 후에는 결과만 입력 가능', async () => {
    const activity = 101;
    const end = Date.parse('2027-01-22T07:59:00+09:00');
    const clock = Date.now.mock;
    clock.mockImplementation(() => end - 1000);
    const a = await signup('early');
    const b = await signup('late');
    const c = await signup('newuser');
    const first = await api('POST', 'records', a, { activity }, 201);
    const last = await api('POST', 'records', b, { activity }, 201);
    const path = 'records/' + first.id;
    await api('PATCH', path, a, { status: '준비 중' }, 200);
    await api('PATCH', path, a, { status: '지원 완료' }, 200);
    await api('PATCH', 'records/' + last.id, b, { status: '준비 중' }, 200);
    const [pending] = await api('GET', 'records', b, null, 200);
    assert.deepEqual(pending.nextSteps, ['지원 완료']);
    clock.mockImplementation(() => end);
    const [closed] = await api('GET', 'records', b, null, 200);
    assert.deepEqual(closed.nextSteps, []);
    const [submitted] = await api('GET', 'records', a, null, 200);
    assert.deepEqual(submitted.nextSteps, ['합격', '불합격']);
    await api('POST', 'records', c, { activity }, 409);
    await api('PATCH', 'records/' + last.id, b, { status: '지원 완료' }, 409);
    await api('PATCH', path, a, { status: '불합격' }, 200);
    assert.equal((await api('GET', 'records', a, null, 200))[0].status, '불합격');
    await api('DELETE', 'records/' + last.id, b, null, 200);
});

test('중복 저장, 타인 접근, 단계 건너뛰기와 최종 상태 변경 차단', async () => {
    const a = await signup('owner');
    const b = await signup('other');
    await api('POST', 'records', a, { activity: 99 }, 400);
    const row = await api('POST', 'records', a, { activity: 101 }, 201);
    const path = 'records/' + row.id;
    await api('POST', 'records', a, { activity: 101 }, 409);
    await api('DELETE', path, b, null, 404);
    await api('PATCH', path, b, { status: '준비 중' }, 404);
    await api('PATCH', path, a, { status: '합격' }, 409);
    assert.deepEqual(await api('GET', 'records', b, null, 200), []);
    assert.deepEqual(
        (await api('GET', 'records', a, null, 200)).map(r => r.status),
        ['관심']
    );
    for (const status of ['준비 중', '지원 완료', '합격']) {
        await api('PATCH', path, a, { status }, 200);
    }
    await api('PATCH', path, a, { status: '불합격' }, 409);
    await api('DELETE', path, a, null, 200);
    assert.deepEqual(await api('GET', 'records', a, null, 200), []);
});

test('저장 실패 후 기존 기록 유지 및 재시도', async () => {
    const token = await signup('retry');
    await api('POST', 'records', token, { activity: 101 }, 201);
    const before = await api('GET', 'records', token, null, 200);
    db.exec(`
        CREATE TEMP TRIGGER fail_save BEFORE INSERT ON records
        BEGIN SELECT RAISE(ABORT, '테스트용 저장 실패'); END;
    `);
    try {
        const result = await api('POST', 'records', token, { activity: 102 }, 500);
        assert.match(result.message, /오류/);
    } finally {
        db.exec('DROP TRIGGER fail_save');
    }
    assert.deepEqual(await api('GET', 'records', token, null, 200), before);
    await api('POST', 'records', token, { activity: 102 }, 201);
});

test('이전 공고 번호와 마감 공고 차단, 접수 예정 건은 준비까지만 허용', async () => {
    const token = await signup('future');
    await api('POST', 'records', token, { activity: 1 }, 400);
    await api('POST', 'records', token, { activity: 107 }, 409);
    const row = await api('POST', 'records', token, { activity: 104 }, 201);
    const path = 'records/' + row.id;
    await api('PATCH', path, token, { status: '준비 중' }, 200);
    await api('PATCH', path, token, { status: '지원 완료' }, 409);
    const saved = await api('GET', 'records', token, null, 200);
    assert.equal(saved[0].status, '준비 중');
});

test('공고 ID와 출처, 마감일 확인', () => {
    const ids = new Set();
    for (const item of activities) {
        assert.ok(item.id > 6 && !ids.has(item.id));
        ids.add(item.id);
        assert.ok(item.url.startsWith('https://'));
        if (item.deadline !== null) assert.ok(Number.isFinite(Date.parse(item.deadline)));
    }
});

test('미국 태평양 시간 기준 접수 시작일 확인', async () => {
    const start = Date.parse('2027-02-08T17:00:00+09:00');
    Date.now.mock.mockImplementation(() => start - 1000);
    const user = await signup('localtime');
    const before = await api('GET', 'activities', user, null, 200);
    assert.equal(before.find(item => item.id === 104).upcoming, true);
    Date.now.mock.mockImplementation(() => start);
    const after = await api('GET', 'activities', user, null, 200);
    assert.equal(after.find(item => item.id === 104).upcoming, false);
});

test('내 프로젝트만 조회, 수정, 삭제 가능', async () => {
    const a = await signup('author1');
    const b = await signup('author2');
    const project = {
        title: '프로젝트',
        role: '개발',
        skills: 'SQL',
        result: '완료',
        link: 'https://example.org'
    };
    await api('GET', 'portfolio', '', null, 401);
    const row = await api('POST', 'portfolio', a, project, 201);
    const path = 'portfolio/' + row.id;
    await api('POST', 'portfolio', a, project, 409);
    assert.deepEqual(await api('GET', 'portfolio', b, null, 200), []);
    await api('PUT', path, b, project, 404);
    await api('DELETE', path, b, null, 404);
    assert.deepEqual(await api('GET', 'portfolio', a, null, 200), [{ id: row.id, ...project }]);
    await api('PUT', path, a, { ...project, role: '서버 개발' }, 200);
    assert.equal((await api('GET', 'portfolio', a, null, 200))[0].role, '서버 개발');
    await api('DELETE', path, a, null, 200);
    assert.deepEqual(await api('GET', 'portfolio', a, null, 200), []);
});

test('빈 제목과 잘못된 링크 거절', async () => {
    const token = await signup('author3');
    await api('POST', 'portfolio', token, { title: ' ', role: '개발' }, 400);
    await api('POST', 'portfolio', token, { title: '웹', role: '개발', link: 'file:///example' }, 400);
    assert.deepEqual(await api('GET', 'portfolio', token, null, 200), []);
});

test('고정 마감일이 없는 공고에서도 개인 기록 저장 가능', async () => {
    const token = await signup('rolling');
    const items = await api('GET', 'activities', token, null, 200);
    const item = items.find(entry => entry.deadline === null);
    assert.equal(item.days, null);
    assert.equal(item.closed, false);
    await api('POST', 'records', token, { activity: item.id }, 201);
});

test('공고 500건의 중복과 신규 공고 마감일 확인', () => {
    assert.equal(activities.length, 500);
    assert.equal(new Set(activities.map(item => item.url)).size, 500);
    assert.equal(new Set(activities.map(item => item.org + '/' + item.title)).size, 500);
    for (const item of activities) {
        if (item.id > 160 && item.deadline) assert.ok(item.deadline > '2026-12-20');
    }
});

test('다른 회원의 상태 변경과 단계 건너뛰기는 이력에 남지 않는다', async () => {
    const a = await signup('owner10');
    const b = await signup('other10');
    const saved = await api('POST', 'records', a, { activity: 101 }, 201);
    const path = 'records/' + saved.id;
    await api('PATCH', path, b, { status: '준비 중' }, 404);
    await api('PATCH', path, a, { status: '합격' }, 409);
    await api('PATCH', path, a, { status: '준비 중' }, 200);
    assert.deepEqual(await api('GET', 'records', b, null, 200), []);
    const [row] = await api('GET', 'records', a, null, 200);
    assert.deepEqual(
        row.history.map(entry => entry.status),
        ['관심', '준비 중']
    );
});
