const { catchAsync, AppError } = require('../utils/errorHandler');
const UserStats = require('../models/UserStats');
const User = require('../models/User');
const Game = require('../models/Game');

const MAX_LEADERBOARD_LIMIT = 50;

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), MAX_LEADERBOARD_LIMIT);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const fetchUserMap = async (userIds) => {
  if (!userIds.length) return new Map();
  const users = await User.find({ _id: { $in: userIds } }, 'username displayName avatar');
  return new Map(users.map((user) => [String(user._id), user]));
};

// Get global leaderboard
exports.getGlobalLeaderboard = catchAsync(async (req, res, next) => {
  const { page, limit, skip } = parsePagination(req.query);

  // Get user stats sorted by totalXP
  const userStats = await UserStats.find()
    .sort({ totalXP: -1 })
    .skip(skip)
    .limit(limit);

  // Get total count for pagination
  const total = await UserStats.countDocuments();

  // Batch fetch user details and filter out missing user records
  const userMap = await fetchUserMap(userStats.map((stats) => stats.userId));
  const leaderboardEntries = userStats
    .map((stats) => {
      const user = userMap.get(String(stats.userId));
      if (!user) return null;
      return {
        userId: stats.userId,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        totalXP: stats.totalXP,
        level: stats.level,
        currentStreak: stats.currentStreak
      };
    })
    .filter(Boolean);

  res.status(200).json({
    status: 'success',
    results: leaderboardEntries.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    data: {
      leaderboard: leaderboardEntries
    }
  });
});

// Get game-specific leaderboard
exports.getGameLeaderboard = catchAsync(async (req, res, next) => {
  const gameId = req.params.id;

  // Check if game exists
  const game = await Game.findById(gameId);
  if (!game) {
    return next(new AppError('Game not found', 404));
  }

  const { page, limit, skip } = parsePagination(req.query);

  // Time period filter (all-time, monthly, weekly)
  const period = req.query.period || 'all-time';
  let dateFilter = {};

  if (period === 'monthly') {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    dateFilter = { 'gameHistory.completedAt': { $gte: monthAgo } };
  } else if (period === 'weekly') {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    dateFilter = { 'gameHistory.completedAt': { $gte: weekAgo } };
  }

  // Aggregate to find top performers for this game type
  const aggregationPipeline = [
    // Match users who have played this game type
    { $match: { 'gameHistory.gameType': game.type } },
    // Unwind the game history array
    { $unwind: '$gameHistory' },
    // Match entries for this game type and time period after unwind
    { $match: { 'gameHistory.gameType': game.type, ...dateFilter } },
    // Group by user and calculate metrics
    { $group: {
      _id: '$userId',
      highScore: { $max: '$gameHistory.score' },
      totalGames: { $sum: 1 },
      fastestCompletion: { $min: '$gameHistory.timeSpent' },
      lastPlayed: { $max: '$gameHistory.completedAt' }
    }},
    // Sort by high score (descending)
    { $sort: { highScore: -1 } },
    // Pagination
    { $skip: skip },
    { $limit: limit }
  ];

  const leaderboardData = await UserStats.aggregate(aggregationPipeline);

  // Get total count for pagination
  const countPipeline = [
    { $match: { 'gameHistory.gameType': game.type } },
    { $unwind: '$gameHistory' },
    { $match: { 'gameHistory.gameType': game.type, ...dateFilter } },
    { $group: { _id: '$userId' } },
    { $count: 'total' }
  ];

  const totalCount = await UserStats.aggregate(countPipeline);
  const total = totalCount.length > 0 ? totalCount[0].total : 0;

  // Batch fetch user details and filter out missing user records
  const userMap = await fetchUserMap(leaderboardData.map((entry) => entry._id));
  const leaderboardEntries = leaderboardData
    .map((entry) => {
      const user = userMap.get(String(entry._id));
      if (!user) return null;
      return {
        userId: entry._id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        highScore: entry.highScore,
        totalGames: entry.totalGames,
        fastestCompletion: entry.fastestCompletion,
        lastPlayed: entry.lastPlayed
      };
    })
    .filter(Boolean);

  res.status(200).json({
    status: 'success',
    results: leaderboardEntries.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    data: {
      game: {
        id: game._id,
        name: game.name,
        type: game.type
      },
      period,
      leaderboard: leaderboardEntries
    }
  });
}); 