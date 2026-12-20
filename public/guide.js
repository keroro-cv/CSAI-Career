const careers = [
    {
        name: '백엔드',
        tools: 'Node.js · SQL',
        courses: '데이터베이스 · 웹서비스설계',
        work: '서버에서 요청을 처리하고 데이터의 일관성을 지켜요.',
        project: '스터디룸 예약 API',
        task: '두 사람이 같은 시간대를 신청하면 한 건만 저장되도록 구현하세요.',
        proof: '테이블 관계도와 성공·중복 요청의 응답, 최종 DB 행 수를 함께 보여주세요.',
        question: '두 요청이 동시에 들어와도 중복되지 않는 이유는 무엇인가요?',
        cert: 'SQLD'
    },
    {
        name: '프론트엔드',
        tools: 'JavaScript · CSS',
        courses: '웹서비스설계 · 인간-컴퓨터상호작용',
        work: '사용자가 원하는 정보를 찾고 입력을 마칠 수 있는 화면을 만들어요.',
        project: '학과 공지 검색 화면',
        task: '키보드만으로 학사 공지를 찾고 필터를 초기화할 수 있게 만드세요.',
        proof: '모바일과 PC에서 같은 일을 끝내는 화면을 녹화하고 필요한 조작 횟수를 비교하세요.',
        question: '검색 결과가 없을 때 사용자가 무엇을 할 수 있나요?',
        cert: '정보처리기사'
    },
    {
        name: '컴퓨터 비전',
        tools: 'PyTorch · OpenCV',
        courses: '기계학습 · 컴퓨터비전',
        work: '이미지나 영상에서 물체를 찾고 분류하는 모델을 만들어요.',
        project: '재활용품 이미지 분류',
        task: '직접 촬영한 사진을 물건별로 나눠 같은 물건이 학습과 평가에 겹치지 않게 하세요.',
        proof: '종류별 정확도와 혼동 행렬, 그늘에서 틀린 사례를 밝은 사진과 비교하세요.',
        question: '다른 카메라로 찍어도 같은 성능을 기대할 수 있나요?',
        cert: 'ADsP'
    },
    {
        name: '데이터 분석',
        tools: 'Python · pandas · SQL',
        courses: '데이터베이스 · 데이터마이닝',
        work: '데이터에서 반복되는 패턴을 찾아 의사결정에 필요한 근거를 제시해요.',
        project: '공공자전거 수요 분석',
        task: '공개 대여 기록으로 평일과 주말의 시간대별 대여량을 비교하세요.',
        proof: '결측치 처리 기준과 하루 평균을 구한 SQL, 재배치가 필요한 시간대를 그래프로 보여주세요.',
        question: '평일과 주말의 날짜 수가 다른데 합계로 비교해도 될까요?'
    },
    {
        name: '자연어 처리',
        tools: 'Python · Transformers',
        courses: '기계학습 · 자연어처리',
        work: '문장을 분류하거나 질문에 맞는 문서를 찾아주는 기능을 개발해요.',
        project: '학사 FAQ 검색기',
        task: '공개 학사 안내문으로 키워드 검색과 문장 유사도 검색을 각각 구현하세요.',
        proof: '질문 20개에 대해 상위 3개 안에 정답 문서가 있는지 비교하고 출처와 실패 사례를 남기세요.',
        question: '안내문에 답이 없는 질문은 어떻게 처리하나요?'
    },
    {
        name: '게임·그래픽스',
        tools: 'WebGL · GLSL',
        courses: '컴퓨터그래픽스 · 게임및혼합현실',
        work: '3D 장면을 그리고 움직임과 사용자 입력을 화면에 반영해요.',
        project: '관중이 있는 3D 경기장',
        task: '같은 관중을 하나씩 그리는 방식과 묶어서 그리는 방식을 구현하세요.',
        proof: '동일한 기기와 해상도에서 관중 수에 따른 프레임 시간과 그리기 호출 횟수를 비교하세요.',
        question: '카메라가 움직일 때 화면이 끊기는 원인을 어떻게 찾았나요?'
    },
    {
        name: '임베디드·IoT',
        tools: 'C · ESP32',
        courses: '컴퓨터구조 · 임베디드시스템',
        work: '센서와 장치에서 데이터를 읽고 제한된 자원 안에서 처리해요.',
        project: '동아리방 온습도 기록기',
        task: '센서 값을 주기적으로 저장하고 통신이 끊겼다가 복구되면 누락분을 전송하세요.',
        proof: '배선도와 시연 영상, 통신 중단 전후의 누락·중복 건수를 정리하세요.',
        question: '기기 메모리가 가득 차면 어떤 기록을 먼저 지울 건가요?'
    },
    {
        name: '클라우드·DevOps',
        tools: 'Linux · Docker',
        courses: '운영체제 · 클라우드컴퓨팅',
        work: '서비스 배포를 자동화하고 장애가 발생했을 때 운영을 복구해요.',
        project: '팀 웹서비스 배포 자동화',
        task: '테스트를 통과한 버전만 배포하고 실패하면 이전 버전으로 복구해 보세요.',
        proof: '배포 흐름도와 재시작 후 데이터 유지 여부, 복구에 걸린 시간을 기록하세요.',
        question: '배포된 서버가 실제로 정상 동작하는지 어떻게 확인하나요?'
    },
    {
        name: '모바일 앱',
        tools: 'Kotlin · Android',
        courses: '객체지향프로그래밍 · 모바일프로그래밍',
        work: '네트워크와 기기 상태가 바뀌어도 사용할 수 있는 앱을 만들어요.',
        project: '오프라인 과제 일정표',
        task: '비행기 모드에서 일정을 수정하고 앱을 다시 열어도 변경 내용이 남도록 구현하세요.',
        proof: '앱 재실행과 네트워크 복구 영상을 찍고 일정이 중복되지 않는지 확인하세요.',
        question: '여러 기기에서 같은 일정을 다르게 수정하면 어떻게 하나요?'
    },
    {
        name: '정보보안',
        tools: 'Linux · 네트워크 · 로그 분석',
        courses: '네트워크보안 · 운영체제 · 컴퓨터네트워크',
        work: '보안 관제는 이상 징후를 확인하고, 클라우드 보안은 접근 권한을 관리해요. 개인정보 보호 담당자는 수집부터 삭제까지의 처리 과정을 점검해요.',
        project: '팀 서비스 접근 권한 점검표 만들기',
        task: '직접 만든 웹서비스에서 비회원, 작성자, 다른 회원이 각각 무엇을 조회하고 변경할 수 있는지 표로 작성하세요. 테스트 계정으로 권한별 동작을 확인하세요.',
        proof: '역할별 예상 결과와 실제 응답, 거절된 요청 전후의 데이터 비교를 담으세요. 토큰과 개인정보는 제거하세요.',
        question: '다른 회원의 기록을 보호하려면 화면과 서버에서 각각 무엇을 확인해야 할까요?'
    }
];

const links = [
    [
        '학부 취업정보',
        '직무와 지원 자격을 확인하고 공고의 제출 서류를 정리하세요.',
        'https://csai.jbnu.ac.kr/csai/29108/subview.do'
    ],
    [
        '현장실습지원센터',
        '실습 기간, 참여 조건과 학점 인정 절차를 확인하세요.',
        'https://fieldwork.jbnu.ac.kr/'
    ],
    [
        '연구실 인턴 모집',
        '모집 글의 게시일과 참여 기간을 확인하고 관심 프로젝트를 정리하세요.',
        'https://csai.jbnu.ac.kr/csai/30874/subview.do'
    ],
    [
        '대학원 연구실',
        '관심 주제가 맞는 연구실을 찾아 최근 연구와 참여하고 싶은 이유를 적어 보세요.',
        'https://csai.jbnu.ac.kr/csai/29102/subview.do'
    ],
    [
        'SW중심대학사업단',
        '공모전과 교육 프로그램의 참가 대상, 팀 구성 조건을 확인하세요.',
        'https://swuniv.jbnu.ac.kr/main/jbnusw?gc=605XOAS'
    ],
    [
        '취업진로지원과 채용정보',
        '관심 기업 공고 3건에서 공통으로 요구하는 기술을 표시해 보세요.',
        'https://career.jbnu.ac.kr/career/21893/subview.do'
    ],
    [
        '2026 교과과정',
        '직무 가이드에 표시한 과목의 학년과 학기를 확인하세요.',
        'https://csai.jbnu.ac.kr/csai/36121/subview.do'
    ],
    [
        '학부 교과과정 안내',
        '대학 메뉴에서 본인에게 적용되는 연도의 교과과정과 이수체계도를 확인하세요.',
        'https://csai.jbnu.ac.kr/csai/index.do'
    ],
    [
        '학부 졸업기준',
        '수강 신청 전에 본인 학번과 전공에 적용되는 졸업 요건을 확인하세요.',
        'https://csai.jbnu.ac.kr/csai/29114/subview.do'
    ]
];

function renderGuide() {
    const cards = document.querySelector('#careers');
    const keyword = document.querySelector('#keyword').value.trim().toLowerCase();
    cards.replaceChildren();
    for (const job of careers) {
        const words = [job.name, job.tools, job.work, job.courses, job.project].join(' ');
        if (!words.toLowerCase().includes(keyword)) continue;
        const card = document.createElement('article');
        card.innerHTML = `<b>${job.tools}</b><h2>${job.name}</h2><p>${job.work}</p>
            <strong>연결 과목</strong><p>${job.courses}</p>
            <details><summary>${job.project}</summary>
            <p>${job.task}</p><strong>포트폴리오에 담을 내용</strong><p>${job.proof}</p>
            <strong>면접 연습</strong><p>${job.question}</p></details>`;
        if (job.cert)
            card.querySelector('details').innerHTML +=
                '<small>참고 자격증 · ' + job.cert + ' (선택)</small>';
        const button = document.createElement('button');
        button.textContent = '교내 모집처 보기 →';
        button.onclick = () => changePage(3);
        if (activities.some(item => item.field === job.name)) {
            button.textContent = '관련 활동 보기 →';
            button.onclick = () => {
                changePage(0);
                field.value = job.name;
                renderList();
                document.querySelector('#heading').scrollIntoView();
            };
        }
        card.append(button);
        cards.append(card);
    }
    if (!cards.children.length)
        cards.textContent = '검색 결과가 없습니다. 과목명이나 기술 이름을 바꿔 보세요.';
}

document.querySelector('#keyword').oninput = renderGuide;
for (const [name, tip, url] of links) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.innerHTML = `<strong>${name} ↗</strong><p>${tip}</p>`;
    document.querySelector('#sources').append(link);
}
