const login = document.querySelector('#login');
const home = document.querySelector('#home');
const list = document.querySelector('#list');
const message = document.querySelector('#message');

const nav = document.querySelector('nav');
const account = document.querySelector('#account');
const welcome = document.querySelector('#welcome');
const tabs = document.querySelectorAll('#tabs button');
const menus = nav.querySelectorAll('button');
const submit = document.querySelector('#submit');
let page = 0;

function switchTab(tab) {
    for (const button of tabs) button.classList.toggle('active', button === tab);
    submit.textContent = tab.textContent;
    submit.value = tab.value;
    login.elements.password.autocomplete = 'current-password';
    if (tab.value === 'signup') login.elements.password.autocomplete = 'new-password';
    message.textContent = '';
}
for (const tab of tabs) tab.onclick = () => switchTab(tab);
switchTab(tabs[0]);

function logout() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('username');
    rows = [];
    list.replaceChildren();
    clearProjects();

    home.hidden = nav.hidden = account.hidden = true;
    welcome.hidden = false;
    page = 0;
    document.querySelector('#keyword').value = '';
    login.reset();
    switchTab(tabs[0]);
    clearFilters();
}
document.querySelector('#logout').onclick = logout;

async function request(path, method = 'GET', body) {
    message.textContent = '';
    let response;
    try {
        response = await fetch('/api/' + path, {
            method,
            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + sessionStorage.token
            },
            body: JSON.stringify(body)
        });
    } catch {
        throw new Error('서버에 연결할 수 없습니다.');
    }
    if (!response.headers.get('content-type')?.includes('application/json'))
        throw new Error('서버 응답을 확인할 수 없습니다.');
    const data = await response.json();
    if (response.status === 401 && sessionStorage.token) logout();
    if (!response.ok) throw new Error(data.message);
    return data;
}

login.onsubmit = async event => {
    event.preventDefault();
    try {
        const user = {
            username: login.elements.username.value,
            password: login.elements.password.value
        };
        const result = await request(submit.value, 'POST', user);
        sessionStorage.token = result.accessToken;
        sessionStorage.username = result.user.username;
        login.reset();
        await showActivities();
    } catch (error) {
        message.textContent = error.message;
    }
};

function addButton(card, label, method, path, body) {
    const button = document.createElement('button');
    button.textContent = label;
    if (method === 'DELETE') button.className = 'light';
    button.onclick = async () => {
        if (method === 'DELETE' && !confirm('지원 기록과 변경 이력을 함께 삭제할까요?')) return;
        try {
            await request(path, method, body);
            await showActivities();
        } catch (error) {
            message.textContent = error.message;
        }
    };
    card.append(button);
}

const search = document.querySelector('#search');
const field = document.querySelector('#field');
const kind = document.querySelector('#kind');

const region = document.querySelector('#region');
const phase = document.querySelector('#phase');
const stateFilter = document.querySelector('#status');
let rows = [];
let activities = [];

const level = document.querySelector('#level');
const security = document.querySelector('#security');
const pages = document.querySelector('#pages');
const previous = document.querySelector('#previous');
const nextPage = document.querySelector('#next');
let current = 1;
const pageSize = 12;

security.onclick = () => {
    field.value = field.value === '정보보안' ? '' : '정보보안';
    renderList();
};

function movePage(step) {
    current += step;
    renderList(true);
    document.querySelector('#heading').scrollIntoView();
}
previous.onclick = () => movePage(-1);
nextPage.onclick = () => movePage(1);
level.onchange = () => renderList();

const student = document.querySelector('#student');
student.onclick = () => {
    student.ariaPressed = String(student.ariaPressed !== 'true');
    kind.value = '';
    renderList();
};

function clearFilters() {
    level.value = '';
    current = 1;
    student.ariaPressed = 'false';
    region.value = '';
    phase.value = '';
    search.value = '';
    field.value = '';
    kind.value = '';
    stateFilter.value = '';
}

function changePage(index) {
    page = index;
    clearFilters();
    message.textContent = '';
    drawPage();
    window.scrollTo(0, 0);
}

menus.forEach((button, index) => (button.onclick = () => changePage(index)));
document.querySelector('#quick button').onclick = () => changePage(3);
document.querySelector('#reset').onclick = () => {
    clearFilters();
    renderList();
};

function fillOptions(select, items, key) {
    const values = new Set();
    for (const item of items) values.add(item[key]);
    for (const value of values) select.add(new Option(value, value));
}

async function showActivities() {
    const token = sessionStorage.token;
    const items = await request('activities');
    const records = await request('records');
    if (token !== sessionStorage.token) return;

    activities = items.sort((a, b) => {
        if (a.closed && !b.closed) return 1;
        if (b.closed && !a.closed) return -1;
        if (!a.deadline && b.deadline) return 1;
        if (!b.deadline && a.deadline) return -1;
        return a.days - b.days;
    });
    if (field.options.length === 1) {
        fillOptions(field, items, 'field');
        fillOptions(kind, items, 'kind');
    }
    rows = records;
    welcome.hidden = true;
    home.hidden = nav.hidden = account.hidden = false;
    drawPage();
}

function drawPage() {
    const name = sessionStorage.username || '회원';
    document.querySelector('#name').textContent = name + '님';
    menus.forEach((button, index) => button.classList.toggle('active', page === index));
    document.querySelector('#guide').hidden = page !== 1;
    document.querySelector('#board').hidden = page !== 0 && page !== 2;
    document.querySelector('#portfolio').hidden = page !== 4;
    document.querySelector('#school').hidden = page !== 3;
    document.querySelector('#quick').hidden = page !== 0;
    if (page === 1) renderGuide();
    if (page === 4) loadProjects();
    stateFilter.hidden = page !== 2;
    const titles = [name + '님, 안녕하세요!', '직무 가이드', '내 지원 기록', '학교 정보', '포트폴리오'];
    const hints = [
        '관심 있는 활동을 저장하고 지원 단계를 기록해 보세요.',
        '직무별 기술과 포트폴리오 예시를 살펴보세요.',
        '저장한 활동의 진행 상황과 결과를 관리하세요.',
        '전북대 채용 공고와 연구실, 수강 정보를 확인하세요.',
        '수업과 활동에서 맡은 역할, 사용 기술, 성과를 한곳에 모아 보세요.'
    ];
    const next = activities.find(
        item => item.deadline && !item.eventStart && !item.closed && !item.upcoming
    );
    if (next) {
        let label = '가장 가까운 마감';
        if (next.days <= 7) label = '마감 임박';
        hints[0] = label + ' · ' + next.title + ' (' + next.deadline + ')';
    }
    document.querySelector('#banner h1').textContent = titles[page];
    document.querySelector('#hint').textContent = hints[page];
    document.querySelector('#heading').textContent = ['활동 탐색', '', '저장한 활동', '', ''][page];
    renderCount();
    renderList(true);
}

function renderCount() {
    const count = document.querySelector('#count');
    count.replaceChildren();
    for (const status of ['관심', '준비 중', '지원 완료', '합격', '불합격']) {
        const total = rows.filter(row => row.status === status).length;
        const button = document.createElement('button');
        button.innerHTML = `<span>${status}</span><strong>${total}</strong>`;
        button.onclick = () => {
            changePage(2);
            stateFilter.value = status;
            renderList();
        };
        count.append(button);
    }
}

function matchesLevel(item) {
    const text = [item.title, item.exp, item.summary].join(' ');
    if (level.value === '신입·경력 무관 표기')
        return /신입|경력 무관|경력무관|New Grad/.test(text);
    if (level.value === '대학원 조건 확인')
        return /대학원|석사|박사|PhD/.test(text);
    if (level.value === '경력 조건 표기')
        return /경력 [0-9]|[0-9]년 이상/.test(text);
    return true;
}

function renderList(keepPage = false) {
    if (!keepPage) current = 1;
    security.ariaPressed = String(field.value === '정보보안');
    list.replaceChildren();
    const matches = findMatches();
    showResults(matches);
}

function findMatches() {
    const matches = [];
    const keywords = search.value.trim().toLowerCase().split(/\s+/);
    for (const item of activities) {
        const row = rows.find(record => record.activity === item.id);
        if (page === 2 && !row) continue;
        if (stateFilter.value && row?.status !== stateFilter.value) continue;
        if (region.value && region.value !== item.region) continue;
        if (
            student.ariaPressed === 'true' &&
            !['인턴십', '연구인턴', '펠로우십', '코딩 대회', '공모전'].includes(item.kind)
        )
            continue;
        if (phase.value === '마감일 미정' && item.deadline) continue;
        if (phase.value === '마감 전' && (!item.deadline || item.closed || item.upcoming)) continue;
        if (phase.value === '접수 예정' && !item.upcoming) continue;
        if (phase.value === '마감' && !item.closed) continue;
        if (field.value && field.value !== item.field) continue;
        if (kind.value && kind.value !== item.kind) continue;
        if (!matchesLevel(item)) continue;
        const words = [item.title, item.org, item.field, item.kind, item.loc, item.tech, item.exp]
            .join(' ')
            .toLowerCase();
        if (!keywords.every(word => words.includes(word))) continue;
        matches.push({ item, row });
    }

    return matches;
}

function showResults(matches) {
    const last = Math.max(1, Math.ceil(matches.length / pageSize));
    current = Math.min(current, last);
    const start = (current - 1) * pageSize;
    pages.hidden = last === 1;
    previous.disabled = current === 1;
    nextPage.disabled = current === last;
    document.querySelector('#pageNum').textContent = current + ' / ' + last;
    for (const { item, row } of matches.slice(start, start + pageSize)) {
        const card = createCard(item, row);
        if (item.closed) card.className = 'closed';
        list.append(card);
    }
    document.querySelector('#total').textContent = matches.length + '건';
    if (!list.children.length) list.textContent = '해당하는 활동이 없습니다. 검색 조건을 확인해 주세요.';
    if (page === 2 && !rows.length)
        list.textContent = '저장한 활동이 없습니다. 활동 탐색에서 관심 저장을 눌러 보세요.';
}

const advice = {
    정보보안: '역할별 접근 권한 표와 비식별 로그를 이용한 점검 결과를 준비해 보세요.',
    'AI 연구': '기준 모델과 개선 모델을 같은 데이터로 평가하고 실패 사례를 설명해 보세요.',
    '데이터 분석': '분석 질문과 데이터 정제 기준을 정한 뒤 결과를 그래프 한 장에 담아 보세요.',
    '데이터 엔지니어링': '중복 데이터 처리와 장애 후 재실행 결과를 비교해 보세요.',
    '서비스 기획': '사용자의 불편을 구체적으로 쓰고 개선 여부를 측정할 지표를 정해 보세요.',
    '하드웨어·반도체': '설계 목표와 측정값을 비교하고 오차의 원인을 적어 보세요.',
    '클라우드·DevOps': '배포 과정을 그림으로 정리하고 장애 복구에 걸린 시간을 기록해 보세요.',
    '서비스 개발': '본인이 구현한 기능과 실패 상황을 검증한 테스트를 연결해 보세요.',
    백엔드: '테이블 설계와 중복 요청을 처리한 테스트를 준비해 보세요.',
    프론트엔드: '모바일과 키보드 환경에서 사용 흐름을 비교해 보세요.',
    '로봇·자율주행': '센서 환경에 따라 달라지는 오차를 정리하고 시연 영상을 남겨 보세요.',
    '금융·퀀트': '시간순으로 나눈 검증 구간과 예측 오차를 정리해 보세요.'
};

function createCard(item, row) {
    const card = document.createElement('article');
    const { deadline, period } = formatSchedule(item);
    fillCard(card, item, row, deadline, period);
    if (row) {
        showHistory(card, row);
        const path = 'records/' + row.id;
        for (const status of row.nextSteps) {
            addButton(card, '다음 단계 · ' + status, 'PATCH', path, { status });
        }
        addButton(card, '기록 삭제', 'DELETE', path);
    } else if (!item.closed) {
        addButton(card, '관심 저장', 'POST', 'records', { activity: item.id });
    }
    return card;
}

function formatSchedule(item) {
    let deadline = 'D-' + item.days;
    if (item.days > 0 && item.days <= 7) deadline = '마감 임박 · ' + deadline;
    if (item.days === 0) deadline = '오늘 마감';
    if (item.upcoming) deadline = '접수 예정';
    if (item.closed) deadline = '마감';
    const time = item.time || '시각 미공개';
    let period = item.deadline + ' ' + time;
    if (item.start) period = item.start + ' ~ ' + period;
    if (!item.deadline) {
        deadline = '마감일 미정';
        period = '고정 마감일 미확인';
        if (item.rolling) period = '채용 시 마감';
    }
    if (item.eventStart) {
        period = '시작 ' + item.eventStart + ' · 종료 ' + item.time;
        if (!item.eventStart.startsWith(item.deadline))
            period = '시작 ' + item.eventStart + ' · 다음 날 ' + item.time + ' 종료';
        if (!item.closed) deadline = '대회 일정';
    }
    return { deadline, period };
}

function fillCard(card, item, row, deadline, period) {
    card.innerHTML = `<div><b data-kind="${item.kind}">${item.kind}</b> ${item.field}<em>${deadline}</em></div>
        <h3>${escapeText(item.title)}</h3><strong>${item.region} · ${escapeText(item.org)}</strong>
        <p class="period">${period}<br>내 기록 · ${row?.status || '미저장'}</p>
        <p class="summary">${escapeText(item.summary)}</p>
        <details><summary>지원 전 확인</summary><p>${escapeText(item.note)}</p></details>
        <a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer">공고 원문 ↗</a>`;
    if (item.source) {
        const source = document.createElement('small');
        source.className = 'source';
        source.textContent = '출처 · ' + item.source;
        card.querySelector('a').before(source);
    }
    if (advice[item.field]) {
        const tip = document.createElement('p');
        tip.className = 'advice';
        tip.textContent = '준비 팁 · ' + advice[item.field];
        card.querySelector('details').append(tip);
    }
}

function showHistory(card, row) {
    const log = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = '변경 이력 · 한국 시간';
    log.append(label);
    for (const entry of row.history) {
        const line = document.createElement('p');
        line.textContent = entry.time + ' · ' + entry.status;
        log.append(line);
    }
    if (!row.history.length) log.append('이전 버전의 변경 시각은 기록되지 않았어요.');
    card.append(log);
}

region.onchange = () => renderList();
phase.onchange = () => renderList();
search.oninput = () => renderList();
field.onchange = () => renderList();
kind.onchange = () => {
    student.ariaPressed = 'false';
    renderList();
};
stateFilter.onchange = () => renderList();
if (sessionStorage.token) showActivities().catch(error => (message.textContent = error.message));

function escapeText(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}
