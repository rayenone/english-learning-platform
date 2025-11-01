// Subscription page JavaScript
let stripe = null;
let elements = null;
let cardElement = null;

// Initialize subscription page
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
        initializeSubscription();
        setupEventListeners();
        loadSubscriptionData();
    } catch (error) {
        console.error('Initialization error:', error);
        authManager.showToast('Failed to initialize subscription page', 'error');
    }
});

class SubscriptionPage {
    constructor() {
        this.user = null;
        this.subscriptionData = null;
        this.stripe = null;
        this.elements = null;
        this.cardElement = null;
        this.selectedPlan = null;
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.initializeStripe();
        this.setupEventListeners();
        this.loadSubscriptionData();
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

    async initializeStripe() {
        try {
            // Get Stripe publishable key from server
            const response = await fetch('/api/stripe/config');
            const { publishableKey } = await response.json();
            
            this.stripe = Stripe(publishableKey);
            this.elements = this.stripe.elements();
            
            // Create card element
            this.cardElement = this.elements.create('card', {
                style: {
                    base: {
                        fontSize: '16px',
                        color: '#424770',
                        '::placeholder': {
                            color: '#aab7c4',
                        },
                    },
                },
            });
            
        } catch (error) {
            console.error('Error initializing Stripe:', error);
        }
    }

    setupEventListeners() {
        // Billing toggle
        document.getElementById('billing-toggle').addEventListener('change', (e) => {
            this.toggleBilling(e.target.checked);
        });

        // Plan buttons
        document.querySelectorAll('.plan-btn').forEach(btn => {
            if (!btn.disabled) {
                btn.addEventListener('click', (e) => {
                    const plan = e.target.dataset.plan;
                    this.selectPlan(plan);
                });
            }
        });

        // Payment form
        document.getElementById('payment-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.processPayment();
        });

        // Cancel subscription
        document.getElementById('confirm-cancel').addEventListener('click', () => {
            this.cancelSubscription();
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

    async loadSubscriptionData() {
        try {
            this.showLoading(true);
            
            const token = localStorage.getItem('token');
            const response = await fetch('/api/subscription', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load subscription data');
            }

            this.subscriptionData = await response.json();
            this.renderSubscriptionData();
            
        } catch (error) {
            console.error('Error loading subscription data:', error);
            this.showError('Failed to load subscription data. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    renderSubscriptionData() {
        this.renderCurrentSubscription();
        this.updatePlanButtons();
        this.renderBillingHistory();
        this.renderPaymentMethod();
    }

    renderCurrentSubscription() {
        const container = document.getElementById('current-subscription');
        const sub = this.subscriptionData.current;
        
        if (!sub || sub.status === 'free') {
            container.innerHTML = `
                <div class="subscription-header">
                    <div class="subscription-info">
                        <h2>Free Plan</h2>
                        <div class="subscription-status active">
                            <i class="fas fa-check-circle"></i>
                            Active
                        </div>
                    </div>
                </div>
                <div class="subscription-details">
                    <div class="detail-item">
                        <div class="detail-label">Plan</div>
                        <div class="detail-value">Free</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Price</div>
                        <div class="detail-value">$0/month</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Courses</div>
                        <div class="detail-value">3 Free</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">AI Messages</div>
                        <div class="detail-value">10/day</div>
                    </div>
                </div>
                <div class="subscription-actions">
                    <button class="btn btn-primary" onclick="subscriptionPage.selectPlan('monthly')">
                        <i class="fas fa-arrow-up"></i>
                        Upgrade Now
                    </button>
                </div>
            `;
            return;
        }

        const statusClass = sub.status === 'active' ? 'active' : 
                           sub.status === 'cancelled' ? 'cancelled' : 'trial';
        
        const statusIcon = sub.status === 'active' ? 'check-circle' : 
                          sub.status === 'cancelled' ? 'times-circle' : 'clock';

        container.innerHTML = `
            <div class="subscription-header">
                <div class="subscription-info">
                    <h2>${sub.planName} Plan</h2>
                    <div class="subscription-status ${statusClass}">
                        <i class="fas fa-${statusIcon}"></i>
                        ${sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                    </div>
                </div>
            </div>
            <div class="subscription-details">
                <div class="detail-item">
                    <div class="detail-label">Plan</div>
                    <div class="detail-value">${sub.planName}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Price</div>
                    <div class="detail-value">$${sub.amount}/${sub.interval}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Next Billing</div>
                    <div class="detail-value">${new Date(sub.nextBilling).toLocaleDateString()}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Status</div>
                    <div class="detail-value">${sub.status === 'active' ? 'Active' : 'Cancelled'}</div>
                </div>
            </div>
            <div class="subscription-actions">
                ${sub.status === 'active' ? `
                    <button class="btn btn-outline" onclick="subscriptionPage.openCancelModal()">
                        <i class="fas fa-times"></i>
                        Cancel Subscription
                    </button>
                    <button class="btn btn-primary" onclick="subscriptionPage.manageSubscription()">
                        <i class="fas fa-cog"></i>
                        Manage Subscription
                    </button>
                ` : `
                    <button class="btn btn-primary" onclick="subscriptionPage.selectPlan('monthly')">
                        <i class="fas fa-redo"></i>
                        Reactivate Subscription
                    </button>
                `}
            </div>
        `;
    }

    updatePlanButtons() {
        const currentPlan = this.subscriptionData.current?.planId;
        
        document.querySelectorAll('.plan-btn').forEach(btn => {
            const plan = btn.dataset.plan;
            
            if (plan === currentPlan) {
                btn.textContent = 'Current Plan';
                btn.classList.add('current');
                btn.disabled = true;
            } else {
                btn.classList.remove('current');
                btn.disabled = false;
                btn.textContent = `Upgrade to ${plan.charAt(0).toUpperCase() + plan.slice(1)}`;
            }
        });
    }

    renderBillingHistory() {
        const tbody = document.querySelector('#billing-table tbody');
        const history = this.subscriptionData.billingHistory || [];
        
        if (history.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; color: #64748b; padding: 2rem;">
                        No billing history available
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = history.map(item => `
            <tr>
                <td>${new Date(item.date).toLocaleDateString()}</td>
                <td>${item.description}</td>
                <td>$${item.amount}</td>
                <td>
                    <span class="status-badge ${item.status}">
                        ${item.status}
                    </span>
                </td>
                <td>
                    ${item.invoiceUrl ? `
                        <button class="invoice-btn" onclick="window.open('${item.invoiceUrl}', '_blank')">
                            <i class="fas fa-download"></i>
                            Download
                        </button>
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    }

    renderPaymentMethod() {
        const container = document.getElementById('payment-method');
        const paymentMethod = this.subscriptionData.paymentMethod;
        
        if (!paymentMethod) {
            container.innerHTML = `
                <div class="payment-info">
                    <div class="card-icon">
                        <i class="fas fa-credit-card"></i>
                    </div>
                    <div class="card-details">
                        <h4>No payment method</h4>
                        <p>Add a payment method to subscribe to premium plans</p>
                    </div>
                </div>
                <button class="btn btn-primary" onclick="subscriptionPage.addPaymentMethod()">
                    <i class="fas fa-plus"></i>
                    Add Payment Method
                </button>
            `;
            return;
        }

        container.innerHTML = `
            <div class="payment-info">
                <div class="card-icon">
                    <i class="fab fa-cc-${paymentMethod.brand}"></i>
                </div>
                <div class="card-details">
                    <h4>**** **** **** ${paymentMethod.last4}</h4>
                    <p>Expires ${paymentMethod.expMonth}/${paymentMethod.expYear}</p>
                </div>
            </div>
            <div class="payment-actions">
                <button class="btn btn-outline" onclick="subscriptionPage.updatePaymentMethod()">
                    <i class="fas fa-edit"></i>
                    Update
                </button>
                <button class="btn btn-danger" onclick="subscriptionPage.removePaymentMethod()">
                    <i class="fas fa-trash"></i>
                    Remove
                </button>
            </div>
        `;
    }

    toggleBilling(isYearly) {
        const monthlyCards = document.querySelectorAll('.pricing-card.monthly');
        const yearlyCards = document.querySelectorAll('.pricing-card.yearly');
        
        if (isYearly) {
            monthlyCards.forEach(card => card.style.display = 'none');
            yearlyCards.forEach(card => card.style.display = 'block');
        } else {
            monthlyCards.forEach(card => card.style.display = 'block');
            yearlyCards.forEach(card => card.style.display = 'none');
        }
    }

    selectPlan(planType) {
        this.selectedPlan = planType;
        this.openPaymentModal(planType);
    }

    openPaymentModal(planType) {
        const planDetails = {
            monthly: { name: 'Monthly Plan', price: 29.99, interval: 'month' },
            yearly: { name: 'Yearly Plan', price: 299.99, interval: 'year' }
        };
        
        const plan = planDetails[planType];
        
        document.getElementById('plan-summary').innerHTML = `
            <h4>Subscription Summary</h4>
            <div class="summary-row">
                <span>${plan.name}</span>
                <span>$${plan.price}</span>
            </div>
            <div class="summary-row">
                <span>Tax</span>
                <span>$0.00</span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span>$${plan.price}/${plan.interval}</span>
            </div>
        `;
        
        document.getElementById('payment-btn-text').textContent = `Subscribe for $${plan.price}/${plan.interval}`;
        
        // Mount card element
        if (this.cardElement) {
            this.cardElement.mount('#card-element');
        }
        
        document.getElementById('payment-modal').style.display = 'block';
    }

    closePaymentModal() {
        document.getElementById('payment-modal').style.display = 'none';
        if (this.cardElement) {
            this.cardElement.unmount();
        }
    }

    async processPayment() {
        if (!this.stripe || !this.cardElement) {
            this.showToast('Payment system not initialized', 'error');
            return;
        }

        const submitButton = document.getElementById('submit-payment');
        const buttonText = document.getElementById('payment-btn-text');
        const spinner = document.getElementById('payment-spinner');
        
        // Disable button and show loading
        submitButton.disabled = true;
        buttonText.style.display = 'none';
        spinner.classList.remove('hidden');

        try {
            // Create payment method
            const { error, paymentMethod } = await this.stripe.createPaymentMethod({
                type: 'card',
                card: this.cardElement,
                billing_details: {
                    name: document.getElementById('cardholder-name').value,
                },
            });

            if (error) {
                throw new Error(error.message);
            }

            // Create subscription
            const token = localStorage.getItem('token');
            const response = await fetch('/api/subscription/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    paymentMethodId: paymentMethod.id,
                    planType: this.selectedPlan
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Failed to create subscription');
            }

            // Handle 3D Secure authentication if needed
            if (result.requiresAction) {
                const { error: confirmError } = await this.stripe.confirmCardPayment(
                    result.clientSecret
                );

                if (confirmError) {
                    throw new Error(confirmError.message);
                }
            }

            this.showToast('Subscription created successfully!', 'success');
            this.closePaymentModal();
            this.loadSubscriptionData(); // Refresh data
            
        } catch (error) {
            console.error('Payment error:', error);
            this.showToast(error.message, 'error');
            
            // Display card errors
            const cardErrors = document.getElementById('card-errors');
            cardErrors.textContent = error.message;
        } finally {
            // Re-enable button
            submitButton.disabled = false;
            buttonText.style.display = 'inline';
            spinner.classList.add('hidden');
        }
    }

    openCancelModal() {
        document.getElementById('cancel-modal').style.display = 'block';
    }

    closeCancelModal() {
        document.getElementById('cancel-modal').style.display = 'none';
    }

    async cancelSubscription() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/subscription/cancel', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to cancel subscription');
            }

            this.showToast('Subscription cancelled successfully', 'success');
            this.closeCancelModal();
            this.loadSubscriptionData(); // Refresh data
            
        } catch (error) {
            console.error('Error cancelling subscription:', error);
            this.showToast('Failed to cancel subscription. Please try again.', 'error');
        }
    }

    async manageSubscription() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/subscription/portal', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to access customer portal');
            }

            const { url } = await response.json();
            window.location.href = url;
            
        } catch (error) {
            console.error('Error accessing customer portal:', error);
            this.showToast('Failed to access customer portal. Please try again.', 'error');
        }
    }

    addPaymentMethod() {
        this.selectPlan('monthly'); // Default to monthly for adding payment method
    }

    updatePaymentMethod() {
        this.manageSubscription(); // Redirect to Stripe customer portal
    }

    async removePaymentMethod() {
        const confirmed = confirm('Are you sure you want to remove your payment method?');
        if (!confirmed) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/subscription/payment-method', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to remove payment method');
            }

            this.showToast('Payment method removed successfully', 'success');
            this.loadSubscriptionData(); // Refresh data
            
        } catch (error) {
            console.error('Error removing payment method:', error);
            this.showToast('Failed to remove payment method. Please try again.', 'error');
        }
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

function closePaymentModal() {
    if (window.subscriptionPage) {
        window.subscriptionPage.closePaymentModal();
    }
}

function closeCancelModal() {
    if (window.subscriptionPage) {
        window.subscriptionPage.closeCancelModal();
    }
}

// Initialize subscription page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.subscriptionPage = new SubscriptionPage();
});
