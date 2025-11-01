// Profile page JavaScript

// Initialize profile page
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
        initializeProfile();
        setupEventListeners();
        loadProfileData();
    } catch (error) {
        console.error('Initialization error:', error);
        authManager.showToast('Failed to initialize profile page', 'error');
    }
});

class ProfilePage {
    constructor() {
        this.user = null;
        this.profileData = null;
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
        this.loadProfileData();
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
        // Avatar upload
        document.getElementById('avatar-upload-btn').addEventListener('click', () => {
            document.getElementById('avatar-input').click();
        });

        document.getElementById('avatar-input').addEventListener('change', (e) => {
            this.handleAvatarUpload(e.target.files[0]);
        });

        // Edit profile
        document.getElementById('edit-profile-btn').addEventListener('click', () => {
            this.openEditProfileModal();
        });

        document.getElementById('edit-profile-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateProfile();
        });

        // Change password
        document.getElementById('change-password-btn').addEventListener('click', () => {
            this.openChangePasswordModal();
        });

        document.getElementById('change-password-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.changePassword();
        });

        // Password strength checker
        document.getElementById('new-password').addEventListener('input', (e) => {
            this.checkPasswordStrength(e.target.value);
        });

        // Settings toggles
        document.getElementById('email-notifications').addEventListener('change', (e) => {
            this.updateSetting('emailNotifications', e.target.checked);
        });

        document.getElementById('push-notifications').addEventListener('change', (e) => {
            this.updateSetting('pushNotifications', e.target.checked);
        });

        document.getElementById('weekly-reports').addEventListener('change', (e) => {
            this.updateSetting('weeklyReports', e.target.checked);
        });

        // Other actions
        document.getElementById('download-data-btn').addEventListener('click', () => {
            this.downloadUserData();
        });

        document.getElementById('delete-account-btn').addEventListener('click', () => {
            this.deleteAccount();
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

    async loadProfileData() {
        try {
            this.showLoading(true);
            
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/profile', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load profile data');
            }

            this.profileData = await response.json();
            this.renderProfileData();
            
        } catch (error) {
            console.error('Error loading profile data:', error);
            this.showError('Failed to load profile data. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    renderProfileData() {
        const data = this.profileData;
        
        // Update header
        document.getElementById('profile-display-name').textContent = `${data.firstName} ${data.lastName}`;
        document.getElementById('profile-email').textContent = data.email;
        
        if (data.avatar) {
            document.getElementById('profile-avatar').src = data.avatar;
        }

        // Update stats
        document.getElementById('member-since').textContent = new Date(data.createdAt).toLocaleDateString();
        document.getElementById('total-courses').textContent = data.progress?.coursesCompleted || 0;
        document.getElementById('total-hours').textContent = this.formatStudyTime(data.progress?.totalStudyTime || 0);

        // Render personal info
        this.renderPersonalInfo(data);
        
        // Render learning preferences
        this.renderLearningPreferences(data);
        
        // Update settings toggles
        this.updateSettingsToggles(data.preferences || {});
    }

    renderPersonalInfo(data) {
        const container = document.getElementById('personal-info');
        
        const personalInfo = [
            { label: 'First Name', value: data.firstName },
            { label: 'Last Name', value: data.lastName },
            { label: 'Email', value: data.email },
            { label: 'Phone', value: data.phone || 'Not provided' },
            { label: 'Location', value: data.location || 'Not provided' },
            { label: 'Bio', value: data.bio || 'No bio provided' }
        ];

        container.innerHTML = personalInfo.map(info => `
            <div class="info-item">
                <div class="info-label">${info.label}</div>
                <div class="info-value ${!info.value || info.value.includes('Not') || info.value.includes('No') ? 'empty' : ''}">${info.value}</div>
            </div>
        `).join('');
    }

    renderLearningPreferences(data) {
        const container = document.getElementById('learning-preferences');
        const prefs = data.preferences || {};
        
        const preferences = [
            {
                title: 'English Level',
                value: prefs.englishLevel || 'Not set',
                description: 'Your current English proficiency level'
            },
            {
                title: 'Learning Goals',
                value: prefs.learningGoals?.length ? '' : 'No goals set',
                tags: prefs.learningGoals || [],
                description: 'What you want to achieve'
            },
            {
                title: 'Study Schedule',
                value: prefs.studySchedule || 'Flexible',
                description: 'Your preferred study times'
            },
            {
                title: 'Focus Areas',
                value: prefs.focusAreas?.length ? '' : 'No focus areas set',
                tags: prefs.focusAreas || [],
                description: 'Areas you want to improve'
            }
        ];

        container.innerHTML = preferences.map(pref => `
            <div class="preference-item">
                <div class="preference-title">${pref.title}</div>
                <div class="preference-value">${pref.description}</div>
                ${pref.value ? `<div class="preference-value"><strong>${pref.value}</strong></div>` : ''}
                ${pref.tags?.length ? `
                    <div class="preference-tags">
                        ${pref.tags.map(tag => `<span class="preference-tag">${tag}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    updateSettingsToggles(preferences) {
        document.getElementById('email-notifications').checked = preferences.emailNotifications !== false;
        document.getElementById('push-notifications').checked = preferences.pushNotifications !== false;
        document.getElementById('weekly-reports').checked = preferences.weeklyReports !== false;
    }

    async handleAvatarUpload(file) {
        if (!file) return;
        
        // Validate file
        if (!file.type.startsWith('image/')) {
            this.showToast('Please select a valid image file', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            this.showToast('Image size must be less than 5MB', 'error');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('avatar', file);
            
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/avatar', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!response.ok) {
                throw new Error('Failed to upload avatar');
            }

            const data = await response.json();
            document.getElementById('profile-avatar').src = data.avatarUrl;
            this.showToast('Avatar updated successfully!', 'success');
            
        } catch (error) {
            console.error('Error uploading avatar:', error);
            this.showToast('Failed to upload avatar. Please try again.', 'error');
        }
    }

    openEditProfileModal() {
        const data = this.profileData;
        
        // Populate form
        document.getElementById('edit-first-name').value = data.firstName || '';
        document.getElementById('edit-last-name').value = data.lastName || '';
        document.getElementById('edit-email').value = data.email || '';
        document.getElementById('edit-phone').value = data.phone || '';
        document.getElementById('edit-location').value = data.location || '';
        document.getElementById('edit-bio').value = data.bio || '';
        
        document.getElementById('edit-profile-modal').style.display = 'block';
    }

    closeEditProfileModal() {
        document.getElementById('edit-profile-modal').style.display = 'none';
    }

    async updateProfile() {
        try {
            const formData = new FormData(document.getElementById('edit-profile-form'));
            const profileData = {
                firstName: formData.get('edit-first-name'),
                lastName: formData.get('edit-last-name'),
                email: formData.get('edit-email'),
                phone: formData.get('edit-phone'),
                location: formData.get('edit-location'),
                bio: formData.get('edit-bio')
            };

            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(profileData)
            });

            if (!response.ok) {
                throw new Error('Failed to update profile');
            }

            this.showToast('Profile updated successfully!', 'success');
            this.closeEditProfileModal();
            this.loadProfileData(); // Refresh data
            
        } catch (error) {
            console.error('Error updating profile:', error);
            this.showToast('Failed to update profile. Please try again.', 'error');
        }
    }

    openChangePasswordModal() {
        document.getElementById('change-password-modal').style.display = 'block';
    }

    closeChangePasswordModal() {
        document.getElementById('change-password-modal').style.display = 'none';
        document.getElementById('change-password-form').reset();
        this.resetPasswordStrength();
    }

    checkPasswordStrength(password) {
        const strengthBar = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');
        
        let strength = 0;
        let text = 'Weak';
        let className = 'weak';
        
        if (password.length >= 8) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;
        
        switch (strength) {
            case 0:
            case 1:
                text = 'Weak';
                className = 'weak';
                break;
            case 2:
                text = 'Fair';
                className = 'fair';
                break;
            case 3:
            case 4:
                text = 'Good';
                className = 'good';
                break;
            case 5:
                text = 'Strong';
                className = 'strong';
                break;
        }
        
        strengthBar.className = `strength-fill ${className}`;
        strengthText.textContent = text;
    }

    resetPasswordStrength() {
        const strengthBar = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');
        
        strengthBar.className = 'strength-fill';
        strengthBar.style.width = '0%';
        strengthText.textContent = 'Enter a password';
    }

    async changePassword() {
        const currentPassword = document.getElementById('current-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        
        if (newPassword !== confirmPassword) {
            this.showToast('New passwords do not match', 'error');
            return;
        }
        
        if (newPassword.length < 8) {
            this.showToast('Password must be at least 8 characters long', 'error');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to change password');
            }

            this.showToast('Password changed successfully!', 'success');
            this.closeChangePasswordModal();
            
        } catch (error) {
            console.error('Error changing password:', error);
            this.showToast(error.message, 'error');
        }
    }

    async updateSetting(key, value) {
        try {
            const token = localStorage.getItem('token');
            await fetch('/api/user/preferences', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ [key]: value })
            });
            
            this.showToast('Setting updated', 'success');
        } catch (error) {
            console.error('Error updating setting:', error);
            this.showToast('Failed to update setting', 'error');
        }
    }

    async downloadUserData() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/export', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to export data');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `user-data-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('User data exported successfully', 'success');
            
        } catch (error) {
            console.error('Error downloading user data:', error);
            this.showToast('Failed to export user data', 'error');
        }
    }

    async deleteAccount() {
        const confirmed = confirm(
            'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.'
        );
        
        if (!confirmed) return;
        
        const doubleConfirmed = confirm(
            'This is your final warning. Are you absolutely sure you want to delete your account?'
        );
        
        if (!doubleConfirmed) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/delete', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to delete account');
            }

            localStorage.removeItem('token');
            this.showToast('Account deleted successfully', 'success');
            
            setTimeout(() => {
                window.location.href = '/';
            }, 2000);
            
        } catch (error) {
            console.error('Error deleting account:', error);
            this.showToast('Failed to delete account. Please try again.', 'error');
        }
    }

    formatStudyTime(minutes) {
        if (minutes < 60) {
            return `${minutes}m`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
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

function closeEditProfileModal() {
    if (window.profilePage) {
        window.profilePage.closeEditProfileModal();
    }
}

function closeChangePasswordModal() {
    if (window.profilePage) {
        window.profilePage.closeChangePasswordModal();
    }
}

// Initialize profile page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.profilePage = new ProfilePage();
});
