// Authentication JavaScript
const API_BASE = '/api';

// DOM Elements
let currentForm = null;

// Initialize authentication page
document.addEventListener('DOMContentLoaded', function() {
    initializeAuth();
    setupEventListeners();
});

// Initialize authentication functionality
function initializeAuth() {
    // Check if user is already logged in
    const authToken = localStorage.getItem('authToken');
    if (authToken) {
        // Redirect to dashboard if already logged in
        window.location.href = '/dashboard';
        return;
    }

    // Determine which form we're on
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (loginForm) {
        currentForm = 'login';
        setupLoginForm();
    } else if (registerForm) {
        currentForm = 'register';
        setupRegisterForm();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Form submissions
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        setupPasswordValidation();
        setupFormValidation();
    }

    // Social login buttons
    document.querySelectorAll('.social-btn').forEach(btn => {
        btn.addEventListener('click', handleSocialLogin);
    });
}

// Setup login form
function setupLoginForm() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    // Add real-time validation
    emailInput.addEventListener('blur', () => validateEmail(emailInput));
    passwordInput.addEventListener('input', () => clearFieldError(passwordInput));
}

// Setup register form
function setupRegisterForm() {
    const firstNameInput = document.getElementById('firstName');
    const lastNameInput = document.getElementById('lastName');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    
    // Add real-time validation
    firstNameInput.addEventListener('blur', () => validateName(firstNameInput));
    lastNameInput.addEventListener('blur', () => validateName(lastNameInput));
    emailInput.addEventListener('blur', () => validateEmail(emailInput));
    passwordInput.addEventListener('input', () => {
        validatePassword(passwordInput);
        if (confirmPasswordInput.value) {
            validatePasswordMatch(passwordInput, confirmPasswordInput);
        }
    });
    confirmPasswordInput.addEventListener('blur', () => validatePasswordMatch(passwordInput, confirmPasswordInput));
}

// Setup password validation and strength indicator
function setupPasswordValidation() {
    const passwordInput = document.getElementById('password');
    const strengthFill = document.getElementById('strength-fill');
    const strengthText = document.getElementById('strength-text');
    
    if (passwordInput && strengthFill && strengthText) {
        passwordInput.addEventListener('input', () => {
            const password = passwordInput.value;
            const strength = calculatePasswordStrength(password);
            updatePasswordStrength(strength, strengthFill, strengthText);
        });
    }
}

// Setup form validation
function setupFormValidation() {
    const form = document.getElementById('register-form');
    const inputs = form.querySelectorAll('input[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => clearFieldError(input));
    });
}

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const loginData = {
        email: formData.get('email'),
        password: formData.get('password')
    };

    // Validate form
    if (!validateLoginForm(loginData)) {
        return;
    }

    try {
        showButtonLoading('login-btn');
        
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });

        const data = await response.json();

        if (response.ok) {
            // Store auth token
            localStorage.setItem('authToken', data.token);
            
            // Show success message
            showToast('Login successful! Redirecting...', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1000);
        } else {
            // Handle specific error cases
            if (response.status === 423) {
                showToast('Account temporarily locked due to multiple failed attempts', 'error');
            } else {
                showToast(data.message || 'Login failed', 'error');
            }
            
            // Highlight error fields
            if (data.message && data.message.includes('credentials')) {
                showFieldError(document.getElementById('email'), 'Invalid email or password');
                showFieldError(document.getElementById('password'), 'Invalid email or password');
            }
        }
    } catch (error) {
        console.error('Login error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    } finally {
        hideButtonLoading('login-btn');
    }
}

// Handle register form submission
async function handleRegister(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    
    // Get learning goals
    const learningGoals = Array.from(form.querySelectorAll('input[name="learningGoals"]:checked'))
        .map(cb => cb.value);
    
    const registerData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        password: formData.get('password'),
        englishLevel: formData.get('englishLevel'),
        learningGoals: learningGoals
    };

    // Validate form
    if (!validateRegisterForm(registerData, form)) {
        return;
    }

    try {
        showButtonLoading('register-btn');
        
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(registerData)
        });

        const data = await response.json();

        if (response.ok) {
            // Store auth token
            localStorage.setItem('authToken', data.token);
            
            // Show success message
            showToast('Account created successfully! Welcome to EnglishAI!', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1500);
        } else {
            // Handle validation errors
            if (data.errors && Array.isArray(data.errors)) {
                data.errors.forEach(error => {
                    const field = document.querySelector(`[name="${error.param}"]`);
                    if (field) {
                        showFieldError(field, error.msg);
                    }
                });
            } else {
                showToast(data.message || 'Registration failed', 'error');
                
                // Handle specific error cases
                if (data.message && data.message.includes('already exists')) {
                    showFieldError(document.getElementById('email'), 'This email is already registered');
                }
            }
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Network error. Please check your connection and try again.', 'error');
    } finally {
        hideButtonLoading('register-btn');
    }
}

// Handle social login
function handleSocialLogin(e) {
    e.preventDefault();
    showToast('Social login coming soon!', 'info');
}

// Validation functions
function validateLoginForm(data) {
    let isValid = true;
    
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    if (!data.email || !isValidEmail(data.email)) {
        showFieldError(emailInput, 'Please enter a valid email address');
        isValid = false;
    }
    
    if (!data.password) {
        showFieldError(passwordInput, 'Please enter your password');
        isValid = false;
    }
    
    return isValid;
}

function validateRegisterForm(data, form) {
    let isValid = true;
    
    // Validate required fields
    const requiredFields = ['firstName', 'lastName', 'email', 'password', 'englishLevel'];
    
    requiredFields.forEach(fieldName => {
        const field = form.querySelector(`[name="${fieldName}"]`);
        if (!data[fieldName] || data[fieldName].trim() === '') {
            showFieldError(field, 'This field is required');
            isValid = false;
        }
    });
    
    // Validate email format
    if (data.email && !isValidEmail(data.email)) {
        showFieldError(form.querySelector('[name="email"]'), 'Please enter a valid email address');
        isValid = false;
    }
    
    // Validate password strength - match server requirements
    if (data.password) {
        if (data.password.length < 8) {
            showFieldError(form.querySelector('[name="password"]'), 'Password must be at least 8 characters long');
            isValid = false;
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(data.password)) {
            showFieldError(form.querySelector('[name="password"]'), 'Password must contain uppercase, lowercase, number and special character (@$!%*?&)');
            isValid = false;
        }
    }
    
    // Validate password confirmation
    const confirmPassword = form.querySelector('[name="confirmPassword"]').value;
    if (data.password !== confirmPassword) {
        showFieldError(form.querySelector('[name="confirmPassword"]'), 'Passwords do not match');
        isValid = false;
    }
    
    // Check terms acceptance
    const termsCheckbox = form.querySelector('#terms');
    if (!termsCheckbox.checked) {
        showToast('Please accept the Terms of Service and Privacy Policy', 'error');
        isValid = false;
    }
    
    return isValid;
}

function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.name;
    
    switch (fieldName) {
        case 'firstName':
        case 'lastName':
            return validateName(field);
        case 'email':
            return validateEmail(field);
        case 'password':
            return validatePassword(field);
        case 'confirmPassword':
            const passwordField = document.getElementById('password');
            return validatePasswordMatch(passwordField, field);
        default:
            if (field.hasAttribute('required') && !value) {
                showFieldError(field, 'This field is required');
                return false;
            }
            return true;
    }
}

function validateName(field) {
    const value = field.value.trim();
    if (!value) {
        showFieldError(field, 'This field is required');
        return false;
    }
    if (value.length < 2) {
        showFieldError(field, 'Name must be at least 2 characters long');
        return false;
    }
    clearFieldError(field);
    return true;
}

function validateEmail(field) {
    const value = field.value.trim();
    if (!value) {
        showFieldError(field, 'Email is required');
        return false;
    }
    if (!isValidEmail(value)) {
        showFieldError(field, 'Please enter a valid email address');
        return false;
    }
    clearFieldError(field);
    return true;
}

function validatePassword(field) {
    const value = field.value;
    if (!value) {
        showFieldError(field, 'Password is required');
        return false;
    }
    if (value.length < 8) {
        showFieldError(field, 'Password must be at least 8 characters');
        return false;
    }
    if (!/(?=.*[a-z])/.test(value)) {
        showFieldError(field, 'Password must contain a lowercase letter');
        return false;
    }
    if (!/(?=.*[A-Z])/.test(value)) {
        showFieldError(field, 'Password must contain an uppercase letter');
        return false;
    }
    if (!/(?=.*\d)/.test(value)) {
        showFieldError(field, 'Password must contain a number');
        return false;
    }
    if (!/(?=.*[@$!%*?&])/.test(value)) {
        showFieldError(field, 'Password must contain a special character (@$!%*?&)');
        return false;
    }
    clearFieldError(field);
    return true;
}

function validatePasswordMatch(passwordField, confirmField) {
    const password = passwordField.value;
    const confirmPassword = confirmField.value;
    
    if (!confirmPassword) {
        showFieldError(confirmField, 'Please confirm your password');
        return false;
    }
    
    if (password !== confirmPassword) {
        showFieldError(confirmField, 'Passwords do not match');
        return false;
    }
    
    clearFieldError(confirmField);
    showFieldSuccess(confirmField, 'Passwords match');
    return true;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function calculatePasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 6) strength += 1;
    if (password.length >= 10) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    
    return Math.min(strength, 4);
}

function updatePasswordStrength(strength, strengthFill, strengthText) {
    const strengthLevels = ['', 'weak', 'fair', 'good', 'strong'];
    const strengthTexts = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    
    strengthFill.className = `strength-fill ${strengthLevels[strength]}`;
    strengthText.textContent = strength > 0 ? `Password strength: ${strengthTexts[strength]}` : 'Password strength';
}

// UI Helper functions
function showFieldError(field, message) {
    clearFieldError(field);
    
    field.classList.add('error');
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    
    field.parentNode.appendChild(errorDiv);
}

function showFieldSuccess(field, message) {
    clearFieldError(field);
    
    field.classList.remove('error');
    field.classList.add('success');
    
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
    
    field.parentNode.appendChild(successDiv);
}

function clearFieldError(field) {
    field.classList.remove('error', 'success');
    
    const existingError = field.parentNode.querySelector('.error-message');
    const existingSuccess = field.parentNode.querySelector('.success-message');
    
    if (existingError) existingError.remove();
    if (existingSuccess) existingSuccess.remove();
}

function showButtonLoading(buttonId) {
    const button = document.getElementById(buttonId);
    const btnText = button.querySelector('.btn-text');
    const btnSpinner = button.querySelector('.btn-spinner');
    
    button.disabled = true;
    btnText.style.opacity = '0';
    btnSpinner.classList.remove('hidden');
}

function hideButtonLoading(buttonId) {
    const button = document.getElementById(buttonId);
    const btnText = button.querySelector('.btn-text');
    const btnSpinner = button.querySelector('.btn-spinner');
    
    button.disabled = false;
    btnText.style.opacity = '1';
    btnSpinner.classList.add('hidden');
}

function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    }[type] || 'fas fa-info-circle';
    
    toast.innerHTML = `
        <i class="${icon}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
    
    // Remove on click
    toast.addEventListener('click', () => {
        toast.remove();
    });
}

// Password toggle functionality
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const toggle = field.parentNode.querySelector('.password-toggle i');
    
    if (field.type === 'password') {
        field.type = 'text';
        toggle.className = 'fas fa-eye-slash';
    } else {
        field.type = 'password';
        toggle.className = 'fas fa-eye';
    }
}

// Export functions for global access
window.togglePassword = togglePassword;
