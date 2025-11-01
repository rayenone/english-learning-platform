// Shared authentication utilities for multi-page structure
class AuthManager {
    constructor() {
        this.API_BASE = '/api';
        this.TOKEN_KEY = 'token';
        this.currentUser = null;
        this.authToken = localStorage.getItem(this.TOKEN_KEY);
    }

    // Get stored token
    getToken() {
        return localStorage.getItem(this.TOKEN_KEY);
    }

    // Set token
    setToken(token) {
        this.authToken = token;
        localStorage.setItem(this.TOKEN_KEY, token);
    }

    // Remove token
    removeToken() {
        this.authToken = null;
        localStorage.removeItem(this.TOKEN_KEY);
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!this.getToken();
    }

    // Get current user info
    async getCurrentUser() {
        if (!this.authToken) {
            return null;
        }

        try {
            const response = await fetch(`${this.API_BASE}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${this.authToken}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                return this.currentUser;
            } else {
                // Token is invalid, remove it
                this.removeToken();
                this.currentUser = null;
                return null;
            }
        } catch (error) {
            console.error('Get user error:', error);
            this.removeToken();
            this.currentUser = null;
            return null;
        }
    }

    // Logout user
    logout() {
        this.removeToken();
        this.currentUser = null;
        
        // Show success message
        this.showToast('Logged out successfully', 'success');
        
        // Redirect to home page after a short delay
        setTimeout(() => {
            window.location.href = '/';
        }, 1000);
    }

    // Redirect to login if not authenticated
    requireAuth(redirectPath = '/login') {
        if (!this.isAuthenticated()) {
            this.showToast('Please log in to access this page', 'warning');
            setTimeout(() => {
                window.location.href = redirectPath;
            }, 1500);
            return false;
        }
        return true;
    }

    // API request helper with automatic token inclusion
    async apiRequest(endpoint, options = {}) {
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(this.authToken && { 'Authorization': `Bearer ${this.authToken}` })
            },
            ...options
        };

        try {
            const response = await fetch(`${this.API_BASE}${endpoint}`, config);
            
            // Handle unauthorized responses
            if (response.status === 401) {
                this.removeToken();
                this.currentUser = null;
                this.showToast('Session expired. Please log in again.', 'warning');
                setTimeout(() => {
                    window.location.href = '/login';
                }, 1500);
                throw new Error('Unauthorized');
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

    // Show toast notification
    showToast(message, type = 'info') {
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
            max-width: 300px;
            word-wrap: break-word;
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 5000);
    }

    // Update navigation UI based on auth status
    updateNavigation() {
        const navAuth = document.querySelector('.nav-auth');
        const userDropdown = document.querySelector('.user-dropdown');
        
        if (this.currentUser && navAuth) {
            // Update navigation for logged-in user
            navAuth.innerHTML = `
                <div class="user-dropdown">
                    <button class="user-btn">
                        <span class="user-name">${this.currentUser.firstName}</span>
                        <i class="fas fa-chevron-down"></i>
                    </button>
                    <div class="dropdown-menu">
                        <a href="/dashboard" class="dropdown-item">
                            <i class="fas fa-tachometer-alt"></i> Dashboard
                        </a>
                        <a href="/profile" class="dropdown-item">
                            <i class="fas fa-user"></i> Profile
                        </a>
                        <a href="/subscription" class="dropdown-item">
                            <i class="fas fa-credit-card"></i> Subscription
                        </a>
                        <div class="dropdown-divider"></div>
                        <button onclick="authManager.logout()" class="dropdown-item logout-btn">
                            <i class="fas fa-sign-out-alt"></i> Logout
                        </button>
                    </div>
                </div>
            `;

            // Add dropdown functionality
            const userBtn = navAuth.querySelector('.user-btn');
            const dropdownMenu = navAuth.querySelector('.dropdown-menu');
            
            if (userBtn && dropdownMenu) {
                userBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    dropdownMenu.classList.toggle('show');
                });

                // Close dropdown when clicking outside
                document.addEventListener('click', () => {
                    dropdownMenu.classList.remove('show');
                });
            }
        } else if (navAuth) {
            // Update navigation for non-authenticated user
            navAuth.innerHTML = `
                <a href="/login" class="btn btn-outline">Login</a>
                <a href="/register" class="btn btn-primary">Sign Up</a>
            `;
        }
    }

    // Initialize auth manager
    async init() {
        if (this.isAuthenticated()) {
            await this.getCurrentUser();
            this.updateNavigation();
        }
    }
}

// Create global auth manager instance
const authManager = new AuthManager();

// Initialize on DOM content loaded
document.addEventListener('DOMContentLoaded', () => {
    authManager.init();
});

// Export for use in other scripts
window.authManager = authManager;
