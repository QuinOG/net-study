const express = require('express');
const { 
  getUserProfile, 
  updateProfile, 
  getUserStats, 
  updateUserStats, 
  getUserAchievements 
} = require('../controllers/user.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const UserStats = require('../models/UserStats');

const router = express.Router();

const MAX_XP_PER_REQUEST = 500;
const MAX_GUEST_IMPORT_XP = 2000;

// All routes below this middleware are protected
router.use(protect);

// Add the XP update endpoint
router.post('/xp', async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body;
    const parsedAmount = Number(amount);

    if (!Number.isInteger(parsedAmount) || parsedAmount <= 0 || parsedAmount > MAX_XP_PER_REQUEST) {
      return res.status(400).json({
        success: false,
        message: `Invalid XP amount provided. Must be an integer between 1 and ${MAX_XP_PER_REQUEST}.`
      });
    }

    let userStats = await UserStats.findOne({ userId });
    let isNewUser = false;

    if (!userStats) {
      isNewUser = true;
      userStats = new UserStats({
        userId,
        totalXP: 0,
        level: 1,
        currentStreak: 0,
        lastLoginDate: new Date()
      });
    }

    userStats.totalXP += parsedAmount;
    await userStats.save();

    return res.status(200).json({
      success: true,
      message: isNewUser ? 'Initial user stats created with XP' : 'XP added successfully',
      data: userStats
    });
  } catch (error) {
    console.error('Error adding XP:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to add XP',
      error: error.message
    });
  }
});

// Import guest progress safely (once per account, capped XP)
router.post('/import-guest', async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      totalXP = 0,
      gamesPlayed = 0,
      questionsAnswered = 0,
      completedLessons = []
    } = req.body || {};

    let userStats = await UserStats.findOne({ userId });
    if (!userStats) {
      userStats = new UserStats({
        userId,
        totalXP: 0,
        level: 1,
        currentStreak: 0,
        lastLoginDate: new Date()
      });
    }

    if (userStats.guestImported) {
      return res.status(400).json({
        status: 'fail',
        message: 'Guest progress has already been imported'
      });
    }

    const rawXP = Number(totalXP);
    const rawGames = Number(gamesPlayed);
    const rawQuestions = Number(questionsAnswered);

    if (
      !Number.isFinite(rawXP) || rawXP < 0 ||
      !Number.isFinite(rawGames) || rawGames < 0 ||
      !Number.isFinite(rawQuestions) || rawQuestions < 0
    ) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid numeric guest stats provided'
      });
    }

    if (completedLessons !== undefined && !Array.isArray(completedLessons)) {
      return res.status(400).json({
        status: 'fail',
        message: 'completedLessons must be an array of strings'
      });
    }

    const safeXP = Math.min(Math.floor(rawXP), MAX_GUEST_IMPORT_XP);
    const safeGames = Math.min(Math.floor(rawGames), 10000);
    const safeQuestions = Math.min(Math.floor(rawQuestions), 100000);
    const validLessons = Array.isArray(completedLessons)
      ? completedLessons.filter((lesson) => typeof lesson === 'string' && lesson.trim().length > 0).map((lesson) => lesson.trim())
      : [];

    userStats.totalXP += safeXP;
    userStats.gamesPlayed = (userStats.gamesPlayed || 0) + safeGames;
    userStats.questionsAnswered = (userStats.questionsAnswered || 0) + safeQuestions;
    userStats.completedLessons = Array.from(
      new Set([...(userStats.completedLessons || []), ...validLessons])
    );
    userStats.guestImported = true;

    await userStats.save();

    return res.status(200).json({
      status: 'success',
      data: {
        stats: userStats
      }
    });
  } catch (error) {
    console.error('Error importing guest stats:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to import guest stats'
    });
  }
});

// User profile routes
router.get('/:id', getUserProfile);
router.patch('/:id', updateProfile);

// User stats routes
router.get('/:id/stats', getUserStats);
router.patch('/:id/stats', updateUserStats);

// User achievements routes
router.get('/:id/achievements', getUserAchievements);

// Admin only routes
router.use(restrictTo('admin'));

// Add admin routes here if needed

module.exports = router;