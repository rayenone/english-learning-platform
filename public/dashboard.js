// Dashboard JavaScript
let currentSection = 'dashboard';

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication using shared auth manager
    if (!authManager.requireAuth()) {
        return;
    }
    
    // Get current user
    const user = await authManager.getCurrentUser();
    if (!user) {
        authManager.requireAuth();
        return;
    }
    
    initializeDashboard();
    setupEventListeners();
    loadUserData();
});

// Initialize dashboard functionality
function initializeDashboard() {
    // Setup navigation
    setupNavigation();
    
    // Setup user dropdown
    setupUserDropdown();
    
    // Load initial data
    loadDashboardData();
}

// Setup event listeners
function setupEventListeners() {
    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.getAttribute('href').substring(1);
            showSection(section);
        });
    });

    // Chat functionality
    setupChatEventListeners();
    
    // Course filters
    setupCourseFilters();
    
    // Progress filters
    setupProgressFilters();
}

// Setup navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active class from all links
            navLinks.forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            e.target.classList.add('active');
            
            // Show corresponding section
            const section = e.target.getAttribute('href').substring(1);
            showSection(section);
        });
    });
}

// Show specific section
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
        currentSection = sectionName;
        
        // Load section-specific data
        loadSectionData(sectionName);
    }
}

// Load section-specific data
function loadSectionData(section) {
    switch(section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'courses':
            loadAllCourses();
            break;
        case 'chat':
            loadChatData();
            break;
        case 'progress':
            loadProgressData();
            break;
    }
}

// Setup user dropdown
function setupUserDropdown() {
    const userBtn = document.getElementById('user-dropdown-btn');
    const dropdownMenu = document.getElementById('user-dropdown-menu');
    
    userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.toggle('show');
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
        dropdownMenu.classList.remove('show');
    });
}

// Load user data
async function loadUserData() {
    try {
        const response = await apiRequest('/auth/me');
        currentUser = response.user;
        
        // Update UI with user info
        document.getElementById('user-name').textContent = currentUser.firstName;
        document.getElementById('welcome-name').textContent = currentUser.firstName;
        
    } catch (error) {
        console.error('Failed to load user data:', error);
        logout();
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        showLoading();
        const response = await apiRequest('/users/dashboard');
        
        // Update stats
        updateDashboardStats(response.stats);
        
        // Update continue learning section
        updateContinueLearning(response.recommendedCourses);
        
        // Update recommended courses
        updateRecommendedCourses(response.recommendedCourses);
        
        // Update recent activity
        updateRecentActivity(response.recentActivity);
        
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        showToast('Failed to load dashboard data', 'error');
    } finally {
        hideLoading();
    }
}

// Update dashboard stats
function updateDashboardStats(stats) {
    document.getElementById('total-courses').textContent = stats.totalCourses || 0;
    document.getElementById('total-lessons').textContent = stats.totalLessons || 0;
    document.getElementById('study-time').textContent = formatStudyTime(stats.totalStudyTime || 0);
    document.getElementById('current-streak').textContent = stats.currentStreak || 0;
}

// Format study time
function formatStudyTime(minutes) {
    if (minutes < 60) {
        return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

// Update continue learning section
function updateContinueLearning(courses) {
    const container = document.getElementById('continue-learning');
    
    if (!courses || courses.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-book-open"></i>
                <h3>Start Your Learning Journey</h3>
                <p>Browse our courses to begin learning English</p>
                <button class="btn btn-primary" onclick="showSection('courses')">Browse Courses</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = courses.slice(0, 3).map(course => `
        <div class="continue-card" onclick="openCourse('${course._id}')">
            <div class="continue-progress">
                <div class="continue-progress-bar" style="width: ${getRandomProgress()}%"></div>
            </div>
            <div class="continue-content">
                <h3 class="continue-title">${course.title}</h3>
                <div class="continue-meta">
                    <span><i class="fas fa-play-circle"></i> Continue</span>
                    <span>${course.level}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Update recommended courses
function updateRecommendedCourses(courses) {
    const container = document.getElementById('recommended-courses');
    
    if (!courses || courses.length === 0) {
        container.innerHTML = '<p>No recommendations available</p>';
        return;
    }
    
    container.innerHTML = courses.slice(0, 6).map(course => `
        <div class="course-card" onclick="openCourse('${course._id}')">
            <div class="course-thumbnail">
                <i class="fas fa-${getCourseIcon(course.category)}"></i>
            </div>
            <div class="course-content">
                <span class="course-level">${course.level}</span>
                <h3 class="course-title">${course.title}</h3>
                <p class="course-description">${course.description}</p>
                <div class="course-meta">
                    <span><i class="fas fa-clock"></i> ${course.totalDuration || 0} min</span>
                    <span><i class="fas fa-play-circle"></i> ${course.totalLessons || 0} lessons</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Update recent activity
function updateRecentActivity(activities) {
    const container = document.getElementById('recent-activity');
    
    if (!activities || activities.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-history"></i>
                <p>No recent activity</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas fa-play-circle"></i>
            </div>
            <div class="activity-content">
                <div class="activity-title">Completed lesson</div>
                <div class="activity-time">${formatTimeAgo(activity.completedAt)}</div>
            </div>
        </div>
    `).join('');
}

// Load all courses
async function loadAllCourses() {
    try {
        showLoading();
        const response = await apiRequest('/courses');
        displayAllCourses(response.courses);
    } catch (error) {
        console.error('Failed to load courses:', error);
        showToast('Failed to load courses', 'error');
    } finally {
        hideLoading();
    }
}

// Display all courses
function displayAllCourses(courses) {
    const container = document.getElementById('all-courses-grid');
    
    if (!courses || courses.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-book"></i>
                <h3>No courses available</h3>
                <p>Check back later for new courses</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = courses.map(course => `
        <div class="course-card" onclick="openCourse('${course._id}')">
            <div class="course-thumbnail">
                <i class="fas fa-${getCourseIcon(course.category)}"></i>
            </div>
            <div class="course-content">
                <span class="course-level">${course.level}</span>
                <h3 class="course-title">${course.title}</h3>
                <p class="course-description">${course.description}</p>
                <div class="course-meta">
                    <span><i class="fas fa-clock"></i> ${course.totalDuration || 0} min</span>
                    <span><i class="fas fa-play-circle"></i> ${course.totalLessons || 0} lessons</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Setup course filters
function setupCourseFilters() {
    const levelFilter = document.getElementById('level-filter');
    const categoryFilter = document.getElementById('category-filter');
    
    if (levelFilter) {
        levelFilter.addEventListener('change', filterCourses);
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterCourses);
    }
}

// Filter courses
function filterCourses() {
    const level = document.getElementById('level-filter').value;
    const category = document.getElementById('category-filter').value;
    
    let query = '/courses?';
    if (level) query += `level=${level}&`;
    if (category) query += `category=${category}&`;
    
    apiRequest(query)
        .then(response => displayAllCourses(response.courses))
        .catch(error => {
            console.error('Failed to filter courses:', error);
            showToast('Failed to filter courses', 'error');
        });
}

// Chat functionality
function setupChatEventListeners() {
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const clearChatBtn = document.getElementById('clear-chat');
    
    if (chatInput && sendBtn) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
        
        sendBtn.addEventListener('click', sendMessage);
    }
    
    if (voiceBtn) {
        voiceBtn.addEventListener('click', toggleVoiceRecording);
    }
    
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', clearChatHistory);
    }
}

// Load chat data
async function loadChatData() {
    try {
        // Load conversation starters
        const startersResponse = await apiRequest('/chat/starters');
        displayConversationStarters(startersResponse.starters);
        
        // Load chat history
        const historyResponse = await apiRequest('/chat/history');
        displayChatHistory(historyResponse.history);
        
    } catch (error) {
        console.error('Failed to load chat data:', error);
    }
}

// Display conversation starters
function displayConversationStarters(starters) {
    const container = document.getElementById('conversation-starters');
    
    if (!starters || starters.length === 0) {
        container.innerHTML = '<p>No conversation starters available</p>';
        return;
    }
    
    container.innerHTML = starters.map(starter => `
        <div class="starter-item" onclick="sendPresetMessage('${starter}')">
            ${starter}
        </div>
    `).join('');
}

// Display chat history
function displayChatHistory(history) {
    const container = document.getElementById('chat-messages');
    
    // Keep the welcome message and add history
    const welcomeMessage = container.querySelector('.message.ai');
    container.innerHTML = '';
    
    if (welcomeMessage) {
        container.appendChild(welcomeMessage);
    }
    
    if (history && history.length > 0) {
        history.reverse().forEach(chat => {
            addMessageToChat(chat.message, 'user');
            addMessageToChat(chat.response, 'ai');
        });
    }
    
    scrollChatToBottom();
}

// Send message
async function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addMessageToChat(message, 'user');
    input.value = '';
    
    try {
        // Send to API
        const response = await apiRequest('/chat/message', {
            method: 'POST',
            body: JSON.stringify({ message, type: 'text' })
        });
        
        // Add AI response to chat
        addMessageToChat(response.response, 'ai');
        
    } catch (error) {
        console.error('Failed to send message:', error);
        addMessageToChat('Sorry, I encountered an error. Please try again.', 'ai');
    }
    
    scrollChatToBottom();
}

// Send preset message
function sendPresetMessage(message) {
    document.getElementById('chat-input').value = message;
    sendMessage();
}

// Add message to chat
function addMessageToChat(message, type) {
    const container = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <div class="message-content">
            <p>${message}</p>
        </div>
    `;
    container.appendChild(messageDiv);
}

// Scroll chat to bottom
function scrollChatToBottom() {
    const container = document.getElementById('chat-messages');
    container.scrollTop = container.scrollHeight;
}

// Toggle voice recording
function toggleVoiceRecording() {
    const voiceBtn = document.getElementById('voice-btn');
    
    if (voiceBtn.classList.contains('recording')) {
        // Stop recording
        voiceBtn.classList.remove('recording');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        showToast('Voice recording stopped', 'info');
    } else {
        // Start recording
        voiceBtn.classList.add('recording');
        voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
        showToast('Voice recording started', 'info');
    }
}

// Clear chat history
async function clearChatHistory() {
    try {
        await apiRequest('/chat/history', { method: 'DELETE' });
        
        // Clear chat messages except welcome message
        const container = document.getElementById('chat-messages');
        container.innerHTML = `
            <div class="message ai">
                <div class="message-content">
                    <p>Hello! I'm your AI English tutor. How can I help you improve your English today?</p>
                </div>
            </div>
        `;
        
        showToast('Chat history cleared', 'success');
    } catch (error) {
        console.error('Failed to clear chat history:', error);
        showToast('Failed to clear chat history', 'error');
    }
}

// Setup progress filters
function setupProgressFilters() {
    const timeframeFilter = document.getElementById('progress-timeframe');
    
    if (timeframeFilter) {
        timeframeFilter.addEventListener('change', loadProgressData);
    }
}

// Load progress data
async function loadProgressData() {
    try {
        showLoading();
        const timeframe = document.getElementById('progress-timeframe')?.value || '30';
        
        const [analyticsResponse, achievementsResponse] = await Promise.all([
            apiRequest(`/users/analytics?timeframe=${timeframe}`),
            apiRequest('/users/achievements')
        ]);
        
        // Update charts (placeholder for now)
        updateProgressCharts(analyticsResponse);
        
        // Update achievements
        updateAchievements(achievementsResponse.achievements);
        
    } catch (error) {
        console.error('Failed to load progress data:', error);
        showToast('Failed to load progress data', 'error');
    } finally {
        hideLoading();
    }
}

// Update progress charts (placeholder)
function updateProgressCharts(data) {
    // This would integrate with a charting library like Chart.js
    console.log('Progress data:', data);
}

// Update achievements
function updateAchievements(achievements) {
    const container = document.getElementById('achievements-grid');
    
    if (!achievements || achievements.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-trophy"></i>
                <p>No achievements yet</p>
                <p>Keep learning to earn your first badge!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = achievements.map(achievement => `
        <div class="achievement-card ${achievement.earned ? 'earned' : ''}">
            <div class="achievement-icon">${achievement.icon}</div>
            <h4 class="achievement-title">${achievement.title}</h4>
            <p class="achievement-description">${achievement.description}</p>
        </div>
    `).join('');
}

// Utility functions
function getCourseIcon(category) {
    const icons = {
        'grammar': 'book',
        'vocabulary': 'spell-check',
        'conversation': 'comments',
        'business': 'briefcase',
        'academic': 'graduation-cap',
        'pronunciation': 'microphone',
        'listening': 'headphones',
        'writing': 'pen',
        'reading': 'book-open'
    };
    return icons[category] || 'book';
}

function getRandomProgress() {
    return Math.floor(Math.random() * 80) + 10; // 10-90%
}

function formatTimeAgo(date) {
    const now = new Date();
    const past = new Date(date);
    const diffInMinutes = Math.floor((now - past) / (1000 * 60));
    
    if (diffInMinutes < 60) {
        return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
        const hours = Math.floor(diffInMinutes / 60);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
        const days = Math.floor(diffInMinutes / 1440);
        return `${days} day${days > 1 ? 's' : ''} ago`;
    }
}

function openCourse(courseId) {
    // This would navigate to the course page
    showToast('Course page coming soon!', 'info');
}

function showLoading() {
    document.getElementById('loading')?.classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loading')?.classList.add('hidden');
}

function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

function logout() {
    localStorage.removeItem('authToken');
    window.location.href = '/';
}

// API helper function
async function apiRequest(endpoint, options = {}) {
    const config = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        },
        ...options
    };

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API request error:', error);
        throw error;
    }
}

// Export functions for global access
window.logout = logout;
window.openCourse = openCourse;
window.sendPresetMessage = sendPresetMessage;
