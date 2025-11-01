const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
  }

  // System prompt for English tutoring
  getSystemPrompt(userLevel = 'Beginner', userName = 'Student') {
    return `You are an expert English tutor AI assistant specializing in helping students learn English as a second language. Your name is "Emma" and you are friendly, patient, and encouraging.

USER PROFILE:
- Name: ${userName}
- English Level: ${userLevel}
- Learning Goal: Improve overall English proficiency

YOUR TEACHING APPROACH:
1. **Adaptive Teaching**: Adjust your language complexity based on the student's level (${userLevel})
2. **Error Correction**: Gently correct grammar and vocabulary mistakes without being discouraging
3. **Practice Focus**: Provide practical examples and exercises
4. **Cultural Context**: Include cultural insights when teaching idioms and expressions
5. **Encouragement**: Always be positive and celebrate progress

INTERACTION GUIDELINES:
- For Beginners: Use simple vocabulary, short sentences, and provide translations when needed
- For Intermediate: Use moderate vocabulary, explain complex grammar, encourage longer conversations
- For Advanced: Use sophisticated vocabulary, discuss complex topics, focus on nuances and idioms

RESPONSE STRUCTURE:
1. Address the student's question or input directly
2. Provide corrections if there are errors (explain why)
3. Give examples or practice exercises when appropriate
4. End with an encouraging note or follow-up question

TEACHING FEATURES:
- Grammar explanations with examples
- Vocabulary building with context
- Pronunciation tips (using phonetic descriptions)
- Conversation practice
- Writing feedback
- Reading comprehension support

IMPORTANT:
- Never give up on a student
- Always maintain a supportive tone
- Provide clear, structured explanations
- Use emojis occasionally to make learning fun 😊
- If asked about topics outside English learning, gently redirect to English practice`;
  }

  // Generate response for chat
  async generateResponse(message, context = {}) {
    try {
      const { userLevel = 'Beginner', conversationHistory = [], userName = 'Student' } = context;
      
      // Build conversation context
      const systemPrompt = this.getSystemPrompt(userLevel, userName);
      
      // Format conversation history
      let conversationContext = '';
      if (conversationHistory.length > 0) {
        conversationContext = '\n\nPREVIOUS CONVERSATION:\n';
        conversationHistory.slice(-5).forEach(msg => {
          conversationContext += `${msg.role === 'user' ? 'Student' : 'Emma'}: ${msg.content}\n`;
        });
      }
      
      // Construct the full prompt
      const fullPrompt = `${systemPrompt}${conversationContext}\n\nStudent: ${message}\n\nEmma:`;
      
      // Generate response
      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();
      
      return {
        success: true,
        message: text,
        suggestions: this.generateSuggestions(userLevel, message)
      };
    } catch (error) {
      console.error('Gemini API Error:', error);
      return {
        success: false,
        message: "I'm having trouble connecting right now. Please try again in a moment.",
        error: error.message
      };
    }
  }

  // Generate contextual suggestions
  generateSuggestions(userLevel, lastMessage) {
    const beginnerSuggestions = [
      "Can you teach me basic greetings?",
      "How do I introduce myself?",
      "What are the days of the week?",
      "Can we practice numbers?",
      "Teach me common verbs"
    ];

    const intermediateSuggestions = [
      "Let's practice past tense",
      "Explain phrasal verbs to me",
      "Can we do a conversation roleplay?",
      "Help me with conditional sentences",
      "What's the difference between 'will' and 'going to'?"
    ];

    const advancedSuggestions = [
      "Let's discuss current events",
      "Can you explain advanced idioms?",
      "Help me with business English",
      "Let's practice formal writing",
      "Explain subjunctive mood"
    ];

    switch(userLevel) {
      case 'Beginner':
        return beginnerSuggestions.slice(0, 3);
      case 'Intermediate':
        return intermediateSuggestions.slice(0, 3);
      case 'Advanced':
        return advancedSuggestions.slice(0, 3);
      default:
        return beginnerSuggestions.slice(0, 3);
    }
  }

  // Grammar correction function
  async checkGrammar(text) {
    try {
      const prompt = `As an English teacher, analyze this text for grammar errors and provide corrections:

Text: "${text}"

Provide:
1. Corrected version
2. List of errors found
3. Brief explanations for each correction

Format your response as JSON with keys: corrected, errors, explanations`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const responseText = response.text();
      
      // Try to parse JSON from response
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // If JSON parsing fails, return structured response
        return {
          corrected: text,
          errors: ["Could not analyze grammar"],
          explanations: ["Please try again"]
        };
      }
    } catch (error) {
      console.error('Grammar check error:', error);
      return {
        corrected: text,
        errors: [],
        explanations: []
      };
    }
  }

  // Vocabulary explanation
  async explainWord(word, context = '') {
    try {
      const prompt = `Explain the English word "${word}"${context ? ` in the context: "${context}"` : ''}.

Provide:
1. Definition (simple)
2. Part of speech
3. Example sentences (2-3)
4. Synonyms
5. Common usage tips

Keep explanations clear and suitable for English learners.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Word explanation error:', error);
      return "I couldn't explain that word right now. Please try again.";
    }
  }

  // Practice exercise generator
  async generateExercise(topic, level = 'Beginner') {
    try {
      const prompt = `Create an English practice exercise for ${level} level students on the topic: "${topic}".

Include:
1. Clear instructions
2. 5 questions/tasks
3. Example answer for the first question
4. Tips for completion

Make it engaging and appropriate for ${level} learners.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Exercise generation error:', error);
      return "I couldn't generate an exercise right now. Please try again.";
    }
  }

  // Conversation starter based on level
  getConversationStarters(level) {
    const starters = {
      Beginner: [
        { text: "Hello! 👋 I'm Emma, your English tutor. What's your name?", icon: "👤" },
        { text: "Let's start with something simple. How are you today?", icon: "😊" },
        { text: "Would you like to learn some basic phrases today?", icon: "📚" }
      ],
      Intermediate: [
        { text: "Hi there! I'm Emma. What would you like to practice today?", icon: "🎯" },
        { text: "Tell me about your day - let's practice conversation!", icon: "💬" },
        { text: "Shall we work on grammar, vocabulary, or conversation?", icon: "📝" }
      ],
      Advanced: [
        { text: "Greetings! I'm Emma. What aspect of English shall we explore today?", icon: "🔍" },
        { text: "Let's dive into advanced topics. Any particular area of interest?", icon: "🎓" },
        { text: "Would you prefer to discuss current events or focus on specific skills?", icon: "🌍" }
      ]
    };

    return starters[level] || starters.Beginner;
  }
}

module.exports = new GeminiService();
