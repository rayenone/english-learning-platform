const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const router = express.Router();

// Get subscription plans
router.get('/plans', (req, res) => {
  const plans = [
    {
      id: 'monthly',
      name: 'Monthly Plan',
      price: 29.99,
      currency: 'usd',
      interval: 'month',
      features: [
        'Access to all courses',
        'AI chatbot with unlimited conversations',
        'Voice interaction with AI',
        'Progress tracking',
        'Mobile app access',
        'Email support'
      ]
    },
    {
      id: 'yearly',
      name: 'Yearly Plan',
      price: 299.99,
      currency: 'usd',
      interval: 'year',
      features: [
        'Access to all courses',
        'AI chatbot with unlimited conversations',
        'Voice interaction with AI',
        'Progress tracking',
        'Mobile app access',
        'Priority email support',
        'Exclusive webinars',
        '2 months free (save $60)'
      ],
      popular: true
    }
  ];
  
  res.json({ plans });
});

// Create subscription
router.post('/create', auth, async (req, res) => {
  try {
    const { planId } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Create or retrieve Stripe customer
    let customer;
    if (user.subscription.stripeCustomerId) {
      customer = await stripe.customers.retrieve(user.subscription.stripeCustomerId);
    } else {
      customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: {
          userId: user._id.toString()
        }
      });
      
      user.subscription.stripeCustomerId = customer.id;
      await user.save();
    }

    // Create subscription
    const priceId = planId === 'monthly' ? 
      process.env.STRIPE_MONTHLY_PRICE_ID : 
      process.env.STRIPE_YEARLY_PRICE_ID;

    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    res.json({
      subscriptionId: subscription.id,
      clientSecret: subscription.latest_invoice.payment_intent.client_secret,
    });
  } catch (error) {
    console.error('Subscription creation error:', error);
    res.status(500).json({ message: 'Failed to create subscription' });
  }
});

// Get current subscription
router.get('/current', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user.subscription.stripeSubscriptionId) {
      return res.json({ subscription: null });
    }

    const subscription = await stripe.subscriptions.retrieve(
      user.subscription.stripeSubscriptionId
    );

    res.json({
      subscription: {
        id: subscription.id,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        plan: subscription.items.data[0].price.recurring.interval
      }
    });
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ message: 'Failed to get subscription' });
  }
});

// Cancel subscription
router.post('/cancel', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user.subscription.stripeSubscriptionId) {
      return res.status(404).json({ message: 'No active subscription found' });
    }

    const subscription = await stripe.subscriptions.update(
      user.subscription.stripeSubscriptionId,
      { cancel_at_period_end: true }
    );

    user.subscription.cancelAtPeriodEnd = true;
    await user.save();

    res.json({ 
      message: 'Subscription will be cancelled at the end of the current period',
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ message: 'Failed to cancel subscription' });
  }
});

// Reactivate subscription
router.post('/reactivate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user.subscription.stripeSubscriptionId) {
      return res.status(404).json({ message: 'No subscription found' });
    }

    const subscription = await stripe.subscriptions.update(
      user.subscription.stripeSubscriptionId,
      { cancel_at_period_end: false }
    );

    user.subscription.cancelAtPeriodEnd = false;
    await user.save();

    res.json({ 
      message: 'Subscription reactivated successfully',
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
  } catch (error) {
    console.error('Reactivate subscription error:', error);
    res.status(500).json({ message: 'Failed to reactivate subscription' });
  }
});

// Webhook to handle Stripe events
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(event.data.object);
        break;
      
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      
      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;
      
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;
      
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

async function handleSubscriptionUpdate(subscription) {
  const user = await User.findOne({ 
    'subscription.stripeCustomerId': subscription.customer 
  });
  
  if (user) {
    user.subscription.stripeSubscriptionId = subscription.id;
    user.subscription.status = subscription.status;
    user.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
    user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;
    user.subscription.type = subscription.items.data[0].price.recurring.interval === 'month' ? 'monthly' : 'yearly';
    
    await user.save();
  }
}

async function handleSubscriptionDeleted(subscription) {
  const user = await User.findOne({ 
    'subscription.stripeSubscriptionId': subscription.id 
  });
  
  if (user) {
    user.subscription.status = 'cancelled';
    user.subscription.stripeSubscriptionId = null;
    await user.save();
  }
}

async function handlePaymentSucceeded(invoice) {
  const user = await User.findOne({ 
    'subscription.stripeCustomerId': invoice.customer 
  });
  
  if (user) {
    user.subscription.status = 'active';
    await user.save();
  }
}

async function handlePaymentFailed(invoice) {
  const user = await User.findOne({ 
    'subscription.stripeCustomerId': invoice.customer 
  });
  
  if (user) {
    user.subscription.status = 'past_due';
    await user.save();
  }
}

module.exports = router;
