const editor = document.querySelector('#editor');
const projects = document.querySelector('#projects');
const projectCount = document.querySelector('#projectCount');
let editingId = null;

function closeEditor() {
    editingId = null;
    editor.reset();
    editor.hidden = true;
}

function clearProjects() {
    closeEditor();
    projects.replaceChildren();
    projectCount.textContent = '';
}

function openEditor(project) {
    closeEditor();
    document.querySelector('#editorTitle').textContent = '프로젝트 추가';
    if (project) {
        editingId = project.id;
        document.querySelector('#editorTitle').textContent = '프로젝트 수정';
        for (const key of ['title', 'role', 'skills', 'result', 'link']) {
            editor.elements[key].value = project[key];
        }
    }
    editor.hidden = false;
    editor.elements.title.focus();
}

document.querySelector('#newProject').onclick = () => openEditor();
document.querySelector('#cancelProject').onclick = closeEditor;

editor.onsubmit = async event => {
    event.preventDefault();
    const data = {};
    for (const input of editor.elements) {
        if (input.name) data[input.name] = input.value.trim();
    }
    const save = editor.querySelector('button');
    save.disabled = true;
    try {
        if (editingId) await request('portfolio/' + editingId, 'PUT', data);
        else await request('portfolio', 'POST', data);
        closeEditor();
        await loadProjects();
    } catch (error) {
        message.textContent = error.message;
    } finally {
        save.disabled = false;
    }
};

async function deleteProject(id) {
    if (!confirm('이 프로젝트를 삭제할까요?')) return;
    try {
        await request('portfolio/' + id, 'DELETE');
        if (editingId === id) closeEditor();
        await loadProjects();
    } catch (error) {
        message.textContent = error.message;
    }
}

function projectCard(project) {
    const card = document.createElement('article');
    card.innerHTML =
        '<h3></h3><strong></strong><p class="role"></p><p class="result"></p><a target="_blank" rel="noopener noreferrer">결과물 보기 ↗</a><button>수정</button> <button class="light">삭제</button>';
    card.querySelector('h3').textContent = project.title;
    card.querySelector('strong').textContent = project.skills;
    card.querySelector('.role').textContent = '내 역할 · ' + project.role;
    card.querySelector('.result').textContent = project.result;
    const link = card.querySelector('a');
    if (project.link) link.href = project.link;
    else link.remove();
    card.querySelector('button').onclick = () => openEditor(project);
    card.querySelector('.light').onclick = () => deleteProject(project.id);
    return card;
}

async function loadProjects() {
    const token = sessionStorage.token;
    try {
        const items = await request('portfolio');
        if (token !== sessionStorage.token) return;
        projects.replaceChildren();
        projectCount.textContent = items.length + '건';
        if (!items.length)
            projects.textContent = '아직 기록이 없어요. 최근 수업에서 만든 프로젝트부터 추가해 보세요.';
        for (const item of items) projects.append(projectCard(item));
    } catch (error) {
        message.textContent = error.message;
    }
}
