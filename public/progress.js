// Progress page JavaScript
let progressData = null;
let charts = {};

// Initialize progress page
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

    try {
        initializeProgress();
        setupEventListeners();
        loadProgressData();
    } catch (error) {
        console.error('Initialization error:', error);
        authManager.showToast('Failed to initialize progress page', 'error');
    }
});

class ProgressPage {
    constructor() {
        this.user = null;
        this.charts = charts;
        this.progressData = progressData;
        this.timeframe = 30;
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
        this.loadProgressData();
    }

    checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/login';
            return;
        }
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            this.user = payload;
            document.getElementById('user-name').textContent = payload.firstName || 'User';
        } catch (error) {
            console.error('Invalid token:', error);
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
    }

    setupEventListeners() {
        // Timeframe filter
        document.getElementById('timeframe-filter').addEventListener('change', (e) => {
            this.timeframe = parseInt(e.target.value);
            this.loadProgressData();
        });

        // Add goal button
        document.getElementById('add-goal-btn').addEventListener('click', () => {
            this.openGoalModal();
        });

        // Goal form submission
        document.getElementById('goal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createGoal();
        });

        // User dropdown
        document.getElementById('user-dropdown-btn').addEventListener('click', () => {
            const dropdown = document.getElementById('user-dropdown-menu');
            dropdown.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-dropdown')) {
                document.getElementById('user-dropdown-menu').classList.remove('show');
            }
        });
    }

    async loadProgressData() {
        try {
            this.showLoading(true);
            
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/progress?timeframe=${this.timeframe}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load progress data');
            }

            this.progressData = await response.json();
            this.renderProgressData();
            
        } catch (error) {
            console.error('Error loading progress data:', error);
            this.showError('Failed to load progress data. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    renderProgressData() {
        this.updateStatsOverview();
        this.renderCharts();
        this.renderAchievements();
        this.renderStreaks();
        this.renderRecentActivity();
        this.renderGoals();
    }

    updateStatsOverview() {
        const data = this.progressData;
        
        // Update stat values
        document.getElementById('courses-completed').textContent = data.stats.coursesCompleted || 0;
        document.getElementById('lessons-completed').textContent = data.stats.lessonsCompleted || 0;
        document.getElementById('study-time').textContent = this.formatStudyTime(data.stats.totalStudyTime || 0);
        document.getElementById('current-streak').textContent = data.stats.currentStreak || 0;

        // Update changes
        document.getElementById('courses-change').textContent = `+${data.stats.coursesChange || 0}`;
        document.getElementById('lessons-change').textContent = `+${data.stats.lessonsChange || 0}`;
        document.getElementById('time-change').textContent = `+${this.formatStudyTime(data.stats.timeChange || 0)}`;
        document.getElementById('streak-best').textContent = `Best: ${data.stats.bestStreak || 0} days`;

        // Update change indicators
        this.updateChangeIndicator('courses-change', data.stats.coursesChange);
        this.updateChangeIndicator('lessons-change', data.stats.lessonsChange);
        this.updateChangeIndicator('time-change', data.stats.timeChange);
    }

    updateChangeIndicator(elementId, value) {
        const element = document.getElementById(elementId).parentElement;
        element.classList.remove('positive', 'negative', 'neutral');
        
        if (value > 0) {
            element.classList.add('positive');
            element.querySelector('i').className = 'fas fa-arrow-up';
        } else if (value < 0) {
            element.classList.add('negative');
            element.querySelector('i').className = 'fas fa-arrow-down';
        } else {
            element.classList.add('neutral');
            element.querySelector('i').className = 'fas fa-minus';
        }
    }

    renderCharts() {
        this.renderDailyActivityChart();
        this.renderCategoryPerformanceChart();
        this.renderWeeklyProgressChart();
    }

    renderDailyActivityChart() {
        const ctx = document.getElementById('daily-activity-chart').getContext('2d');
        
        if (this.charts.dailyActivity) {
            this.charts.dailyActivity.destroy();
        }

        const data = this.progressData.dailyActivity || [];
        const labels = data.map(d => new Date(d.date).toLocaleDateString());
        const studyTime = data.map(d => d.studyTime / 60); // Convert to hours
        const lessons = data.map(d => d.lessonsCompleted);

        this.charts.dailyActivity = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Study Time (hours)',
                    data: studyTime,
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y'
                }, {
                    label: 'Lessons Completed',
                    data: lessons,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Study Time (hours)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Lessons Completed'
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });
    }

    renderCategoryPerformanceChart() {
        const ctx = document.getElementById('category-performance-chart').getContext('2d');
        
        if (this.charts.categoryPerformance) {
            this.charts.categoryPerformance.destroy();
        }

        const data = this.progressData.categoryPerformance || [];
        const labels = data.map(d => d.category);
        const progress = data.map(d => d.progress);

        this.charts.categoryPerformance = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Progress (%)',
                    data: progress,
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.2)',
                    pointBackgroundColor: '#4f46e5',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: '#4f46e5'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: {
                            display: false
                        },
                        suggestedMin: 0,
                        suggestedMax: 100
                    }
                }
            }
        });
    }

    renderWeeklyProgressChart() {
        const ctx = document.getElementById('weekly-progress-chart').getContext('2d');
        
        if (this.charts.weeklyProgress) {
            this.charts.weeklyProgress.destroy();
        }

        const data = this.progressData.weeklyProgress || [];
        const labels = data.map(d => `Week ${d.week}`);
        const progress = data.map(d => d.totalHours);

        this.charts.weeklyProgress = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Study Hours',
                    data: progress,
                    backgroundColor: 'rgba(79, 70, 229, 0.8)',
                    borderColor: '#4f46e5',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Hours'
                        }
                    }
                }
            }
        });
    }

    renderAchievements() {
        const container = document.getElementById('achievements-grid');
        const achievements = this.progressData.achievements || [];

        if (achievements.length === 0) {
            container.innerHTML = '<p class="empty-state">No achievements yet. Keep learning to unlock them!</p>';
            return;
        }

        container.innerHTML = achievements.map(achievement => `
            <div class="achievement-card ${achievement.unlocked ? 'unlocked' : ''}">
                <div class="achievement-icon">
                    <i class="fas fa-${achievement.icon}"></i>
                </div>
                <h3 class="achievement-title">${achievement.title}</h3>
                <p class="achievement-description">${achievement.description}</p>
                <div class="achievement-progress">
                    <div class="achievement-progress-bar" style="width: ${achievement.progress}%"></div>
                </div>
                <div class="achievement-status">
                    ${achievement.unlocked ? 'Unlocked!' : `${achievement.current}/${achievement.target}`}
                </div>
            </div>
        `).join('');
    }

    renderStreaks() {
        const data = this.progressData.streaks || {};
        
        document.getElementById('current-streak-display').textContent = `${data.current || 0} days`;
        document.getElementById('best-streak-display').textContent = `${data.best || 0} days`;
        
        this.renderStreakCalendar(data.calendar || []);
    }

    renderStreakCalendar(calendarData) {
        const container = document.getElementById('streak-calendar');
        const today = new Date();
        const startDate = new Date(today.getFullYear(), 0, 1); // Start of year
        
        container.innerHTML = '';
        
        for (let i = 0; i < 365; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayData = calendarData.find(d => 
                new Date(d.date).toDateString() === date.toDateString()
            );
            
            const level = dayData ? Math.min(Math.floor(dayData.studyTime / 30), 4) : 0;
            
            const dayElement = document.createElement('div');
            dayElement.className = `calendar-day level-${level}`;
            dayElement.title = `${date.toDateString()}: ${dayData ? this.formatStudyTime(dayData.studyTime) : 'No activity'}`;
            
            container.appendChild(dayElement);
        }
    }

    renderRecentActivity() {
        const container = document.getElementById('activity-timeline');
        const activities = this.progressData.recentActivity || [];

        if (activities.length === 0) {
            container.innerHTML = '<p class="empty-state">No recent activity</p>';
            return;
        }

        container.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon ${activity.type}">
                    <i class="fas fa-${this.getActivityIcon(activity.type)}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-description">${activity.description}</div>
                    <div class="activity-time">${this.formatTimeAgo(activity.timestamp)}</div>
                </div>
            </div>
        `).join('');
    }

    renderGoals() {
        const container = document.getElementById('goals-container');
        const goals = this.progressData.goals || [];

        if (goals.length === 0) {
            container.innerHTML = '<p class="empty-state">No goals set. Create your first learning goal!</p>';
            return;
        }

        container.innerHTML = goals.map(goal => `
            <div class="goal-card">
                <div class="goal-header">
                    <h3 class="goal-title">${goal.title}</h3>
                    <div class="goal-menu">
                        <button class="goal-menu-btn" onclick="progressPage.toggleGoalMenu('${goal._id}')">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                    </div>
                </div>
                <div class="goal-info">
                    <span>Target: ${goal.target}</span>
                    <span>Deadline: ${new Date(goal.deadline).toLocaleDateString()}</span>
                </div>
                <div class="goal-progress">
                    <div class="goal-progress-header">
                        <span>Progress</span>
                        <span>${goal.current}/${goal.target} (${Math.round((goal.current / goal.target) * 100)}%)</span>
                    </div>
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${Math.min((goal.current / goal.target) * 100, 100)}%"></div>
                    </div>
                </div>
                <div class="goal-status ${goal.status}">
                    ${goal.status}
                </div>
            </div>
        `).join('');
    }

    getActivityIcon(type) {
        const icons = {
            lesson: 'play-circle',
            course: 'graduation-cap',
            chat: 'robot',
            achievement: 'trophy'
        };
        return icons[type] || 'circle';
    }

    formatStudyTime(minutes) {
        if (minutes < 60) {
            return `${minutes}m`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }

    formatTimeAgo(timestamp) {
        const now = new Date();
        const time = new Date(timestamp);
        const diffInSeconds = Math.floor((now - time) / 1000);
        
        if (diffInSeconds < 60) return 'Just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    }

    openGoalModal() {
        document.getElementById('goal-modal').style.display = 'block';
    }

    closeGoalModal() {
        document.getElementById('goal-modal').style.display = 'none';
        document.getElementById('goal-form').reset();
    }

    async createGoal() {
        try {
            const formData = new FormData(document.getElementById('goal-form'));
            const goalData = {
                title: formData.get('goal-title'),
                type: formData.get('goal-type'),
                target: parseInt(formData.get('goal-target')),
                deadline: formData.get('goal-deadline')
            };

            const token = localStorage.getItem('token');
            const response = await fetch('/api/goals', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(goalData)
            });

            if (!response.ok) {
                throw new Error('Failed to create goal');
            }

            this.showToast('Goal created successfully!', 'success');
            this.closeGoalModal();
            this.loadProgressData(); // Refresh data
            
        } catch (error) {
            console.error('Error creating goal:', error);
            this.showToast('Failed to create goal. Please try again.', 'error');
        }
    }

    toggleGoalMenu(goalId) {
        // Implementation for goal menu actions (edit, delete, etc.)
        console.log('Toggle goal menu for:', goalId);
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        if (show) {
            loading.classList.remove('hidden');
        } else {
            loading.classList.add('hidden');
        }
    }

    showError(message) {
        this.showToast(message, 'error');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toast-container');
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// Global functions
function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login';
}

function closeGoalModal() {
    if (window.progressPage) {
        window.progressPage.closeGoalModal();
    }
}

// Initialize progress page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.progressPage = new ProgressPage();
});
