// filepath: c:\to do list\todo-list-app\src\js\app.js
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

const taskInput = $('#taskInput');
const addForm = $('#addForm');
const addBtn = $('#addTaskButton');
const taskList = $('#taskList');
const countEl = $('.task-count');
const themeToggle = $('#themeToggle');
const filters = $$('.filter');
const clearCompleted = $('#clearCompleted');

if (!taskInput || !addForm || !taskList) {
    console.error('Required DOM elements not found. Make sure index.html has #taskInput, #addForm and #taskList.');
}

let tasks = [];
let currentFilter = 'all';

function save() {
    try {
        localStorage.setItem('todo.tasks.v1', JSON.stringify(tasks));
    } catch (e) {
        console.warn('Failed to save tasks', e);
    }
}
function load() {
    try {
        return JSON.parse(localStorage.getItem('todo.tasks.v1')) || [];
    } catch (e) {
        console.warn('Corrupt tasks in storage, resetting.', e);
        localStorage.removeItem('todo.tasks.v1');
        return [];
    }
}

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function render() {
    if (!taskList) return;
    taskList.innerHTML = '';

    const shown = tasks.filter(t => {
        if (currentFilter === 'active') return !t.done;
        if (currentFilter === 'completed') return t.done;
        return true;
    });

    shown.forEach(task => {
        const li = document.createElement('li');
        li.className = 'task enter';
        li.dataset.id = task.id;
        li.innerHTML = `
            <button class="check ${task.done ? 'done' : ''}" aria-label="Toggle complete" aria-pressed="${task.done}">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </button>
            <div class="task-content">
                <div class="task-title ${task.done ? 'done' : ''}">${escapeHtml(task.text)}</div>
                <div class="task-meta">${new Date(task.created).toLocaleString()}</div>
            </div>
            <div class="actions">
                <button class="icon-small remove" title="Delete" aria-label="Delete">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                        <path d="M10 11v6M14 11v6"></path>
                    </svg>
                </button>
            </div>
        `;

        // attach events (scoped)
        const checkBtn = li.querySelector('.check');
        const removeBtn = li.querySelector('.remove');

        if (checkBtn) {
            checkBtn.addEventListener('click', () => toggleDone(task.id));
        }
        if (removeBtn) {
            removeBtn.addEventListener('click', () => removeTask(task.id, li));
        }

        // remove 'enter' class after animation to keep DOM tidy
        li.addEventListener('animationend', () => li.classList.remove('enter'));

        taskList.appendChild(li);
    });

    if (countEl) countEl.textContent = tasks.filter(t => !t.done).length;
}

function addTask(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    const t = { id: uid(), text: trimmed, done: false, created: Date.now() };
    tasks.unshift(t);
    save();
    render();
    if (taskInput) {
        taskInput.value = '';
        taskInput.focus();
    }
}

function toggleDone(id) {
    tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
    save();
    render();
}

function removeTask(id, node) {
    if (node) {
        node.style.opacity = '0';
        node.style.transform = 'translateX(20px) scale(.98)';
        node.style.transition = 'all 220ms ease';
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            save();
            render();
        }, 220);
    } else {
        tasks = tasks.filter(t => t.id !== id);
        save();
        render();
    }
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// init
(function init() {
    tasks = load();
    render();

    if (addForm) {
        addForm.addEventListener('submit', e => {
            e.preventDefault();
            addTask(taskInput ? taskInput.value : '');
        });
    }

    if (addBtn) {
        addBtn.addEventListener('click', e => {
            e.preventDefault();
            addTask(taskInput ? taskInput.value : '');
        });
    }

    // removed keydown Enter handler to avoid double-add (form submit handles Enter)

    // theme
    const savedTheme = localStorage.getItem('todo.theme');
    if (savedTheme === 'dark') document.body.classList.add('theme-dark');
    updateThemeIcon();

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('theme-dark');
            localStorage.setItem('todo.theme', document.body.classList.contains('theme-dark') ? 'dark' : 'light');
            updateThemeIcon();
        });
    }

    // filters
    if (filters && filters.length) {
        filters.forEach(f => {
            f.addEventListener('click', () => {
                filters.forEach(b => b.classList.remove('active'));
                f.classList.add('active');
                currentFilter = f.dataset.filter || 'all';
                render();
            });
        });
    }

    // clear completed
    if (clearCompleted) {
        clearCompleted.addEventListener('click', () => {
            tasks = tasks.filter(t => !t.done);
            save();
            render();
        });
    }
})();

function updateThemeIcon() {
    if (!themeToggle) return;
    const svg = themeToggle.querySelector('svg');
    if (!svg) return;
    if (document.body.classList.contains('theme-dark')) {
        svg.innerHTML = `<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" fill="currentColor"></path>`;
    } else {
        svg.innerHTML = `<circle cx="12" cy="12" r="4" fill="currentColor"></circle>
                         <g stroke="currentColor" stroke-width="1.6"><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.2" y1="4.2" x2="5.6" y2="5.6"/><line x1="18.4" y1="18.4" x2="19.8" y2="19.8"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.2" y1="19.8" x2="5.6" y2="18.4"/><line x1="18.4" y1="5.6" x2="19.8" y2="4.2"/></g>`;
    }
}