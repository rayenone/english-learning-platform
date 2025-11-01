const express = require('express');
const geminiService = require('../services/geminiService');
const User = require('../models/User');
const { auth, requireSubscription } = require('../middleware/auth');
const router = express.Router();

// Send message to AI chatbot - Now using Gemini! (No auth required for demo)
router.post('/message', async (req, res) => {
  try {
    const { message, type = 'text' } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ message: 'Message is required' });
    }

    // Try to get user context if authenticated
    let userContext = {
      userLevel: 'Beginner',
      conversationHistory: [],
      userName: 'Student'
    };

    // If user is authenticated, get their data
    if (req.userId) {
      try {
        const user = await User.findById(req.userId);
        if (user) {
          userContext = {
            userLevel: user.englishLevel || 'Beginner',
            conversationHistory: user.chatHistory.slice(-10).map(h => ({
              role: 'user',
              content: h.message
            })),
            userName: user.firstName || 'Student'
          };
        }
      } catch (dbError) {
        console.log('User data unavailable, using defaults');
      }
    }

    // Get AI response from Gemini
    const aiResult = await geminiService.generateResponse(message, userContext);

    if (!aiResult.success) {
      return res.status(500).json({ 
        message: 'AI service temporarily unavailable',
        error: aiResult.error 
      });
    }

    // Save to chat history if user is authenticated
    if (req.userId) {
      try {
        const user = await User.findById(req.userId);
        if (user) {
          user.chatHistory.push({
            message,
            response: aiResult.message,
            type,
            timestamp: new Date()
          });

          // Keep only last 50 messages
          if (user.chatHistory.length > 50) {
            user.chatHistory = user.chatHistory.slice(-50);
          }
          await user.save();
        }
      } catch (saveError) {
        console.log('Could not save chat history');
      }
    }

    res.json({
      response: aiResult.message,
      suggestions: aiResult.suggestions,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ message: 'Failed to process message' });
  }
});

// Grammar check endpoint
router.post('/grammar-check', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const result = await geminiService.checkGrammar(text);
    res.json(result);
  } catch (error) {
    console.error('Grammar check error:', error);
    res.status(500).json({ message: 'Failed to check grammar' });
  }
});

// Vocabulary explanation endpoint
router.post('/explain-word', async (req, res) => {
  try {
    const { word, context } = req.body;
    
    if (!word) {
      return res.status(400).json({ message: 'Word is required' });
    }

    const explanation = await geminiService.explainWord(word, context);
    res.json({ explanation });
  } catch (error) {
    console.error('Word explanation error:', error);
    res.status(500).json({ message: 'Failed to explain word' });
  }
});

// Generate practice exercise
router.post('/generate-exercise', async (req, res) => {
  try {
    const { topic, level = 'Beginner' } = req.body;
    
    if (!topic) {
      return res.status(400).json({ message: 'Topic is required' });
    }

    const exercise = await geminiService.generateExercise(topic, level);
    res.json({ exercise });
  } catch (error) {
    console.error('Exercise generation error:', error);
    res.status(500).json({ message: 'Failed to generate exercise' });
  }
});

// Get conversation starters
router.get('/conversation-starters', (req, res) => {
  const { level = 'Beginner' } = req.query;
  const starters = geminiService.getConversationStarters(level);
  res.json({ starters });
});

// Get chat history
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const user = await User.findById(req.userId);

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    
    const history = user.chatHistory
      .slice()
      .reverse()
      .slice(startIndex, endIndex);

    res.json({
      history,
      totalMessages: user.chatHistory.length,
      currentPage: parseInt(page),
      totalPages: Math.ceil(user.chatHistory.length / limit)
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ message: 'Failed to get chat history' });
  }
});

// Clear chat history
router.delete('/history', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    user.chatHistory = [];
    await user.save();

    res.json({ message: 'Chat history cleared successfully' });
  } catch (error) {
    console.error('Clear chat history error:', error);
    res.status(500).json({ message: 'Failed to clear chat history' });
  }
});

// Get conversation starters based on user level and goals
router.get('/starters', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    const starters = {
      beginner: [
        "Hello! Can you help me introduce myself?",
        "I want to practice basic greetings.",
        "Can you teach me common everyday phrases?",
        "How do I ask for directions?",
        "What are some polite expressions I should know?"
      ],
      elementary: [
        "Let's talk about my daily routine.",
        "Can you help me describe my family?",
        "I want to practice talking about food and cooking.",
        "How do I make small talk with colleagues?",
        "Can we practice shopping conversations?"
      ],
      intermediate: [
        "I'd like to discuss current events.",
        "Can you help me express my opinions more clearly?",
        "Let's practice job interview conversations.",
        "How can I sound more natural in casual conversations?",
        "Can we work on storytelling and past experiences?"
      ],
      'upper-intermediate': [
        "I want to debate a controversial topic.",
        "Can you help me with advanced grammar structures?",
        "Let's discuss cultural differences between countries.",
        "How can I improve my presentation skills?",
        "Can we practice negotiation scenarios?"
      ],
      advanced: [
        "Let's analyze a piece of literature together.",
        "Can you help me with academic writing techniques?",
        "I want to practice giving complex explanations.",
        "How can I use more sophisticated vocabulary?",
        "Let's discuss abstract concepts and philosophy."
      ],
      proficient: [
        "Can you challenge me with complex linguistic puzzles?",
        "Let's explore nuanced meanings and connotations.",
        "I want to practice different English dialects and accents.",
        "Can we work on advanced rhetorical techniques?",
        "Let's discuss the evolution of the English language."
      ]
    };

    const userStarters = starters[user.englishLevel] || starters.beginner;
    
    // Add goal-specific starters
    const goalStarters = {
      business: [
        "Let's practice a business meeting scenario.",
        "Can you help me write professional emails?",
        "How do I give effective presentations?",
        "Let's work on networking conversations."
      ],
      travel: [
        "I'm planning a trip. Can you help me with travel phrases?",
        "How do I handle airport and hotel situations?",
        "Let's practice asking for recommendations.",
        "Can you teach me emergency phrases for travelers?"
      ],
      'exam-prep': [
        "Can you help me practice for my English exam?",
        "Let's work on essay writing techniques.",
        "How can I improve my reading comprehension?",
        "Can we practice formal speaking tasks?"
      ]
    };

    // Add relevant goal-based starters
    user.learningGoals.forEach(goal => {
      if (goalStarters[goal]) {
        userStarters.push(...goalStarters[goal]);
      }
    });

    // Shuffle and return a selection
    const shuffled = userStarters.sort(() => 0.5 - Math.random());
    
    res.json({
      starters: shuffled.slice(0, 8)
    });
  } catch (error) {
    console.error('Get conversation starters error:', error);
    res.status(500).json({ message: 'Failed to get conversation starters' });
  }
});

// Voice message processing (placeholder for future implementation)
router.post('/voice', auth, requireSubscription, async (req, res) => {
  try {
    // This would integrate with speech-to-text and text-to-speech services
    // For now, return a placeholder response
    res.json({
      message: 'Voice processing feature coming soon!',
      supportedFeatures: [
        'Speech-to-text conversion',
        'Pronunciation feedback',
        'Text-to-speech responses',
        'Accent training'
      ]
    });
  } catch (error) {
    console.error('Voice processing error:', error);
    res.status(500).json({ message: 'Failed to process voice message' });
  }
});

module.exports = router;
