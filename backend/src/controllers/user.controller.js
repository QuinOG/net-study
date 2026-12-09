const { catchAsync, AppError } = require('../utils/errorHandler');
const User = require('../models/User');
const UserStats = require('../models/UserStats');

// Get user profile
exports.getUserProfile = catchAsync(async (req, res, next) => {
  const userId = req.params.id;
  const isOwnerOrAdmin = userId === req.user.id || req.user.role === 'admin';

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  if (!isOwnerOrAdmin) {
    return res.status(200).json({
      status: 'success',
      data: {
        user: {
          _id: user._id,
          username: user.username,
          displayName: user.displayName,
          avatar: user.avatar,
          createdAt: user.createdAt
        }
      }
    });
  }

  const userStats = await UserStats.findOne({ userId: user._id });

  res.status(200).json({
    status: 'success',
    data: {
      user,
      stats: userStats
    }
  });
});

// Update user profile
exports.updateProfile = catchAsync(async (req, res, next) => {
  // Only allow certain fields to be updated
  const { displayName, avatar } = req.body;
  
  // Check if user is updating their own profile
  if (req.params.id !== req.user.id && req.user.role !== 'admin') {
    return next(new AppError('You can only update your own profile', 403));
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    { displayName, avatar },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    return next(new AppError('User not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser
    }
  });
});

// Get user statistics
exports.getUserStats = catchAsync(async (req, res, next) => {
  const userId = req.params.id;

  // Check if user is requesting their own stats or is an admin
  if (userId !== req.user.id && req.user.role !== 'admin') {
    return next(new AppError('You can only view your own stats', 403));
  }

  const userStats = await UserStats.findOne({ userId });
  if (!userStats) {
    return next(new AppError('User stats not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      stats: userStats
    }
  });
});

// Update user statistics (used after completing games)
const SAFE_USER_STAT_FIELDS = ['completedLessons'];
const BLOCKED_STAT_FIELDS = new Set([
  '_id',
  'userId',
  'totalXP',
  'level',
  'currentStreak',
  'completedAchievements'
]);

exports.updateUserStats = catchAsync(async (req, res, next) => {
  const userId = req.params.id;

  // Check if user is updating their own stats or is an admin
  if (userId !== req.user.id && req.user.role !== 'admin') {
    return next(new AppError('You can only update your own stats', 403));
  }

  const userStats = await UserStats.findOne({ userId });
  if (!userStats) {
    return next(new AppError('User stats not found', 404));
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const allowedKeys = req.user.role === 'admin'
    ? Object.keys(body).filter((key) => !BLOCKED_STAT_FIELDS.has(key))
    : SAFE_USER_STAT_FIELDS.filter((key) => Object.prototype.hasOwnProperty.call(body, key));

  for (const key of allowedKeys) {
    if (key === 'completedLessons') {
      if (!Array.isArray(body.completedLessons) || body.completedLessons.some((item) => typeof item !== 'string')) {
        return next(new AppError('completedLessons must be an array of strings', 400));
      }
      userStats.completedLessons = Array.from(
        new Set(body.completedLessons.map((item) => item.trim()).filter(Boolean))
      );
    } else {
      userStats[key] = body[key];
    }
  }

  await userStats.save();

  res.status(200).json({
    status: 'success',
    data: {
      stats: userStats
    }
  });
});

// Get user achievements
exports.getUserAchievements = catchAsync(async (req, res, next) => {
  const userId = req.params.id;

  if (userId !== req.user.id && req.user.role !== 'admin') {
    return next(new AppError('You can only view your own achievements', 403));
  }

  const userStats = await UserStats.findOne({ userId });
  if (!userStats) {
    return next(new AppError('User stats not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      achievements: userStats.completedAchievements
    }
  });
}); 