/**
 * Focus Shield - Distraction Blocker
 * Productivity Tool #4
 */

// State
let focusDuration = 25; // minutes
let focusTask = '';
let blockedSites = JSON.parse(localStorage.getItem('focusShield_blockedSites')) || [
    'reddit.com', 'twitter.com', 'facebook.com', 'instagram.com',
    'youtube.com', 'tiktok.com', 'netflix.com', 'twitch.tv'
];
let sessionHistory = JSON.parse(localStorage.getItem('focusShield_history')) || [];
let stats = JSON.parse(localStorage.getItem('focusShield_stats')) || {
    totalSessions: 0,
    totalMinutes: 0,
    streak: 0,
    lastSessionDate: null,
    bestSession: 0
};

// Timer State
let timerInterval = null;
let timeRemaining = 0;
let isRunning = false;

// Focus Quotes
const quotes = [
    "Fokus ist der Schlüssel zum Erfolg.",
    "Ein Moment der Konzentration ist mehr wert als Stunden der Zerstreuung.",
    "Der erfolgreiche Krieger ist der durchschnittliche Mann mit fokussiertem Geist.",
    "Wo Fokus geht, fließt Energie.",
    "Tue weniger, aber tue es besser.",
    "Konzentration bringt Klarheit.",
    "Ein fokussierter Geist ist ein mächtiges Werkzeug."
];

// DOM Elements
const presetBtns = document.querySelectorAll('.preset-btn');
const customTimeSlider = document.getElementById('custom-time');
const customTimeDisplay = document.getElementById('custom-time-display');
const taskInput = document.getElementById('focus-task-input');
const startBtn = document.getElementById('start-focus-btn');
const exitBtn = document.getElementById('exit-focus-btn');
const focusOverlay = document.getElementById('focus-overlay');
const timerDisplay = document.getElementById('focus-timer');
const currentTaskName = document.getElementById('current-task-name');
const focusQuote = document.getElementById('focus-quote');

// Initialize
function init() {
    renderBlockedSites();
    renderHistory();
    updateStatsDisplay();
    setupEventListeners();
    
    // Check if there's an active session
    const activeSession = JSON.parse(localStorage.getItem('focusShield_activeSession'));
    if (activeSession && activeSession.endTime > Date.now()) {
        restoreSession(activeSession);
    }
}

// Event Listeners
function setupEventListeners() {
    // Preset buttons
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            focusDuration = parseInt(btn.dataset.minutes);
            customTimeSlider.value = focusDuration;
            customTimeDisplay.textContent = `${focusDuration} Minuten`;
        });
    });
    
    // Custom time slider
    customTimeSlider.addEventListener('input', (e) => {
        focusDuration = parseInt(e.target.value);
        customTimeDisplay.textContent = `${focusDuration} Minuten`;
        presetBtns.forEach(b => b.classList.remove('active'));
    });
    
    // Start button
    startBtn.addEventListener('click', startFocusSession);
    
    // Exit button
    exitBtn.addEventListener('click', endSession);
    
    // Blocklist toggle
    document.getElementById('toggle-blocklist').addEventListener('click', () => {
        const content = document.getElementById('blocklist-content');
        content.classList.toggle('collapsed');
    });
    
    // Add site
    document.getElementById('add-site-btn').addEventListener('click', addBlockedSite);
    document.getElementById('new-site-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addBlockedSite();
    });
}

// Start Focus Session
function startFocusSession() {
    focusTask = taskInput.value.trim() || 'Unbenannte Session';
    timeRemaining = focusDuration * 60; // Convert to seconds
    
    // Show overlay
    focusOverlay.classList.remove('hidden');
    currentTaskName.textContent = focusTask;
    focusQuote.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    
    // Update timer display
    updateTimerDisplay();
    
    // Start countdown
    isRunning = true;
    timerInterval = setInterval(tick, 1000);
    
    // Save active session
    saveActiveSession();
    
    // Request notification permission
    if (Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

// Restore Session (after page reload)
function restoreSession(session) {
    focusTask = session.task;
    focusDuration = session.duration;
    timeRemaining = Math.floor((session.endTime - Date.now()) / 1000);
    
    if (timeRemaining > 0) {
        focusOverlay.classList.remove('hidden');
        currentTaskName.textContent = focusTask;
        focusQuote.textContent = quotes[Math.floor(Math.random() * quotes.length)];
        updateTimerDisplay();
        isRunning = true;
        timerInterval = setInterval(tick, 1000);
    } else {
        localStorage.removeItem('focusShield_activeSession');
    }
}

// Timer Tick
function tick() {
    timeRemaining--;
    updateTimerDisplay();
    saveActiveSession();
    
    if (timeRemaining <= 0) {
        completeSession();
    }
}

// Update Timer Display
function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    // Update page title
    document.title = isRunning 
        ? `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} - Focus Shield`
        : 'Focus Shield - Distraction Blocker';
}

// Save Active Session
function saveActiveSession() {
    const session = {
        task: focusTask,
        duration: focusDuration,
        endTime: Date.now() + (timeRemaining * 1000)
    };
    localStorage.setItem('focusShield_activeSession', JSON.stringify(session));
}

// Complete Session
function completeSession() {
    clearInterval(timerInterval);
    isRunning = false;
    
    // Calculate actual duration
    const actualMinutes = focusDuration - Math.floor(timeRemaining / 60);
    
    // Add to history
    addToHistory(focusTask, actualMinutes, true);
    
    // Update stats
    updateStats(actualMinutes);
    
    // Show notification
    showNotification('🎉 Focus Session abgeschlossen!', `Gut gemacht! Du hast ${actualMinutes} Minuten fokussiert gearbeitet.`);
    
    // Cleanup
    localStorage.removeItem('focusShield_activeSession');
    focusOverlay.classList.add('hidden');
    document.title = 'Focus Shield - Distraction Blocker';
    
    // Reset
    taskInput.value = '';
}

// End Session Early
function endSession() {
    if (!confirm('Möchtest du die Session wirklich beenden?')) return;
    
    clearInterval(timerInterval);
    isRunning = false;
    
    const actualMinutes = focusDuration - Math.floor(timeRemaining / 60);
    
    if (actualMinutes >= 5) {
        addToHistory(focusTask, actualMinutes, false);
        updateStats(actualMinutes);
    }
    
    localStorage.removeItem('focusShield_activeSession');
    focusOverlay.classList.add('hidden');
    document.title = 'Focus Shield - Distraction Blocker';
}

// Add to History
function addToHistory(task, minutes, completed) {
    const entry = {
        id: Date.now(),
        task,
        minutes,
        completed,
        date: new Date().toISOString()
    };
    
    sessionHistory.unshift(entry);
    if (sessionHistory.length > 50) sessionHistory.pop();
    
    localStorage.setItem('focusShield_history', JSON.stringify(sessionHistory));
    renderHistory();
}

// Update Stats
function updateStats(minutes) {
    stats.totalSessions++;
    stats.totalMinutes += minutes;
    stats.bestSession = Math.max(stats.bestSession, minutes);
    
    // Update streak
    const today = new Date().toDateString();
    const lastDate = stats.lastSessionDate ? new Date(stats.lastSessionDate).toDateString() : null;
    
    if (lastDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (lastDate === yesterday.toDateString()) {
            stats.streak++;
        } else {
            stats.streak = 1;
        }
        stats.lastSessionDate = new Date().toISOString();
    }
    
    localStorage.setItem('focusShield_stats', JSON.stringify(stats));
    updateStatsDisplay();
}

// Update Stats Display
function updateStatsDisplay() {
    document.getElementById('stat-sessions').textContent = stats.totalSessions;
    document.getElementById('stat-hours').textContent = Math.floor(stats.totalMinutes / 60);
    document.getElementById('stat-streak').textContent = stats.streak;
    document.getElementById('stat-best').textContent = stats.bestSession;
}

// Render History
function renderHistory() {
    const container = document.getElementById('history-list');
    
    if (sessionHistory.length === 0) {
        container.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-clock"></i>
                <p>Noch keine Sessions. Starte deine erste Focus Session!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = sessionHistory.slice(0, 10).map(entry => {
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
        const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="history-item">
                <div class="history-icon">${entry.completed ? '✅' : '⏹️'}</div>
                <div class="history-details">
                    <div class="history-task">${escapeHtml(entry.task)}</div>
                    <div class="history-meta">${dateStr} • ${timeStr}</div>
                </div>
                <div class="history-duration">${entry.minutes} min</div>
            </div>
        `;
    }).join('');
}

// Blocked Sites Management
function renderBlockedSites() {
    const container = document.getElementById('blocked-sites');
    
    container.innerHTML = blockedSites.map(site => `
        <span class="site-tag">
            ${escapeHtml(site)}
            <button onclick="removeBlockedSite('${site}')">✕</button>
        </span>
    `).join('');
}

function addBlockedSite() {
    const input = document.getElementById('new-site-input');
    let site = input.value.trim().toLowerCase();
    
    if (!site) return;
    
    // Remove protocol
    site = site.replace(/^(https?:\/\/)?(www\.)?/, '');
    // Remove path
    site = site.split('/')[0];
    
    if (!blockedSites.includes(site)) {
        blockedSites.push(site);
        localStorage.setItem('focusShield_blockedSites', JSON.stringify(blockedSites));
        renderBlockedSites();
    }
    
    input.value = '';
}

function removeBlockedSite(site) {
    blockedSites = blockedSites.filter(s => s !== site);
    localStorage.setItem('focusShield_blockedSites', JSON.stringify(blockedSites));
    renderBlockedSites();
}

// Expose to global scope
window.removeBlockedSite = removeBlockedSite;

// Show Notification
function showNotification(title, body) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: 'https://cdn-icons-png.flaticon.com/512/2928/2928929.png'
        });
    }
}

// Helper
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Start
init();

// Warn before closing during active session
window.addEventListener('beforeunload', (e) => {
    if (isRunning) {
        e.preventDefault();
        e.returnValue = '';
    }
});
