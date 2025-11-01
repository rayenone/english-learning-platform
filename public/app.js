// Homepage JavaScript - Multi-page structure
// Global variables
let currentUser = null;
let authToken = localStorage.getItem('token'); // Updated to match other pages

// API Base URL
const API_BASE = '/api';

// DOM Elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const loading = document.getElementById('loading');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadCourses();
    
    // Check if user is logged in
    if (authToken) {
        getCurrentUser();
    }
});

// Initialize application
function initializeApp() {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Navbar scroll effect
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
        } else {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
        }
    });
}

// Setup event listeners
function setupEventListeners() {
    // Navigation toggle
    if (navToggle) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }

    // Course grid clicks
    const coursesGrid = document.getElementById('courses-grid');
    if (coursesGrid) {
        coursesGrid.addEventListener('click', (e) => {
            const courseCard = e.target.closest('.course-card');
            if (courseCard && courseCard.dataset.courseId) {
                viewCourse(courseCard.dataset.courseId);
            }
        });
    }
}

// Authentication functions (removed modal-based auth since we now use separate pages)

async function getCurrentUser() {
    try {
        const response = await fetch(`${API_BASE}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUIForLoggedInUser();
        } else {
            // Token is invalid, remove it
            localStorage.removeItem('token');
            authToken = null;
        }
    } catch (error) {
        console.error('Get user error:', error);
    }
}

function updateUIForLoggedInUser() {
    if (currentUser) {
        // Update navigation - navigation is now handled by links, not buttons
        const navAuth = document.querySelector('.nav-auth');
        if (navAuth) {
            navAuth.innerHTML = `
                <span class="nav-user">Welcome, ${currentUser.firstName}!</span>
                <a href="/dashboard" class="btn btn-primary">Dashboard</a>
                <button class="btn btn-outline" onclick="logout()">Logout</button>
            `;
        }
    }
}

function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    showToast('Logged out successfully', 'success');
    
    // Reset navigation to original state
    const navAuth = document.querySelector('.nav-auth');
    if (navAuth) {
        navAuth.innerHTML = `
            <a href="/login" class="btn btn-outline">Login</a>
            <a href="/register" class="btn btn-primary">Sign Up</a>
        `;
    }
}

// Load courses for preview
async function loadCourses() {
    try {
        const response = await fetch(`${API_BASE}/courses?limit=6`);
        const data = await response.json();
        
        if (response.ok) {
            displayCourses(data.courses);
        }
    } catch (error) {
        console.error('Load courses error:', error);
    }
}

function displayCourses(courses) {
    const coursesGrid = document.getElementById('courses-grid');
    
    if (courses.length === 0) {
        coursesGrid.innerHTML = `
            <div class="course-card">
                <div class="course-thumbnail">
                    <i class="fas fa-book"></i>
                </div>
                <div class="course-content">
                    <span class="course-level">Beginner</span>
                    <h3 class="course-title">English Fundamentals</h3>
                    <p class="course-description">Master the basics of English grammar, vocabulary, and pronunciation.</p>
                    <div class="course-meta">
                        <span><i class="fas fa-clock"></i> 8 hours</span>
                        <span><i class="fas fa-play-circle"></i> 24 lessons</span>
                    </div>
                </div>
            </div>
            <div class="course-card">
                <div class="course-thumbnail">
                    <i class="fas fa-comments"></i>
                </div>
                <div class="course-content">
                    <span class="course-level">Intermediate</span>
                    <h3 class="course-title">Conversation Skills</h3>
                    <p class="course-description">Improve your speaking confidence with practical conversation practice.</p>
                    <div class="course-meta">
                        <span><i class="fas fa-clock"></i> 6 hours</span>
                        <span><i class="fas fa-play-circle"></i> 18 lessons</span>
                    </div>
                </div>
            </div>
            <div class="course-card">
                <div class="course-thumbnail">
                    <i class="fas fa-briefcase"></i>
                </div>
                <div class="course-content">
                    <span class="course-level">Advanced</span>
                    <h3 class="course-title">Business English</h3>
                    <p class="course-description">Professional English for workplace communication and presentations.</p>
                    <div class="course-meta">
                        <span><i class="fas fa-clock"></i> 10 hours</span>
                        <span><i class="fas fa-play-circle"></i> 30 lessons</span>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    coursesGrid.innerHTML = courses.map(course => `
        <div class="course-card" data-course-id="${course._id}">
            <div class="course-thumbnail">
                ${course.thumbnail ? 
                    `<img src="${course.thumbnail}" alt="${course.title}">` : 
                    `<i class="fas fa-${getCourseIcon(course.category)}"></i>`
                }
            </div>
            <div class="course-content">
                <span class="course-level">${course.level}</span>
                <h3 class="course-title">${course.title}</h3>
                <p class="course-description">${course.description}</p>
                <div class="course-meta">
                    <span><i class="fas fa-clock"></i> ${course.totalDuration} min</span>
                    <span><i class="fas fa-play-circle"></i> ${course.totalLessons} lessons</span>
                </div>
            </div>
        </div>
    `).join('');
}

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

function viewCourse(courseId) {
    if (currentUser) {
        window.location.href = `/course/${courseId}`;
    } else {
        showToast('Please sign up to access courses', 'warning');
        // Redirect to registration page instead of modal
        setTimeout(() => {
            window.location.href = '/register';
        }, 1500);
    }
}

// Utility functions
function showLoading() {
    if (loading) {
        loading.classList.remove('hidden');
    }
}

function hideLoading() {
    if (loading) {
        loading.classList.add('hidden');
    }
}

function showToast(message, type = 'info') {
    // Create toast container if it doesn't exist
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
        `;
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : type === 'warning' ? '#ff9800' : '#2196F3'};
        color: white;
        padding: 12px 20px;
        margin-bottom: 10px;
        border-radius: 4px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease;
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 5000);
}

// Export functions for global access
window.logout = logout;
window.viewCourse = viewCourse;
