// Sample data script to populate the database with initial courses and content
const mongoose = require('mongoose');
const Course = require('./models/Course');
const User = require('./models/User');
require('dotenv').config();

// Sample courses data
const sampleCourses = [
  {
    title: "English Fundamentals",
    description: "Master the basics of English grammar, vocabulary, and pronunciation. Perfect for beginners starting their English learning journey.",
    instructor: {
      name: "Sarah Johnson",
      bio: "Certified ESL teacher with 10+ years of experience",
      avatar: "/images/instructors/sarah.jpg",
      credentials: ["TESOL Certified", "Master's in Applied Linguistics", "Cambridge CELTA"]
    },
    thumbnail: "/images/courses/fundamentals.jpg",
    category: "grammar",
    level: "beginner",
    lessons: [
      {
        title: "Introduction to English Alphabet",
        description: "Learn the English alphabet and basic pronunciation",
        videoUrl: "/videos/lessons/alphabet.mp4",
        duration: 15,
        transcript: "Welcome to your first English lesson. Today we'll learn the English alphabet...",
        exercises: [
          {
            type: "multiple-choice",
            question: "How many letters are in the English alphabet?",
            options: ["24", "25", "26", "27"],
            correctAnswer: "26",
            explanation: "The English alphabet has 26 letters from A to Z.",
            points: 10
          }
        ],
        vocabulary: [
          {
            word: "alphabet",
            definition: "A set of letters used in a language",
            pronunciation: "/ˈælfəbet/",
            example: "The English alphabet has 26 letters.",
            difficulty: "beginner"
          }
        ],
        order: 1,
        isPreview: true
      },
      {
        title: "Basic Greetings",
        description: "Learn common English greetings and introductions",
        videoUrl: "/videos/lessons/greetings.mp4",
        duration: 20,
        transcript: "In this lesson, we'll learn how to greet people in English...",
        exercises: [
          {
            type: "multiple-choice",
            question: "Which is a formal greeting?",
            options: ["Hey!", "What's up?", "Good morning", "Yo!"],
            correctAnswer: "Good morning",
            explanation: "Good morning is a formal and polite way to greet someone.",
            points: 10
          }
        ],
        vocabulary: [
          {
            word: "greeting",
            definition: "A polite word or sign of welcome",
            pronunciation: "/ˈɡriːtɪŋ/",
            example: "Hello is a common greeting.",
            difficulty: "beginner"
          }
        ],
        order: 2
      }
    ],
    tags: ["beginner", "grammar", "basics", "foundation"],
    difficulty: 1,
    learningObjectives: [
      "Understand basic English alphabet",
      "Use common greetings",
      "Introduce yourself in English",
      "Recognize basic vocabulary"
    ],
    isPublished: true,
    isPremium: false
  },
  {
    title: "Conversation Skills Mastery",
    description: "Improve your speaking confidence with practical conversation practice. Learn to express yourself naturally in everyday situations.",
    instructor: {
      name: "Michael Chen",
      bio: "Native English speaker and conversation coach",
      avatar: "/images/instructors/michael.jpg",
      credentials: ["TEFL Certified", "Conversation Specialist", "Public Speaking Coach"]
    },
    thumbnail: "/images/courses/conversation.jpg",
    category: "conversation",
    level: "intermediate",
    lessons: [
      {
        title: "Small Talk Essentials",
        description: "Master the art of small talk in English",
        videoUrl: "/videos/lessons/small-talk.mp4",
        duration: 25,
        transcript: "Small talk is an important skill for English conversations...",
        exercises: [
          {
            type: "speaking",
            question: "Practice introducing yourself to a new colleague",
            correctAnswer: "Sample response with name, job, and interests",
            explanation: "A good introduction includes your name, what you do, and something personal.",
            points: 15
          }
        ],
        vocabulary: [
          {
            word: "colleague",
            definition: "A person you work with",
            pronunciation: "/ˈkɒliːɡ/",
            example: "I had lunch with my colleague today.",
            difficulty: "intermediate"
          }
        ],
        order: 1
      },
      {
        title: "Expressing Opinions",
        description: "Learn to share your thoughts and opinions confidently",
        videoUrl: "/videos/lessons/opinions.mp4",
        duration: 30,
        transcript: "In this lesson, we'll learn different ways to express opinions...",
        exercises: [
          {
            type: "fill-blank",
            question: "Complete: I _____ that this movie is excellent.",
            correctAnswer: "think",
            explanation: "Common verbs for expressing opinions include think, believe, feel.",
            points: 10
          }
        ],
        vocabulary: [
          {
            word: "opinion",
            definition: "A view or judgment about something",
            pronunciation: "/əˈpɪnjən/",
            example: "In my opinion, this is the best restaurant in town.",
            difficulty: "intermediate"
          }
        ],
        order: 2
      }
    ],
    tags: ["conversation", "speaking", "intermediate", "communication"],
    difficulty: 3,
    learningObjectives: [
      "Engage in small talk confidently",
      "Express opinions clearly",
      "Ask follow-up questions",
      "Maintain natural conversation flow"
    ],
    isPublished: true,
    isPremium: true
  },
  {
    title: "Business English Mastery",
    description: "Professional English for workplace communication, presentations, and business meetings. Advance your career with confident business communication.",
    instructor: {
      name: "Emma Thompson",
      bio: "Business English specialist with corporate training experience",
      avatar: "/images/instructors/emma.jpg",
      credentials: ["MBA", "Business English Certified", "Corporate Trainer"]
    },
    thumbnail: "/images/courses/business.jpg",
    category: "business",
    level: "advanced",
    lessons: [
      {
        title: "Professional Email Writing",
        description: "Write clear, professional emails that get results",
        videoUrl: "/videos/lessons/emails.mp4",
        duration: 35,
        transcript: "Professional email communication is crucial in business...",
        exercises: [
          {
            type: "writing",
            question: "Write a professional email requesting a meeting",
            correctAnswer: "Sample professional email format",
            explanation: "Professional emails should be clear, concise, and polite.",
            points: 20
          }
        ],
        vocabulary: [
          {
            word: "agenda",
            definition: "A list of items to be discussed at a meeting",
            pronunciation: "/əˈdʒendə/",
            example: "Please review the meeting agenda before tomorrow.",
            difficulty: "advanced"
          }
        ],
        order: 1
      },
      {
        title: "Presentation Skills",
        description: "Deliver compelling presentations in English",
        videoUrl: "/videos/lessons/presentations.mp4",
        duration: 40,
        transcript: "Effective presentations require clear structure and confident delivery...",
        exercises: [
          {
            type: "speaking",
            question: "Present a 2-minute introduction to your company",
            correctAnswer: "Well-structured company introduction",
            explanation: "Good presentations have clear opening, body, and conclusion.",
            points: 25
          }
        ],
        vocabulary: [
          {
            word: "presentation",
            definition: "A formal talk giving information about something",
            pronunciation: "/ˌprezənˈteɪʃən/",
            example: "She gave an excellent presentation about our new product.",
            difficulty: "advanced"
          }
        ],
        order: 2
      }
    ],
    tags: ["business", "professional", "advanced", "workplace"],
    difficulty: 4,
    learningObjectives: [
      "Write professional emails",
      "Deliver effective presentations",
      "Participate in business meetings",
      "Use business vocabulary confidently"
    ],
    isPublished: true,
    isPremium: true
  }
];

// Function to populate database
async function populateDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/english-learning');
    console.log('Connected to MongoDB');

    // Clear existing courses
    await Course.deleteMany({});
    console.log('Cleared existing courses');

    // Insert sample courses
    const insertedCourses = await Course.insertMany(sampleCourses);
    console.log(`Inserted ${insertedCourses.length} sample courses`);

    // Update course statistics
    for (let course of insertedCourses) {
      course.totalLessons = course.lessons.length;
      course.totalDuration = course.lessons.reduce((total, lesson) => total + lesson.duration, 0);
      await course.save();
    }

    console.log('Updated course statistics');
    console.log('Sample data population completed successfully!');

    // Display course information
    console.log('\nCreated Courses:');
    insertedCourses.forEach(course => {
      console.log(`- ${course.title} (${course.level}) - ${course.totalLessons} lessons, ${course.totalDuration} minutes`);
    });

  } catch (error) {
    console.error('Error populating database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
if (require.main === module) {
  populateDatabase();
}

module.exports = { populateDatabase, sampleCourses };
