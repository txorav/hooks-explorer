// State management
let allHooks = [];
let filteredHooks = [];
let currentCategory = 'all';
let searchQuery = '';
let currentModalHook = null;

// DOM Elements
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const hooksContainer = document.getElementById('hooksContainer');
const emptyState = document.getElementById('emptyState');
const resultsCount = document.getElementById('resultsCount');
const categoryBtns = document.querySelectorAll('.category-btn');
const modal = document.getElementById('hookModal');

// Load CSV data
async function loadHooks() {
    try {
        const response = await fetch('hooks.csv');
        const csvText = await response.text();
        allHooks = parseCSV(csvText);
        
        updateCategoryCounts();
        filterAndRender();
    } catch (error) {
        console.error('Error loading hooks:', error);
        hooksContainer.innerHTML = `
            <div class="empty-state">
                <p>Error loading hooks. Please make sure hooks.csv is in the same directory.</p>
            </div>
        `;
    }
}

// Parse CSV
function parseCSV(csvText) {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',');
    const hooks = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        // Handle CSV parsing with quoted fields
        const values = parseCSVLine(line);
        
        if (values.length >= 3) {
            hooks.push({
                id: parseInt(values[0]) || 0,
                hook: values[1].replace(/^"|"$/g, '').trim(),
                category: values[2].replace(/^"|"$/g, '').trim()
            });
        }
    }
    
    return hooks;
}

// Parse CSV line handling quoted fields
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    
    result.push(current);
    return result;
}

// Update category counts
function updateCategoryCounts() {
    const counts = {
        'all': allHooks.length,
        'Curiosity': 0,
        'Problem-Solving': 0,
        'List-Based': 0,
        'Storytelling': 0,
        'Bold/Controversial': 0
    };
    
    allHooks.forEach(hook => {
        if (counts[hook.category] !== undefined) {
            counts[hook.category]++;
        }
    });
    
    Object.keys(counts).forEach(category => {
        const badge = document.getElementById(`count-${category}`);
        if (badge) {
            badge.textContent = counts[category];
        }
    });
}

// Filter hooks
function filterHooks() {
    filteredHooks = allHooks.filter(hook => {
        // Category filter
        const categoryMatch = currentCategory === 'all' || hook.category === currentCategory;
        
        // Search filter
        const searchMatch = searchQuery === '' || 
            hook.hook.toLowerCase().includes(searchQuery.toLowerCase()) ||
            hook.id.toString().includes(searchQuery);
        
        return categoryMatch && searchMatch;
    });
}

// Render hooks
function renderHooks() {
    hooksContainer.innerHTML = '';
    
    if (filteredHooks.length === 0) {
        emptyState.style.display = 'flex';
        hooksContainer.style.display = 'none';
        updateResultsCount();
        return;
    }
    
    emptyState.style.display = 'none';
    hooksContainer.style.display = 'grid';
    
    filteredHooks.forEach(hook => {
        const card = createHookCard(hook);
        hooksContainer.appendChild(card);
    });
    
    updateResultsCount();
}

// Create hook card
function createHookCard(hook) {
    const card = document.createElement('div');
    card.className = 'hook-card';
    card.onclick = () => openModal(hook);
    
    card.innerHTML = `
        <div class="hook-header">
            <span class="hook-id">#${hook.id}</span>
            <span class="hook-category ${hook.category}">${hook.category}</span>
        </div>
        <div class="hook-text">${escapeHtml(hook.hook)}</div>
        <div class="hook-actions">
            <button class="btn-copy" onclick="event.stopPropagation(); copyHook(${hook.id}, '${escapeHtml(hook.hook).replace(/'/g, "\\'")}')">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy Hook
            </button>
        </div>
    `;
    
    return card;
}

// Copy hook to clipboard
async function copyHook(id, text) {
    try {
        // Unescape HTML entities for clipboard
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = text;
        const cleanText = tempDiv.textContent || tempDiv.innerText;
        
        await navigator.clipboard.writeText(cleanText);
        
        // Visual feedback
        const allButtons = document.querySelectorAll('.btn-copy');
        allButtons.forEach(btn => {
            if (btn.onclick && btn.onclick.toString().includes(`copyHook(${id},`)) {
                const originalHTML = btn.innerHTML;
                btn.classList.add('copied');
                btn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    Copied!
                `;
                
                setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.innerHTML = originalHTML;
                }, 2000);
            }
        });
    } catch (err) {
        console.error('Failed to copy:', err);
    }
}

// Update results count
function updateResultsCount() {
    const count = filteredHooks.length;
    const total = allHooks.length;
    
    if (searchQuery || currentCategory !== 'all') {
        resultsCount.textContent = `Showing ${count} of ${total} hooks`;
    } else {
        resultsCount.textContent = `Showing all ${total} hooks`;
    }
}

// Filter and render
function filterAndRender() {
    filterHooks();
    renderHooks();
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    clearSearchBtn.style.display = searchQuery ? 'flex' : 'none';
    filterAndRender();
});

clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.style.display = 'none';
    filterAndRender();
});

categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update active state
        categoryBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update current category
        currentCategory = btn.dataset.category;
        
        // Filter and render
        filterAndRender();
    });
});

// Initialize
loadHooks();

// Modal Functions
function openModal(hook) {
    currentModalHook = hook;
    
    // Set modal content
    document.getElementById('modalHookId').textContent = `#${hook.id}`;
    document.getElementById('modalCategory').textContent = hook.category;
    document.getElementById('modalCategory').className = `hook-category ${hook.category}`;
    document.getElementById('modalHookText').textContent = hook.hook;
    
    // Extract and display placeholders
    const placeholders = extractPlaceholders(hook.hook);
    const tipsContainer = document.getElementById('modalTips');
    tipsContainer.innerHTML = '';
    
    if (placeholders.length > 0) {
        placeholders.forEach(placeholder => {
            const li = document.createElement('li');
            li.innerHTML = `Replace <code>${escapeHtml(placeholder)}</code> with your specific ${placeholder.toLowerCase().replace(/[\[\]]/g, '')}`;
            tipsContainer.appendChild(li);
        });
    } else {
        const li = document.createElement('li');
        li.textContent = 'This hook is ready to use as-is, or customize it to fit your brand voice.';
        tipsContainer.appendChild(li);
    }
    
    // Show modal
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    currentModalHook = null;
}

function copyModalHook() {
    if (!currentModalHook) return;
    
    const btn = document.querySelector('.modal-footer .btn-primary');
    const originalHTML = btn.innerHTML;
    
    navigator.clipboard.writeText(currentModalHook.hook).then(() => {
        btn.classList.add('copied');
        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            Copied!
        `;
        
        setTimeout(() => {
            btn.classList.remove('copied');
            btn.innerHTML = originalHTML;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}

function extractPlaceholders(text) {
    const regex = /\[([^\]]+)\]/g;
    const matches = [];
    let match;
    
    while ((match = regex.exec(text)) !== null) {
        if (!matches.includes(match[0])) {
            matches.push(match[0]);
        }
    }
    
    return matches;
}

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
    }
});
