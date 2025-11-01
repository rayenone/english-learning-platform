const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: String,
  videoUrl: {
    type: String,
    required: true
  },
  duration: {
    type: Number, // in minutes
    required: true
  },
  transcript: String,
  subtitles: [{
    start: Number,
    end: Number,
    text: String
  }],
  exercises: [{
    type: {
      type: String,
      enum: ['multiple-choice', 'fill-blank', 'speaking', 'listening', 'writing'],
      required: true
    },
    question: String,
    options: [String], // for multiple choice
    correctAnswer: String,
    explanation: String,
    points: {
      type: Number,
      default: 10
    }
  }],
  vocabulary: [{
    word: String,
    definition: String,
    pronunciation: String,
    example: String,
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced']
    }
  }],
  order: {
    type: Number,
    required: true
  },
  isPreview: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  instructor: {
    name: {
      type: String,
      required: true
    },
    bio: String,
    avatar: String,
    credentials: [String]
  },
  thumbnail: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['grammar', 'vocabulary', 'conversation', 'business', 'academic', 'pronunciation', 'listening', 'writing', 'reading'],
    required: true
  },
  level: {
    type: String,
    enum: ['beginner', 'elementary', 'intermediate', 'upper-intermediate', 'advanced', 'proficient'],
    required: true
  },
  lessons: [lessonSchema],
  totalDuration: {
    type: Number, // in minutes
    default: 0
  },
  totalLessons: {
    type: Number,
    default: 0
  },
  price: {
    type: Number,
    default: 0 // 0 for subscription-based access
  },
  tags: [String],
  difficulty: {
    type: Number,
    min: 1,
    max: 5,
    default: 1
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }],
  learningObjectives: [String],
  isPublished: {
    type: Boolean,
    default: false
  },
  isPremium: {
    type: Boolean,
    default: true
  },
  ratings: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  enrollments: {
    type: Number,
    default: 0
  },
  completionRate: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Calculate total duration and lessons when lessons are modified
courseSchema.pre('save', function(next) {
  if (this.lessons && this.lessons.length > 0) {
    this.totalLessons = this.lessons.length;
    this.totalDuration = this.lessons.reduce((total, lesson) => total + lesson.duration, 0);
  }
  next();
});

// Index for better search performance
courseSchema.index({ title: 'text', description: 'text', tags: 'text' });
courseSchema.index({ category: 1, level: 1 });
courseSchema.index({ isPublished: 1, isPremium: 1 });

module.exports = mongoose.model('Course', courseSchema);
