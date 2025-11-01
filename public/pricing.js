// Pricing page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Initialize navigation
    setupNavigation();
    
    // Setup billing toggle
    setupBillingToggle();
    
    // Setup FAQ accordion
    setupFAQ();
});

function setupNavigation() {
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }
}

function setupBillingToggle() {
    const billingToggle = document.getElementById('billing-toggle');
    const amounts = document.querySelectorAll('.amount[data-monthly]');
    const yearlyPrices = document.querySelectorAll('.yearly-price');
    const periods = document.querySelectorAll('.period');
    
    if (billingToggle) {
        billingToggle.addEventListener('change', function() {
            const isYearly = this.checked;
            
            amounts.forEach(amount => {
                const monthly = amount.dataset.monthly;
                const yearly = amount.dataset.yearly;
                
                if (isYearly && yearly) {
                    amount.textContent = yearly;
                } else if (monthly) {
                    amount.textContent = monthly;
                }
            });
            
            yearlyPrices.forEach(price => {
                if (isYearly) {
                    price.classList.remove('hidden');
                } else {
                    price.classList.add('hidden');
                }
            });
            
            periods.forEach(period => {
                period.textContent = isYearly ? '/month' : '/month';
            });
        });
    }
}

function setupFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        
        if (question) {
            question.addEventListener('click', () => {
                // Close other FAQs
                faqItems.forEach(otherItem => {
                    if (otherItem !== item) {
                        otherItem.classList.remove('active');
                    }
                });
                
                // Toggle current FAQ
                item.classList.toggle('active');
            });
        }
    });
}
