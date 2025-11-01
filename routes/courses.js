const express = require('express');
const multer = require('multer');
const path = require('path');
const Course = require('../models/Course');
const User = require('../models/User');
const { auth, requireSubscription } = require('../middleware/auth');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video and image files are allowed'));
    }
  }
});

// Fallback course data when database is unavailable
const fallbackCourses = [
  {
    _id: '1',
    title: 'English Fundamentals',
    description: 'Master the basics of English grammar, vocabulary, and pronunciation.',
    category: 'grammar',
    level: 'Beginner',
    totalDuration: 480,
    totalLessons: 24,
    price: 0,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  },
  {
    _id: '2',
    title: 'Conversation Skills',
    description: 'Improve your speaking confidence with practical conversation practice.',
    category: 'conversation',
    level: 'Intermediate',
    totalDuration: 360,
    totalLessons: 18,
    price: 29.99,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  },
  {
    _id: '3',
    title: 'Business English',
    description: 'Professional English for workplace communication and presentations.',
    category: 'business',
    level: 'Advanced',
    totalDuration: 600,
    totalLessons: 30,
    price: 49.99,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  },
  {
    _id: '4',
    title: 'IELTS Preparation',
    description: 'Comprehensive preparation for the IELTS exam.',
    category: 'academic',
    level: 'Intermediate',
    totalDuration: 720,
    totalLessons: 36,
    price: 79.99,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  },
  {
    _id: '5',
    title: 'Pronunciation Mastery',
    description: 'Perfect your English pronunciation with targeted exercises.',
    category: 'pronunciation',
    level: 'All Levels',
    totalDuration: 300,
    totalLessons: 15,
    price: 39.99,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  },
  {
    _id: '6',
    title: 'Writing Skills',
    description: 'Develop your English writing skills for academic and professional contexts.',
    category: 'writing',
    level: 'Intermediate',
    totalDuration: 420,
    totalLessons: 21,
    price: 34.99,
    isPublished: true,
    thumbnail: null,
    createdAt: new Date()
  }
];

// Get all courses (with filtering and pagination)
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      level,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Try database first, fallback to static data if unavailable
    let courses;
    let totalCourses;
    
    try {
      const filter = { isPublished: true };
      
      if (category) filter.category = category;
      if (level) filter.level = level;
      if (search) {
        filter.$text = { $search: search };
      }

      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

      courses = await Course.find(filter)
        .sort(sortOptions)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('-lessons.exercises.correctAnswer'); // Hide correct answers

      totalCourses = await Course.countDocuments(filter);
    } catch (dbError) {
      console.warn('Database unavailable, using fallback data:', dbError.message);
      
      // Use fallback data and apply filters
      let filteredCourses = [...fallbackCourses];
      
      if (category) {
        filteredCourses = filteredCourses.filter(course => course.category === category);
      }
      if (level) {
        filteredCourses = filteredCourses.filter(course => course.level === level);
      }
      if (search) {
        const searchLower = search.toLowerCase();
        filteredCourses = filteredCourses.filter(course => 
          course.title.toLowerCase().includes(searchLower) ||
          course.description.toLowerCase().includes(searchLower)
        );
      }
      
      // Apply sorting
      filteredCourses.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        if (sortOrder === 'asc') {
          return aVal > bVal ? 1 : -1;
        } else {
          return aVal < bVal ? 1 : -1;
        }
      });
      
      totalCourses = filteredCourses.length;
      
      // Apply pagination
      const startIndex = (page - 1) * limit;
      courses = filteredCourses.slice(startIndex, startIndex + parseInt(limit));
    }

    res.json({
      courses,
      totalPages: Math.ceil(totalCourses / limit),
      currentPage: parseInt(page),
      total: totalCourses
    });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Failed to get courses' });
  }
});

// Get single course by ID
router.get('/:id', async (req, res) => {
  try {
    let course;
    
    try {
      course = await Course.findById(req.params.id);
    } catch (dbError) {
      console.warn('Database unavailable, using fallback data for course:', req.params.id);
      course = fallbackCourses.find(c => c._id === req.params.id);
    }
    
    if (!course || !course.isPublished) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Remove correct answers from exercises for non-authenticated users
    const courseData = course.toObject();
    courseData.lessons.forEach(lesson => {
      lesson.exercises.forEach(exercise => {
        delete exercise.correctAnswer;
      });
    });

    res.json(courseData);
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({ message: 'Failed to get course' });
  }
});

// Get course with full access (for subscribed users)
router.get('/:id/full', auth, requireSubscription, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course || !course.isPublished) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    console.error('Get full course error:', error);
    res.status(500).json({ message: 'Failed to get course' });
  }
});

// Get lesson by ID (requires subscription)
router.get('/:courseId/lessons/:lessonId', auth, requireSubscription, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const lesson = course.lessons.id(req.params.lessonId);
    
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Update user's study time and streak
    const user = await User.findById(req.userId);
    user.updateStreak();
    await user.save();

    res.json(lesson);
  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({ message: 'Failed to get lesson' });
  }
});

// Complete a lesson
router.post('/:courseId/lessons/:lessonId/complete', auth, requireSubscription, async (req, res) => {
  try {
    const { timeSpent, score } = req.body;
    const user = await User.findById(req.userId);
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const lesson = course.lessons.id(req.params.lessonId);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Check if lesson already completed
    const existingCompletion = user.progress.lessonsCompleted.find(
      completion => completion.lessonId.toString() === req.params.lessonId
    );

    if (!existingCompletion) {
      user.progress.lessonsCompleted.push({
        lessonId: req.params.lessonId,
        completedAt: new Date(),
        timeSpent: timeSpent || 0,
        score: score || 0
      });
    } else {
      // Update existing completion if score is better
      if (score > existingCompletion.score) {
        existingCompletion.score = score;
        existingCompletion.completedAt = new Date();
      }
      existingCompletion.timeSpent += timeSpent || 0;
    }

    // Update total study time
    user.progress.totalStudyTime += timeSpent || 0;

    // Check if course is completed
    const completedLessons = user.progress.lessonsCompleted.filter(
      completion => course.lessons.some(l => l._id.toString() === completion.lessonId.toString())
    );

    if (completedLessons.length === course.lessons.length) {
      const existingCourseCompletion = user.progress.coursesCompleted.find(
        completion => completion.courseId.toString() === req.params.courseId
      );

      if (!existingCourseCompletion) {
        const averageScore = completedLessons.reduce((sum, lesson) => sum + lesson.score, 0) / completedLessons.length;
        user.progress.coursesCompleted.push({
          courseId: req.params.courseId,
          completedAt: new Date(),
          score: averageScore
        });
      }
    }

    await user.save();

    res.json({
      message: 'Lesson completed successfully',
      progress: user.progress
    });
  } catch (error) {
    console.error('Complete lesson error:', error);
    res.status(500).json({ message: 'Failed to complete lesson' });
  }
});

// Get user's course progress
router.get('/:courseId/progress', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const completedLessons = user.progress.lessonsCompleted.filter(
      completion => course.lessons.some(l => l._id.toString() === completion.lessonId.toString())
    );

    const totalLessons = course.lessons.length;
    const completedCount = completedLessons.length;
    const progressPercentage = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;

    const totalTimeSpent = completedLessons.reduce((sum, lesson) => sum + lesson.timeSpent, 0);
    const averageScore = completedLessons.length > 0 
      ? completedLessons.reduce((sum, lesson) => sum + lesson.score, 0) / completedLessons.length 
      : 0;

    res.json({
      courseId: req.params.courseId,
      totalLessons,
      completedLessons: completedCount,
      progressPercentage: Math.round(progressPercentage),
      totalTimeSpent,
      averageScore: Math.round(averageScore),
      completedLessonIds: completedLessons.map(l => l.lessonId),
      isCompleted: completedCount === totalLessons
    });
  } catch (error) {
    console.error('Get course progress error:', error);
    res.status(500).json({ message: 'Failed to get course progress' });
  }
});

// Get course categories
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await Course.distinct('category', { isPublished: true });
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Failed to get categories' });
  }
});

// Get course levels
router.get('/meta/levels', async (req, res) => {
  try {
    const levels = await Course.distinct('level', { isPublished: true });
    res.json({ levels });
  } catch (error) {
    console.error('Get levels error:', error);
    res.status(500).json({ message: 'Failed to get levels' });
  }
});

// Submit exercise answer (requires subscription)
router.post('/:courseId/lessons/:lessonId/exercises/:exerciseIndex/submit', auth, requireSubscription, async (req, res) => {
  try {
    const { answer } = req.body;
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const lesson = course.lessons.id(req.params.lessonId);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const exercise = lesson.exercises[req.params.exerciseIndex];
    if (!exercise) {
      return res.status(404).json({ message: 'Exercise not found' });
    }

    const isCorrect = exercise.correctAnswer.toLowerCase().trim() === answer.toLowerCase().trim();
    const points = isCorrect ? exercise.points : 0;

    res.json({
      correct: isCorrect,
      correctAnswer: exercise.correctAnswer,
      explanation: exercise.explanation,
      points
    });
  } catch (error) {
    console.error('Submit exercise error:', error);
    res.status(500).json({ message: 'Failed to submit exercise' });
  }
});

module.exports = router;
