# Setup Instructions for English Learning Platform

## Prerequisites Installation

### 1. Install Node.js
1. Go to [https://nodejs.org/](https://nodejs.org/)
2. Download the LTS version (recommended)
3. Run the installer and follow the setup wizard
4. Restart your command prompt/PowerShell after installation
5. Verify installation by running: `node --version` and `npm --version`

### 2. Install MongoDB
**Option A: MongoDB Atlas (Cloud - Recommended for beginners)**
1. Go to [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free account
3. Create a new cluster
4. Get your connection string and add it to `.env` file

**Option B: Local MongoDB Installation**
1. Go to [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
2. Download MongoDB Community Server
3. Install and start the MongoDB service
4. Use `mongodb://localhost:27017/english-learning` in your `.env` file

### 3. Get API Keys

**OpenAI API Key (Required for AI Chatbot)**
1. Go to [https://platform.openai.com/](https://platform.openai.com/)
2. Create an account or sign in
3. Navigate to API Keys section
4. Create a new API key
5. Add it to your `.env` file as `OPENAI_API_KEY`

**Stripe Keys (Required for Subscriptions)**
1. Go to [https://stripe.com/](https://stripe.com/)
2. Create an account
3. Get your test keys from the dashboard
4. Add `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` to `.env`

## Installation Steps

1. **Clone/Download the project** (if not already done)

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   copy .env.example .env
   ```
   Then edit `.env` with your actual values.

4. **Create uploads directory**
   ```bash
   mkdir uploads
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Open your browser to `http://localhost:5000`

## Environment Variables Setup

Edit your `.env` file with these values:

```env
# Database (choose one)
MONGODB_URI=mongodb://localhost:27017/english-learning
# OR for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/english-learning

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random

# OpenAI API (required for chatbot)
OPENAI_API_KEY=sk-your-openai-api-key-here

# Stripe Keys (for payments)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Email (optional - for notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# App Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5000
```

## Testing the Setup

1. **Check if the server starts without errors**
2. **Visit the homepage** - should see the landing page
3. **Try user registration** - should work with MongoDB connected
4. **Test AI chatbot** - requires OpenAI API key
5. **Test subscription flow** - requires Stripe keys

## Troubleshooting

### Common Issues

**"npm is not recognized"**
- Node.js is not installed or not in PATH
- Restart command prompt after Node.js installation

**"Cannot connect to MongoDB"**
- Check if MongoDB service is running (local install)
- Verify connection string in `.env` file
- For Atlas: check network access and database user permissions

**"OpenAI API error"**
- Verify API key is correct in `.env` file
- Check if you have credits in your OpenAI account
- Ensure the API key has proper permissions

**"Stripe webhook error"**
- Webhook secret is only needed for production
- For development, you can leave it empty or use Stripe CLI

### Development Commands

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Install new dependencies
npm install package-name

# Check for security vulnerabilities
npm audit
```

## Next Steps After Setup

1. **Create sample courses** - Add some test courses to the database
2. **Test all features** - Registration, login, courses, chatbot
3. **Customize branding** - Update colors, logo, and content
4. **Deploy to production** - Use services like Heroku, Vercel, or DigitalOcean

## Production Deployment Notes

- Set `NODE_ENV=production`
- Use production MongoDB instance
- Configure proper SSL certificates
- Set up Stripe webhooks
- Use environment variables for all secrets
- Consider using PM2 for process management
- Set up monitoring and logging

## Support

If you encounter any issues:
1. Check the console for error messages
2. Verify all environment variables are set correctly
3. Ensure all services (MongoDB, etc.) are running
4. Check the README.md for additional documentation
