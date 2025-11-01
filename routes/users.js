const express = require('express');
const User = require('../models/User');
const Course = require('../models/Course');
const { auth } = require('../middleware/auth');
const router = express.Router();

// Get user dashboard data
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate('progress.coursesCompleted.courseId', 'title thumbnail category')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get recommended courses based on user level and goals
    const recommendedCourses = await Course.find({
      isPublished: true,
      level: { $in: [user.englishLevel] },
      category: { $in: user.learningGoals }
    }).limit(6);

    // Calculate learning statistics
    const stats = {
      totalCourses: user.progress.coursesCompleted.length,
      totalLessons: user.progress.lessonsCompleted.length,
      totalStudyTime: user.progress.totalStudyTime,
      currentStreak: user.progress.streak.current,
      longestStreak: user.progress.streak.longest
    };

    // Get recent activity
    const recentLessons = user.progress.lessonsCompleted
      .sort((a, b) => b.completedAt - a.completedAt)
      .slice(0, 5);

    res.json({
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        englishLevel: user.englishLevel,
        learningGoals: user.learningGoals,
        subscription: user.subscription,
        hasActiveSubscription: user.hasActiveSubscription()
      },
      stats,
      recommendedCourses,
      recentActivity: recentLessons,
      completedCourses: user.progress.coursesCompleted
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ message: 'Failed to get dashboard data' });
  }
});

// Get user learning analytics
router.get('/analytics', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const { timeframe = '30' } = req.query; // days

    const days = parseInt(timeframe);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Filter lessons completed in timeframe
    const recentLessons = user.progress.lessonsCompleted.filter(
      lesson => lesson.completedAt >= startDate
    );

    // Group by date for daily activity
    const dailyActivity = {};
    recentLessons.forEach(lesson => {
      const date = lesson.completedAt.toISOString().split('T')[0];
      if (!dailyActivity[date]) {
        dailyActivity[date] = {
          lessonsCompleted: 0,
          timeSpent: 0,
          averageScore: 0,
          scores: []
        };
      }
      dailyActivity[date].lessonsCompleted++;
      dailyActivity[date].timeSpent += lesson.timeSpent;
      dailyActivity[date].scores.push(lesson.score);
    });

    // Calculate average scores for each day
    Object.keys(dailyActivity).forEach(date => {
      const scores = dailyActivity[date].scores;
      dailyActivity[date].averageScore = scores.length > 0 
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length 
        : 0;
      delete dailyActivity[date].scores;
    });

    // Category performance
    const courses = await Course.find({
      _id: { $in: user.progress.coursesCompleted.map(c => c.courseId) }
    });

    const categoryPerformance = {};
    courses.forEach(course => {
      const completion = user.progress.coursesCompleted.find(
        c => c.courseId.toString() === course._id.toString()
      );
      
      if (!categoryPerformance[course.category]) {
        categoryPerformance[course.category] = {
          coursesCompleted: 0,
          averageScore: 0,
          scores: []
        };
      }
      
      categoryPerformance[course.category].coursesCompleted++;
      categoryPerformance[course.category].scores.push(completion.score);
    });

    // Calculate category averages
    Object.keys(categoryPerformance).forEach(category => {
      const scores = categoryPerformance[category].scores;
      categoryPerformance[category].averageScore = scores.length > 0
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : 0;
      delete categoryPerformance[category].scores;
    });

    // Weekly progress
    const weeklyProgress = [];
    for (let i = 0; i < Math.ceil(days / 7); i++) {
      const weekStart = new Date(startDate);
      weekStart.setDate(weekStart.getDate() + (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const weekLessons = recentLessons.filter(
        lesson => lesson.completedAt >= weekStart && lesson.completedAt <= weekEnd
      );

      weeklyProgress.push({
        week: `Week ${i + 1}`,
        startDate: weekStart,
        endDate: weekEnd,
        lessonsCompleted: weekLessons.length,
        timeSpent: weekLessons.reduce((sum, lesson) => sum + lesson.timeSpent, 0),
        averageScore: weekLessons.length > 0
          ? weekLessons.reduce((sum, lesson) => sum + lesson.score, 0) / weekLessons.length
          : 0
      });
    }

    res.json({
      timeframe: days,
      totalLessons: recentLessons.length,
      totalTimeSpent: recentLessons.reduce((sum, lesson) => sum + lesson.timeSpent, 0),
      averageScore: recentLessons.length > 0
        ? recentLessons.reduce((sum, lesson) => sum + lesson.score, 0) / recentLessons.length
        : 0,
      dailyActivity,
      weeklyProgress,
      categoryPerformance,
      streakData: {
        current: user.progress.streak.current,
        longest: user.progress.streak.longest,
        lastStudyDate: user.progress.streak.lastStudyDate
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Failed to get analytics data' });
  }
});

// Get user achievements/badges
router.get('/achievements', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    const achievements = [];
    
    // Study streak achievements
    if (user.progress.streak.current >= 7) {
      achievements.push({
        id: 'week_streak',
        title: 'Week Warrior',
        description: 'Study for 7 days in a row',
        icon: '🔥',
        earned: true,
        earnedAt: user.progress.streak.lastStudyDate
      });
    }
    
    if (user.progress.streak.current >= 30) {
      achievements.push({
        id: 'month_streak',
        title: 'Monthly Master',
        description: 'Study for 30 days in a row',
        icon: '💪',
        earned: true,
        earnedAt: user.progress.streak.lastStudyDate
      });
    }

    // Course completion achievements
    if (user.progress.coursesCompleted.length >= 1) {
      achievements.push({
        id: 'first_course',
        title: 'First Steps',
        description: 'Complete your first course',
        icon: '🎯',
        earned: true,
        earnedAt: user.progress.coursesCompleted[0].completedAt
      });
    }

    if (user.progress.coursesCompleted.length >= 5) {
      achievements.push({
        id: 'five_courses',
        title: 'Learning Machine',
        description: 'Complete 5 courses',
        icon: '🚀',
        earned: true,
        earnedAt: user.progress.coursesCompleted[4].completedAt
      });
    }

    // Study time achievements
    if (user.progress.totalStudyTime >= 60) { // 1 hour
      achievements.push({
        id: 'hour_studied',
        title: 'Time Keeper',
        description: 'Study for 1 hour total',
        icon: '⏰',
        earned: true
      });
    }

    if (user.progress.totalStudyTime >= 600) { // 10 hours
      achievements.push({
        id: 'ten_hours',
        title: 'Dedicated Learner',
        description: 'Study for 10 hours total',
        icon: '📚',
        earned: true
      });
    }

    // Lesson achievements
    if (user.progress.lessonsCompleted.length >= 10) {
      achievements.push({
        id: 'ten_lessons',
        title: 'Lesson Lover',
        description: 'Complete 10 lessons',
        icon: '📖',
        earned: true
      });
    }

    if (user.progress.lessonsCompleted.length >= 50) {
      achievements.push({
        id: 'fifty_lessons',
        title: 'Knowledge Seeker',
        description: 'Complete 50 lessons',
        icon: '🧠',
        earned: true
      });
    }

    // Perfect score achievements
    const perfectScores = user.progress.lessonsCompleted.filter(lesson => lesson.score === 100);
    if (perfectScores.length >= 5) {
      achievements.push({
        id: 'perfect_five',
        title: 'Perfectionist',
        description: 'Get perfect scores on 5 lessons',
        icon: '⭐',
        earned: true
      });
    }

    res.json({ achievements });
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ message: 'Failed to get achievements' });
  }
});

// Update user learning goals
router.put('/goals', auth, async (req, res) => {
  try {
    const { learningGoals } = req.body;
    
    const validGoals = ['conversation', 'business', 'academic', 'travel', 'exam-prep', 'grammar', 'vocabulary', 'pronunciation'];
    const filteredGoals = learningGoals.filter(goal => validGoals.includes(goal));

    const user = await User.findByIdAndUpdate(
      req.userId,
      { learningGoals: filteredGoals },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Learning goals updated successfully',
      learningGoals: user.learningGoals
    });
  } catch (error) {
    console.error('Update goals error:', error);
    res.status(500).json({ message: 'Failed to update learning goals' });
  }
});

// Get user's bookmarked/favorite content (placeholder for future feature)
router.get('/favorites', auth, async (req, res) => {
  try {
    // This would be implemented with a favorites system
    res.json({
      courses: [],
      lessons: [],
      vocabulary: []
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ message: 'Failed to get favorites' });
  }
});

module.exports = router;
