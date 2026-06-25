// Global Application State
let allUpdates = [];
let currentFilter = 'all';
let searchQuery = '';
let selectedUpdate = null;

// DOM Elements
const notesGrid = document.getElementById('notesGrid');
const skeletonLoader = document.getElementById('skeletonLoader');
const emptyState = document.getElementById('emptyState');
const refreshBtn = document.getElementById('refreshBtn');
const refreshIcon = document.getElementById('refreshIcon');
const refreshText = document.getElementById('refreshText');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const filterChips = document.getElementById('filterChips');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const statusAlert = document.getElementById('statusAlert');
const statusAlertMsg = document.getElementById('statusAlertMsg');
const closeAlertBtn = document.getElementById('closeAlertBtn');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');

// Modal Elements
const tweetModal = document.getElementById('tweetModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelTweetBtn = document.getElementById('cancelTweetBtn');
const publishTweetBtn = document.getElementById('publishTweetBtn');
const tweetTextarea = document.getElementById('tweetTextarea');
const charCounter = document.getElementById('charCounter');
const previewTypeBadge = document.getElementById('previewTypeBadge');
const previewDate = document.getElementById('previewDate');
const previewContent = document.getElementById('previewContent');

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchReleaseNotes(false);
    setupEventListeners();
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        updateThemeIcon(true);
    } else {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        updateThemeIcon(false);
    }
}

function toggleTheme() {
    const isLightTheme = document.body.classList.toggle('light-theme');
    document.body.classList.toggle('dark-theme', !isLightTheme);
    localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');
    updateThemeIcon(isLightTheme);
}

function updateThemeIcon(isLight) {
    const iconSpan = themeToggleBtn.querySelector('.material-symbols-outlined');
    if (isLight) {
        iconSpan.textContent = 'dark_mode';
    } else {
        iconSpan.textContent = 'light_mode';
    }
}

// Event Listeners Setup
function setupEventListeners() {
    // Theme toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Search inputs
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        filterAndRender();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        filterAndRender();
    });

    // Filter Chips
    filterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;

        // Update active chip UI
        filterChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        // Update filter state
        currentFilter = chip.getAttribute('data-filter');
        filterAndRender();
    });

    // Close Cache Alert
    closeAlertBtn.addEventListener('click', () => {
        statusAlert.style.display = 'none';
    });

    // Reset Filters button (empty state)
    resetFiltersBtn.addEventListener('click', resetAllFilters);

    // Modal Close
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    // Close modal when clicking outside content
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Textarea input for character limit
    tweetTextarea.addEventListener('input', handleTweetTextareaInput);

    // Publish/Post Tweet
    publishTweetBtn.addEventListener('click', publishTweet);
}

// Reset filters
function resetAllFilters() {
    // Reset search
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.style.display = 'none';

    // Reset chips
    filterChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    filterChips.querySelector('[data-filter="all"]').classList.add('active');
    currentFilter = 'all';

    filterAndRender();
}

// Fetch Data from Flask API
async function fetchReleaseNotes(forceRefresh = false) {
    // Show loading state
    setLoadingState(true);
    statusAlert.style.display = 'none';

    try {
        const url = `/api/releases?refresh=${forceRefresh}`;
        const response = await fetch(url);
        const data = await response.json();

        if (response.ok && data.status !== 'error') {
            allUpdates = data.updates;
            
            // Show alert if returned warning (using cached data)
            if (data.status === 'warning') {
                statusAlertMsg.textContent = data.message;
                statusAlert.style.display = 'flex';
            }
            
            filterAndRender();
        } else {
            showErrorMessage(data.message || 'An error occurred while fetching updates.');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        showErrorMessage('Could not connect to the server. Please check if Flask is running.');
    } finally {
        setLoadingState(false);
    }
}

// Toggle UI Loading States
function setLoadingState(isLoading) {
    if (isLoading) {
        refreshIcon.classList.add('spin');
        refreshBtn.disabled = true;
        refreshText.textContent = 'Refreshing...';
        notesGrid.style.display = 'none';
        emptyState.style.display = 'none';
        skeletonLoader.style.display = 'grid';
    } else {
        refreshIcon.classList.remove('spin');
        refreshBtn.disabled = false;
        refreshText.textContent = 'Refresh Feed';
        skeletonLoader.style.display = 'none';
        notesGrid.style.display = 'grid';
    }
}

// Show Error Alert
function showErrorMessage(message) {
    statusAlertMsg.textContent = message;
    statusAlert.style.display = 'flex';
    // If we have no data, show empty state
    if (allUpdates.length === 0) {
        notesGrid.innerHTML = '';
        emptyState.style.display = 'flex';
    }
}

// Core Filter and Render Pipeline
function filterAndRender() {
    let filtered = allUpdates;

    // 1. Apply category filter
    if (currentFilter !== 'all') {
        filtered = filtered.filter(item => item.type === currentFilter);
    }

    // 2. Apply search query
    if (searchQuery) {
        filtered = filtered.filter(item => {
            const inText = item.content_text.toLowerCase().includes(searchQuery);
            const inDate = item.date.toLowerCase().includes(searchQuery);
            const inType = item.type.toLowerCase().includes(searchQuery);
            return inText || inDate || inType;
        });
    }

    // 3. Render
    renderCards(filtered);
}

// Render Cards to the Grid
function renderCards(items) {
    notesGrid.innerHTML = '';

    if (items.length === 0) {
        notesGrid.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }

    notesGrid.style.display = 'grid';
    emptyState.style.display = 'none';

    items.forEach((item, idx) => {
        const card = document.createElement('article');
        card.className = 'note-card';
        card.setAttribute('data-id', item.id);
        // Stagger animation delay
        card.style.animationDelay = `${Math.min(idx * 0.05, 0.5)}s`;

        const categoryClass = `type-${item.type.toLowerCase()}`;
        
        card.innerHTML = `
            <div class="note-card-header">
                <span class="note-date">${item.date}</span>
                <span class="type-badge ${categoryClass}">${item.type}</span>
            </div>
            <div class="note-card-body">
                ${item.content_html}
            </div>
            <div class="note-card-footer">
                <button class="tweet-action-btn" onclick="openTweetComposer('${item.id}')">
                    <svg class="x-logo" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                    </svg>
                    <span>Tweet This</span>
                </button>
            </div>
        `;
        notesGrid.appendChild(card);
    });
}

// Open Tweet Composer Modal
window.openTweetComposer = function(id) {
    const item = allUpdates.find(u => u.id === id);
    if (!item) return;

    selectedUpdate = item;

    // Set preview details
    previewTypeBadge.textContent = item.type;
    // Reset classes
    previewTypeBadge.className = 'type-badge';
    previewTypeBadge.classList.add(`type-${item.type.toLowerCase()}`);
    previewDate.textContent = item.date;
    previewContent.textContent = item.content_text;

    // Generate Default Tweet text
    // Twitter link is always counted as 23 characters.
    // The format: "BigQuery [Type] ([Date]): [Snippet] [Link] #BigQuery #GoogleCloud"
    // Let's calculate exactly how many characters we have for [Snippet]
    const hashtags = " #BigQuery #GoogleCloud";
    const prefix = `BigQuery ${item.type} (${item.date}): `;
    
    // We reserve: prefix length + URL length (23) + hashtags length + 1 spaces = length + 23 + hashtags.length + 2
    // Let's make sure it fits safely in 280
    const reservedLen = prefix.length + 23 + hashtags.length + 2; 
    const availableSnippetLen = 280 - reservedLen;

    let snippet = item.content_text;
    if (snippet.length > availableSnippetLen) {
        snippet = snippet.substring(0, availableSnippetLen - 3) + "...";
    }

    const defaultTweetText = `${prefix}"${snippet}"${hashtags} ${item.link}`;

    // Set editor textarea and trigger count
    tweetTextarea.value = defaultTweetText;
    updateCharCount(defaultTweetText.length);

    // Display Modal
    tweetModal.style.display = 'flex';
    tweetModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Lock background scroll
    
    // Focus and select textarea
    setTimeout(() => {
        tweetTextarea.focus();
        tweetTextarea.setSelectionRange(tweetTextarea.value.length, tweetTextarea.value.length);
    }, 100);
};

// Close Tweet Composer Modal
function closeTweetModal() {
    tweetModal.style.display = 'none';
    tweetModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; // Unlock scroll
    selectedUpdate = null;
}

// Handle character count tracking in editor
function handleTweetTextareaInput(e) {
    const text = e.target.value;
    
    // Note: Twitter counts links as exactly 23 characters, regardless of their actual length.
    // Let's implement Twitter-like counting to make it extremely accurate!
    const calculatedLen = calculateTwitterLength(text);
    updateCharCount(calculatedLen);
}

// Accurately calculate tweet length accounting for Twitter's 23-char link policy
function calculateTwitterLength(text) {
    // Very simple URL matching regex
    const urlRegex = /https?:\/\/[^\s]+/g;
    let urlMatches = text.match(urlRegex) || [];
    
    // Remove matches from text to get base text length
    let baseText = text;
    urlMatches.forEach(url => {
        baseText = baseText.replace(url, '');
    });
    
    // Each URL counts as 23 characters
    return baseText.length + (urlMatches.length * 23);
}

function updateCharCount(len) {
    charCounter.textContent = `${len} / 280`;
    
    // Style classes based on closeness to limit
    charCounter.className = 'char-counter';
    if (len > 280) {
        charCounter.classList.add('danger');
        publishTweetBtn.disabled = true;
    } else if (len >= 250) {
        charCounter.classList.add('warning');
        publishTweetBtn.disabled = false;
    } else {
        publishTweetBtn.disabled = false;
    }
}

// Publish Tweet via Twitter Web Intent
function publishTweet() {
    const text = tweetTextarea.value.trim();
    if (!text) return;
    
    const len = calculateTwitterLength(text);
    if (len > 280) return; // Prevent posting if over limit

    // Generate Twitter/X intent URL
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    
    // Open in a new window/tab
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    
    // Close modal
    closeTweetModal();
}
