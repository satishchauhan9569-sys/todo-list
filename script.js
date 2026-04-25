// State variables
let tasks = [];
let currentFilter = 'all'; 
let currentCategoryFilter = 'All'; // Keeps track of pill filtering
let editingTaskId = null; 

// Sidebar elements
const navBtn = document.querySelector('.nav-btn');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const closeSidebar = document.getElementById('close-sidebar');

// Form and Task elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskCategory = document.getElementById('task-category');
const categoryPills = document.querySelectorAll('.pill');

const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskCounterNum = document.getElementById('task-counter-num');
const taskCounterText = document.getElementById('task-counter-text');
const statsBadge = document.getElementById('stats-badge');
const filterBtns = document.querySelectorAll('.filter-btn');

function init() {
    // 1. Sidebar Logic
    navBtn.addEventListener('click', () => {
        sidebar.classList.add('open');
        sidebarOverlay.classList.remove('hidden');
    });
    
    const hideSidebar = () => {
        sidebar.classList.remove('open');
        sidebarOverlay.classList.add('hidden');
    };
    
    closeSidebar.addEventListener('click', hideSidebar);
    sidebarOverlay.addEventListener('click', hideSidebar);

    // 2. Load LocalStorage Tasks
    const storedTasks = localStorage.getItem('god_tier_tasks');
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    }
    
    taskForm.addEventListener('submit', handleAddTask);
    
    // 3. Status Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // 4. Category Pills Filter Setup
    categoryPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const cat = pill.dataset.category;
            if (currentCategoryFilter === cat) {
                // Toggle it off
                currentCategoryFilter = 'All';
                pill.classList.remove('active');
            } else {
                // Toggle it on
                categoryPills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                currentCategoryFilter = cat;
            }
            renderTasks();
        });
    });

    renderTasks();
}

function saveTasks() {
    localStorage.setItem('god_tier_tasks', JSON.stringify(tasks));
    updateStats(); 
}

function handleAddTask(e) {
    e.preventDefault(); 
    const text = taskInput.value.trim();
    if (!text) return; 
    
    const newTask = {
        id: Date.now().toString(), 
        text: text,
        category: taskCategory.value, // Assign the selected dropdown category
        completed: false,
        createdAt: new Date()
    };
    
    tasks.unshift(newTask); 
    taskInput.value = ''; 
    
    // Ensure the new task is shown by resetting the filters when user creates a task
    currentFilter = 'all';
    filterBtns.forEach(b => b.classList.remove('active'));
    document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');
    
    saveTasks();
    renderTasks();
}

window.toggleTaskCompletion = function(id) {
    tasks = tasks.map(task => 
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    renderTasks();
}

window.deleteTask = function(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
}

window.startEditTask = function(id) {
    editingTaskId = id;
    renderTasks();
    setTimeout(() => {
        const editInput = document.getElementById(`edit-input-${id}`);
        if (editInput) {
            editInput.focus();
            editInput.selectionStart = editInput.selectionEnd = editInput.value.length;
        }
    }, 0);
}

window.saveEditTask = function(id, newText) {
    if (newText.trim() === '') {
        editingTaskId = null;
        renderTasks();
        return;
    }
    tasks = tasks.map(task => 
        task.id === id ? { ...task, text: newText.trim() } : task
    );
    editingTaskId = null;
    saveTasks();
    renderTasks();
}

window.cancelEdit = function() {
    editingTaskId = null;
    renderTasks();
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    taskCounterNum.textContent = pending;
    taskCounterText.textContent = `task${pending !== 1 ? 's' : ''} remaining`;
    
    statsBadge.textContent = `${total} Tasks`;
    
    // Dynamically calculate actual category counts of PENDING tasks
    const cats = { Work: 0, Personal: 0, Health: 0, Learning: 0 };
    tasks.forEach(t => {
        if (!t.completed && cats[t.category] !== undefined) {
            cats[t.category]++;
        }
    });

    // Feed real numbers back into UI pills
    categoryPills.forEach(pill => {
        const c = pill.dataset.category;
        const strong = pill.querySelector('strong');
        strong.textContent = cats[c] || 0;
    });
}

function getFilteredTasks() {
    let filtered = tasks;
    
    // By Status
    if (currentFilter === 'pending') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }
    
    // By Category Name Filter
    if (currentCategoryFilter !== 'All') {
        filtered = filtered.filter(t => t.category === currentCategoryFilter);
    }
    
    return filtered;
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str; 
    return div.innerHTML;
}

function formatTime(dateObj) {
    try {
        const d = new Date(dateObj);
        let h = d.getHours();
        let m = d.getMinutes();
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12; 
        m = m < 10 ? '0' + m : m;
        return `${h}:${m} ${ampm}`;
    } catch(e) {
        return '';
    }
}

function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
        taskList.innerHTML = '';
    } else {
        emptyState.classList.add('hidden');
        
        taskList.innerHTML = filteredTasks.map(task => {
            const isEditing = editingTaskId === task.id;
            const timeStr = formatTime(task.createdAt || new Date());
            const catName = task.category || 'Personal';
            
            if (isEditing) {
                return `
                    <li class="task-item" data-id="${task.id}">
                        <div class="task-content">
                            <input type="text" 
                                id="edit-input-${task.id}"
                                class="edit-input" 
                                value="${escapeHTML(task.text).replace(/"/g, '&quot;')}"
                                onkeyup="if(event.key === 'Enter') saveEditTask('${task.id}', this.value); if(event.key === 'Escape') cancelEdit();"
                            >
                        </div>
                        <div class="task-actions" style="opacity: 1; transform:none;">
                            <button class="action-btn save-btn" onclick="saveEditTask('${task.id}', document.getElementById('edit-input-${task.id}').value)">
                                <i class="fas fa-check" style="color:var(--accent-green)"></i>
                            </button>
                            <button class="action-btn delete-btn" onclick="cancelEdit()">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </li>
                `;
            } else {
                return `
                    <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                        <div class="checkbox-container" onclick="toggleTaskCompletion('${task.id}')">
                            <div class="task-checkbox-wrap">
                                <i class="fas fa-check"></i>
                            </div>
                        </div>
                        <div class="task-content">
                            <span class="task-text">${escapeHTML(task.text)}</span>
                        </div>
                        <span class="task-time">${timeStr} <span class="task-cat-badge">${escapeHTML(catName)}</span></span>
                        <div class="task-actions">
                            <button class="action-btn edit-btn" onclick="startEditTask('${task.id}')">
                                <i class="fas fa-pen"></i>
                            </button>
                            <button class="action-btn delete-btn" onclick="deleteTask('${task.id}')">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>
                    </li>
                `;
            }
        }).join('');
    }
    
    updateStats();
}

document.addEventListener('DOMContentLoaded', init);
