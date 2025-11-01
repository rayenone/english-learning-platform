# English Learning Platform - EnglishAI

A comprehensive subscription-based English learning platform featuring AI-powered chatbot, video courses, and voice interaction capabilities.

## Features

### 🎓 Core Learning Features
- **Video Courses**: High-quality recorded lessons from expert English teachers
- **AI Chatbot**: 24/7 intelligent English tutor with personalized conversations
- **Voice Practice**: Speech recognition and pronunciation feedback
- **Progress Tracking**: Detailed analytics and learning insights
- **Interactive Exercises**: Multiple choice, fill-in-the-blank, speaking, and writing exercises
- **Vocabulary Building**: Contextual vocabulary learning with examples

### 💳 Subscription Management
- **Free Tier**: Limited access to courses and AI chatbot
- **Monthly Plan**: $29.99/month - Full access to all features
- **Yearly Plan**: $299.99/year - Full access + exclusive content (Save $60)
- **Stripe Integration**: Secure payment processing
- **Flexible Billing**: Easy subscription management and cancellation

### 🤖 AI-Powered Features
- **Personalized Tutoring**: AI adapts to user's English level and learning goals
- **Grammar Correction**: Real-time feedback on grammar and sentence structure
- **Conversation Practice**: Natural dialogue simulation for speaking confidence
- **Pronunciation Guidance**: Voice analysis and improvement suggestions
- **Cultural Context**: Explanations of idioms, expressions, and cultural nuances

### 📊 Learning Analytics
- **Progress Dashboard**: Visual representation of learning journey
- **Study Streaks**: Gamified daily learning motivation
- **Performance Metrics**: Detailed statistics on lessons, time spent, and scores
- **Achievement System**: Badges and milestones to celebrate progress
- **Category Analysis**: Performance breakdown by skill areas

## Technology Stack

### Backend
- **Node.js** with Express.js framework
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Stripe** for payment processing
- **OpenAI API** for AI chatbot functionality
- **Socket.io** for real-time chat features
- **Multer** for file uploads
- **bcryptjs** for password hashing

### Frontend
- **Vanilla JavaScript** with modern ES6+ features
- **Responsive CSS** with Flexbox and Grid
- **Font Awesome** icons
- **Google Fonts** (Inter)
- **Progressive Web App** ready

### Security & Performance
- **Helmet.js** for security headers
- **Rate limiting** to prevent abuse
- **CORS** configuration
- **Input validation** with express-validator
- **Password encryption** with bcrypt
- **JWT token management**

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- Stripe account for payments
- OpenAI API key for chatbot

### Environment Variables
Create a `.env` file based on `.env.example`:

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/english-learning

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-here

# Stripe Keys
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# OpenAI API
OPENAI_API_KEY=sk-your-openai-api-key

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# App Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000
```

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd english-learning-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your actual values
   ```

4. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   ```

5. **Run the application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

6. **Access the application**
   - Open your browser to `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Courses
- `GET /api/courses` - Get all courses (with filtering)
- `GET /api/courses/:id` - Get single course
- `GET /api/courses/:id/full` - Get course with full access (subscription required)
- `GET /api/courses/:courseId/lessons/:lessonId` - Get specific lesson
- `POST /api/courses/:courseId/lessons/:lessonId/complete` - Mark lesson as complete
- `GET /api/courses/:courseId/progress` - Get user's course progress

### Subscriptions
- `GET /api/subscriptions/plans` - Get available subscription plans
- `POST /api/subscriptions/create` - Create new subscription
- `GET /api/subscriptions/current` - Get current subscription
- `POST /api/subscriptions/cancel` - Cancel subscription
- `POST /api/subscriptions/reactivate` - Reactivate subscription
- `POST /api/subscriptions/webhook` - Stripe webhook handler

### Chat (AI Chatbot)
- `POST /api/chat/message` - Send message to AI chatbot
- `GET /api/chat/history` - Get chat history
- `DELETE /api/chat/history` - Clear chat history
- `GET /api/chat/starters` - Get conversation starters
- `POST /api/chat/voice` - Voice message processing (coming soon)

### Users
- `GET /api/users/dashboard` - Get user dashboard data
- `GET /api/users/analytics` - Get learning analytics
- `GET /api/users/achievements` - Get user achievements
- `PUT /api/users/goals` - Update learning goals
- `GET /api/users/favorites` - Get bookmarked content

## Database Schema

### User Model
- Personal information (name, email, profile)
- Authentication (password, tokens)
- Subscription details (Stripe integration)
- Learning progress (courses, lessons, study time)
- Preferences and settings
- Chat history with AI

### Course Model
- Course metadata (title, description, instructor)
- Lessons with video content and exercises
- Learning objectives and prerequisites
- Ratings and enrollment statistics
- Category and difficulty level

## Deployment

### Production Setup
1. Set `NODE_ENV=production` in environment variables
2. Use a production MongoDB instance
3. Configure proper SSL certificates
4. Set up reverse proxy (nginx recommended)
5. Use PM2 for process management
6. Configure Stripe webhooks for production

### Docker Support (Optional)
```dockerfile
# Dockerfile example
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email support@englishai.com or create an issue in the repository.

## Roadmap

### Upcoming Features
- Mobile app (React Native)
- Advanced voice recognition
- Live group classes
- Gamification system
- Social learning features
- Offline content access
- Multiple language support
- Advanced analytics dashboard

### Version History
- **v1.0.0** - Initial release with core features
- **v1.1.0** - Enhanced AI chatbot capabilities
- **v1.2.0** - Advanced progress tracking
- **v2.0.0** - Mobile app and voice features (planned)

---

Built with ❤️ for English learners worldwide
