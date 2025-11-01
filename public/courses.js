// Courses page JavaScript
let courses = [];
let filteredCourses = [];
let currentPage = 1;
const coursesPerPage = 9;

// Initialize courses page
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Check if user is logged in (optional for courses page)
        if (authManager.isAuthenticated()) {
            await authManager.getCurrentUser();
        }

        initializeCourses();
        setupEventListeners();
        loadCourses();
    } catch (error) {
        console.error('Initialization error:', error);
        authManager.showToast('Failed to load courses', 'error');
    }
});

class CoursesPage {
    constructor() {
        this.courses = [];
        this.filteredCourses = [];
        this.currentPage = 1;
        this.coursesPerPage = 12;
        this.filters = {
            level: '',
            category: '',
            sort: 'createdAt'
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadCourses();
    }

    setupEventListeners() {
        // Filter event listeners
        document.getElementById('level-filter').addEventListener('change', (e) => {
            this.filters.level = e.target.value;
            this.applyFilters();
        });

        document.getElementById('category-filter').addEventListener('change', (e) => {
            this.filters.category = e.target.value;
            this.applyFilters();
        });

        document.getElementById('sort-filter').addEventListener('change', (e) => {
            this.filters.sort = e.target.value;
            this.applyFilters();
        });

        document.getElementById('clear-filters').addEventListener('click', () => {
            this.clearFilters();
        });

        // Course card click handlers will be added dynamically
    }

    async loadCourses() {
        try {
            this.showLoading(true);
            
            const response = await fetch('/api/courses');
            if (!response.ok) {
                throw new Error('Failed to load courses');
            }
            
            this.courses = await response.json();
            this.filteredCourses = [...this.courses];
            this.applyFilters();
            
        } catch (error) {
            console.error('Error loading courses:', error);
            this.showError('Failed to load courses. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    applyFilters() {
        let filtered = [...this.courses];

        // Apply level filter
        if (this.filters.level) {
            filtered = filtered.filter(course => 
                course.level.toLowerCase() === this.filters.level.toLowerCase()
            );
        }

        // Apply category filter
        if (this.filters.category) {
            filtered = filtered.filter(course => 
                course.category.toLowerCase() === this.filters.category.toLowerCase()
            );
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch (this.filters.sort) {
                case 'title':
                    return a.title.localeCompare(b.title);
                case 'difficulty':
                    const levelOrder = ['beginner', 'elementary', 'intermediate', 'upper-intermediate', 'advanced', 'proficient'];
                    return levelOrder.indexOf(a.level.toLowerCase()) - levelOrder.indexOf(b.level.toLowerCase());
                case 'duration':
                    return (a.estimatedDuration || 0) - (b.estimatedDuration || 0);
                case 'popularity':
                    return (b.enrolledStudents || 0) - (a.enrolledStudents || 0);
                case 'createdAt':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });

        this.filteredCourses = filtered;
        this.currentPage = 1;
        this.renderCourses();
        this.renderPagination();
        this.updateResultsCount();
    }

    clearFilters() {
        this.filters = {
            level: '',
            category: '',
            sort: 'createdAt'
        };

        document.getElementById('level-filter').value = '';
        document.getElementById('category-filter').value = '';
        document.getElementById('sort-filter').value = 'createdAt';

        this.applyFilters();
    }

    renderCourses() {
        const coursesGrid = document.getElementById('courses-grid');
        
        if (this.filteredCourses.length === 0) {
            coursesGrid.innerHTML = this.renderEmptyState();
            return;
        }

        const startIndex = (this.currentPage - 1) * this.coursesPerPage;
        const endIndex = startIndex + this.coursesPerPage;
        const coursesToShow = this.filteredCourses.slice(startIndex, endIndex);

        coursesGrid.innerHTML = coursesToShow.map(course => this.renderCourseCard(course)).join('');
        
        // Add click event listeners to course cards
        coursesGrid.querySelectorAll('.course-card').forEach((card, index) => {
            const courseId = coursesToShow[index]._id;
            card.addEventListener('click', () => this.openCourse(courseId));
        });
    }

    renderCourseCard(course) {
        const levelColors = {
            'beginner': '#10b981',
            'elementary': '#3b82f6',
            'intermediate': '#f59e0b',
            'upper-intermediate': '#ef4444',
            'advanced': '#8b5cf6',
            'proficient': '#6366f1'
        };

        const categoryIcons = {
            'grammar': 'fas fa-book',
            'vocabulary': 'fas fa-spell-check',
            'conversation': 'fas fa-comments',
            'business': 'fas fa-briefcase',
            'academic': 'fas fa-graduation-cap',
            'pronunciation': 'fas fa-microphone',
            'listening': 'fas fa-headphones',
            'writing': 'fas fa-pen',
            'reading': 'fas fa-book-open'
        };

        const icon = categoryIcons[course.category.toLowerCase()] || 'fas fa-book';
        const levelColor = levelColors[course.level.toLowerCase()] || '#6b7280';
        
        return `
            <div class="course-card" data-course-id="${course._id}">
                <div class="course-thumbnail">
                    ${course.thumbnail ? 
                        `<img src="${course.thumbnail}" alt="${course.title}">` :
                        `<i class="${icon}"></i>`
                    }
                    <div class="course-level-badge" style="background-color: ${levelColor}; color: white;">
                        ${course.level}
                    </div>
                </div>
                <div class="course-content">
                    <div class="course-category">
                        ${course.category}
                    </div>
                    <h3 class="course-title">${course.title}</h3>
                    <p class="course-description">${course.description}</p>
                    
                    <div class="course-instructor">
                        <div class="instructor-avatar">
                            <i class="fas fa-user"></i>
                        </div>
                        <div class="instructor-info">
                            <div class="instructor-name">${course.instructor || 'EnglishAI Team'}</div>
                            <div class="instructor-title">English Instructor</div>
                        </div>
                    </div>
                    
                    <div class="course-meta">
                        <span>
                            <i class="fas fa-clock"></i>
                            ${this.formatDuration(course.estimatedDuration)}
                        </span>
                        <span>
                            <i class="fas fa-users"></i>
                            ${course.enrolledStudents || 0} students
                        </span>
                        <div class="course-rating">
                            <div class="stars">
                                ${this.renderStars(course.rating || 4.5)}
                            </div>
                            <span>${(course.rating || 4.5).toFixed(1)}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        let stars = '';
        
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="fas fa-star"></i>';
        }
        
        if (hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        }
        
        const emptyStars = 5 - Math.ceil(rating);
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="far fa-star"></i>';
        }
        
        return stars;
    }

    renderEmptyState() {
        return `
            <div class="empty-state">
                <i class="fas fa-search"></i>
                <h3>No courses found</h3>
                <p>Try adjusting your filters or search criteria</p>
                <button class="btn btn-primary" onclick="coursesPage.clearFilters()">
                    Clear Filters
                </button>
            </div>
        `;
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredCourses.length / this.coursesPerPage);
        const paginationContainer = document.getElementById('pagination-container');
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let pagination = '';
        
        // Previous button
        pagination += `
            <button class="pagination-btn ${this.currentPage === 1 ? 'disabled' : ''}" 
                    onclick="coursesPage.goToPage(${this.currentPage - 1})"
                    ${this.currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i>
            </button>
        `;
        
        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);
        
        if (startPage > 1) {
            pagination += `<button class="pagination-btn" onclick="coursesPage.goToPage(1)">1</button>`;
            if (startPage > 2) {
                pagination += `<span class="pagination-ellipsis">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            pagination += `
                <button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" 
                        onclick="coursesPage.goToPage(${i})">
                    ${i}
                </button>
            `;
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pagination += `<span class="pagination-ellipsis">...</span>`;
            }
            pagination += `<button class="pagination-btn" onclick="coursesPage.goToPage(${totalPages})">${totalPages}</button>`;
        }
        
        // Next button
        pagination += `
            <button class="pagination-btn ${this.currentPage === totalPages ? 'disabled' : ''}" 
                    onclick="coursesPage.goToPage(${this.currentPage + 1})"
                    ${this.currentPage === totalPages ? 'disabled' : ''}>
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
        
        paginationContainer.innerHTML = pagination;
    }

    goToPage(page) {
        const totalPages = Math.ceil(this.filteredCourses.length / this.coursesPerPage);
        
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        this.renderCourses();
        this.renderPagination();
        
        // Scroll to top of courses section
        document.querySelector('.courses-section').scrollIntoView({ 
            behavior: 'smooth' 
        });
    }

    updateResultsCount() {
        const resultsCount = document.getElementById('results-count');
        const total = this.filteredCourses.length;
        const startIndex = (this.currentPage - 1) * this.coursesPerPage + 1;
        const endIndex = Math.min(startIndex + this.coursesPerPage - 1, total);
        
        if (total === 0) {
            resultsCount.textContent = 'No courses found';
        } else if (total <= this.coursesPerPage) {
            resultsCount.textContent = `Showing ${total} course${total === 1 ? '' : 's'}`;
        } else {
            resultsCount.textContent = `Showing ${startIndex}-${endIndex} of ${total} courses`;
        }
    }

    formatDuration(minutes) {
        if (!minutes) return 'N/A';
        
        if (minutes < 60) {
            return `${minutes}m`;
        }
        
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        
        if (remainingMinutes === 0) {
            return `${hours}h`;
        }
        
        return `${hours}h ${remainingMinutes}m`;
    }

    openCourse(courseId) {
        // Check if user is logged in
        const token = localStorage.getItem('token');
        if (!token) {
            this.showToast('Please log in to access courses', 'warning');
            setTimeout(() => {
                window.location.href = '/login';
            }, 1500);
            return;
        }
        
        // Redirect to course detail page
        window.location.href = `/course/${courseId}`;
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        const coursesGrid = document.getElementById('courses-grid');
        
        if (show) {
            loading.classList.remove('hidden');
            coursesGrid.innerHTML = this.renderLoadingSkeleton();
        } else {
            loading.classList.add('hidden');
        }
    }

    renderLoadingSkeleton() {
        const skeletons = Array(6).fill().map(() => `
            <div class="course-skeleton">
                <div class="skeleton-thumbnail"></div>
                <div class="skeleton-content">
                    <div class="skeleton-line short"></div>
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line medium"></div>
                    <div class="skeleton-line short"></div>
                </div>
            </div>
        `).join('');
        
        return `<div class="loading-courses">${skeletons}</div>`;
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

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// Initialize the courses page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.coursesPage = new CoursesPage();
});
