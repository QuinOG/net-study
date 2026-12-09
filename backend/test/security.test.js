const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const express = require('express');
const jwt = require('jsonwebtoken');

const User = require('../src/models/User');
const UserStats = require('../src/models/UserStats');
const Game = require('../src/models/Game');
const userController = require('../src/controllers/user.controller');
const gameController = require('../src/controllers/game.controller');
const leaderboardController = require('../src/controllers/leaderboard.controller');
const userRoutes = require('../src/routes/user.routes');
const app = require('../src/server');

function invokeHandler(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ type: 'response', statusCode: this.statusCode, body: payload });
        return this;
      }
    };

    const next = (err) => {
      resolve({ type: 'next', error: err });
    };

    handler(req, res, next);
  });
}

function createStubRestore() {
  const restores = [];
  return {
    stub(obj, key, impl) {
      const original = obj[key];
      obj[key] = impl;
      restores.push(() => {
        obj[key] = original;
      });
    },
    restoreAll() {
      while (restores.length > 0) {
        restores.pop()();
      }
    }
  };
}

test('server.js configures mongoose sanitizeFilter and exports app cleanly without listening', async () => {
  assert.equal(mongoose.get('sanitizeFilter'), true);

  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/nonexistent-route-check',
          method: 'GET',
          headers: { Origin: 'http://localhost:3000' }
        },
        (response) => {
          let data = '';
          response.on('data', (chunk) => {
            data += chunk;
          });
          response.on('end', () => {
            resolve({
              statusCode: response.statusCode,
              headers: response.headers,
              body: JSON.parse(data)
            });
          });
        }
      );
      req.on('error', reject);
      req.end();
    });

    assert.equal(res.statusCode, 404);
    assert.equal(res.body.status, 'error');
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:3000');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('user.controller.js getUserAchievements rejects cross-account access with 403', async () => {
  const stubs = createStubRestore();
  try {
    let queried = false;
    stubs.stub(UserStats, 'findOne', async () => {
      queried = true;
      return { completedAchievements: ['secret'] };
    });

    const result = await invokeHandler(userController.getUserAchievements, {
      params: { id: 'user-target' },
      user: { id: 'user-attacker', role: 'user' }
    });

    assert.equal(result.type, 'next');
    assert.equal(result.error.statusCode, 403);
    assert.equal(queried, false);
  } finally {
    stubs.restoreAll();
  }
});

test('user.controller.js getUserProfile strips email and private stats on cross-account request', async () => {
  const stubs = createStubRestore();
  try {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    stubs.stub(User, 'findById', async () => ({
      _id: 'user-target',
      username: 'alice',
      displayName: 'Alice',
      avatar: 'a.png',
      email: 'alice@example.com',
      role: 'user',
      createdAt
    }));

    let statsQueried = false;
    stubs.stub(UserStats, 'findOne', async () => {
      statsQueried = true;
      return { totalXP: 900, level: 5 };
    });

    const crossAccount = await invokeHandler(userController.getUserProfile, {
      params: { id: 'user-target' },
      user: { id: 'user-other', role: 'user' }
    });

    assert.equal(crossAccount.type, 'response');
    assert.equal(crossAccount.statusCode, 200);
    assert.deepEqual(crossAccount.body.data, {
      user: {
        _id: 'user-target',
        username: 'alice',
        displayName: 'Alice',
        avatar: 'a.png',
        createdAt
      }
    });
    assert.equal(crossAccount.body.data.user.email, undefined);
    assert.equal(crossAccount.body.data.stats, undefined);
    assert.equal(statsQueried, false);

    const ownerResult = await invokeHandler(userController.getUserProfile, {
      params: { id: 'user-target' },
      user: { id: 'user-target', role: 'user' }
    });

    assert.equal(ownerResult.type, 'response');
    assert.equal(ownerResult.body.data.user.email, 'alice@example.com');
    assert.deepEqual(ownerResult.body.data.stats, { totalXP: 900, level: 5 });
    assert.equal(statsQueried, true);
  } finally {
    stubs.restoreAll();
  }
});

test('user.controller.js updateUserStats blocks totalXP and level mass assignment', async () => {
  const stubs = createStubRestore();
  try {
    const mockStats = {
      userId: 'user-1',
      totalXP: 120,
      level: 2,
      currentStreak: 3,
      completedAchievements: ['first_win'],
      completedLessons: ['m1_l1'],
      async save() {
        return this;
      }
    };
    stubs.stub(UserStats, 'findOne', async () => mockStats);

    const result = await invokeHandler(userController.updateUserStats, {
      params: { id: 'user-1' },
      user: { id: 'user-1', role: 'user' },
      body: {
        totalXP: 999999,
        level: 99,
        currentStreak: 365,
        completedAchievements: ['cheated'],
        xpEarned: 5000,
        completedLessons: ['m1_l1', 'm1_l2', 'm1_l2']
      }
    });

    assert.equal(result.type, 'response');
    assert.equal(result.statusCode, 200);
    assert.equal(mockStats.totalXP, 120);
    assert.equal(mockStats.level, 2);
    assert.equal(mockStats.currentStreak, 3);
    assert.deepEqual(mockStats.completedAchievements, ['first_win']);
    assert.deepEqual(mockStats.completedLessons, ['m1_l1', 'm1_l2']);
  } finally {
    stubs.restoreAll();
  }
});

test('leaderboard.controller.js getGlobalLeaderboard handles missing users and caps limit at 50', async () => {
  const stubs = createStubRestore();
  try {
    let capturedLimit = null;
    const statsRows = [
      { userId: 'u1', totalXP: 500, level: 4, currentStreak: 2 },
      { userId: 'u-deleted', totalXP: 400, level: 3, currentStreak: 1 }
    ];

    stubs.stub(UserStats, 'find', () => ({
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit(n) {
        capturedLimit = n;
        return Promise.resolve(statsRows);
      }
    }));
    stubs.stub(UserStats, 'countDocuments', async () => 2);

    let findFilter = null;
    stubs.stub(User, 'find', async (filter) => {
      findFilter = filter;
      return [{ _id: 'u1', username: 'alice', displayName: 'Alice', avatar: 'a.png' }];
    });

    const result = await invokeHandler(leaderboardController.getGlobalLeaderboard, {
      query: { page: '1', limit: '500' }
    });

    assert.equal(result.type, 'response');
    assert.equal(result.statusCode, 200);
    assert.equal(capturedLimit, 50);
    assert.deepEqual(findFilter, { _id: { $in: ['u1', 'u-deleted'] } });
    assert.equal(result.body.results, 1);
    assert.equal(result.body.data.leaderboard.length, 1);
    assert.equal(result.body.data.leaderboard[0].username, 'alice');
  } finally {
    stubs.restoreAll();
  }
});

test('leaderboard.controller.js getGameLeaderboard puts dateFilter after $unwind and filters missing users', async () => {
  const stubs = createStubRestore();
  try {
    stubs.stub(Game, 'findById', async () => ({
      _id: 'g1',
      name: 'Port Matcher',
      type: 'ports'
    }));

    const pipelines = [];
    stubs.stub(UserStats, 'aggregate', async (pipeline) => {
      pipelines.push(pipeline);
      if (pipelines.length === 1) {
        return [
          { _id: 'u1', highScore: 100, totalGames: 3, fastestCompletion: 12, lastPlayed: new Date() },
          { _id: 'u-missing', highScore: 90, totalGames: 1, fastestCompletion: 20, lastPlayed: new Date() }
        ];
      }
      return [{ total: 2 }];
    });

    stubs.stub(User, 'find', async () => [
      { _id: 'u1', username: 'alice', displayName: 'Alice', avatar: 'a.png' }
    ]);

    const result = await invokeHandler(leaderboardController.getGameLeaderboard, {
      params: { id: 'g1' },
      query: { period: 'weekly', limit: '200', page: '1' }
    });

    assert.equal(result.type, 'response');
    assert.equal(result.statusCode, 200);

    const aggPipeline = pipelines[0];
    const firstMatch = aggPipeline[0].$match;
    const unwindStage = aggPipeline[1].$unwind;
    const secondMatch = aggPipeline[2].$match;
    const limitStage = aggPipeline.find((stage) => '$limit' in stage);

    assert.equal(firstMatch['gameHistory.completedAt'], undefined);
    assert.equal(unwindStage, '$gameHistory');
    assert.ok(secondMatch['gameHistory.completedAt'] && secondMatch['gameHistory.completedAt'].$gte instanceof Date);
    assert.equal(limitStage.$limit, 50);

    assert.equal(result.body.results, 1);
    assert.equal(result.body.data.leaderboard.length, 1);
    assert.equal(result.body.data.leaderboard[0].username, 'alice');
  } finally {
    stubs.restoreAll();
  }
});

test('game.controller.js sanitizes query filters and caps XP at 500 in submitGameResults', async () => {
  const stubs = createStubRestore();
  try {
    let capturedQuery = null;
    stubs.stub(Game, 'find', async (query) => {
      capturedQuery = query;
      return [];
    });

    const listResult = await invokeHandler(gameController.getAllGames, {
      query: { type: { $ne: '' }, difficulty: { $gt: '' } }
    });
    assert.equal(listResult.type, 'response');
    assert.deepEqual(capturedQuery, { isActive: true });

    stubs.stub(Game, 'findById', async () => ({
      _id: 'g-sub',
      type: 'subnetting',
      xpReward: 100
    }));

    const mockStats = {
      userId: 'u1',
      totalXP: 0,
      level: 1,
      gamesPlayed: 0,
      questionsAnswered: 0,
      subnettingChallengesCompleted: 0,
      subnettingChallengesCompletedToday: 0,
      fastestGameCompletion: 999999,
      gameHistory: [],
      async save() {
        return this;
      }
    };
    stubs.stub(UserStats, 'findOne', async () => mockStats);

    const submitResult = await invokeHandler(gameController.submitGameResults, {
      params: { id: 'g-sub' },
      user: { id: 'u1' },
      body: { score: 80, timeSpent: 30, xpEarned: 9999, questionsAnswered: 10 }
    });

    assert.equal(submitResult.type, 'response');
    assert.equal(submitResult.statusCode, 200);
    assert.equal(submitResult.body.data.xpEarned, 500);
    assert.equal(mockStats.totalXP, 500);
    assert.equal(mockStats.gamesPlayed, 1);
    assert.equal(mockStats.questionsAnswered, 10);
    assert.equal(mockStats.subnettingChallengesCompletedToday, 1);
    assert.equal(mockStats.gameHistory.length, 1);
  } finally {
    stubs.restoreAll();
  }
});

test('user.routes.js enforces XP cap on POST /xp and safe once-only import on POST /import-guest', async () => {
  const stubs = createStubRestore();
  const prevSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret';

  try {
    stubs.stub(User, 'findById', async () => ({ id: 'u1', _id: 'u1', role: 'user' }));
    const mockStats = {
      userId: 'u1',
      totalXP: 100,
      level: 2,
      gamesPlayed: 1,
      questionsAnswered: 5,
      completedLessons: ['m1_l1'],
      guestImported: false,
      async save() {
        return this;
      }
    };
    stubs.stub(UserStats, 'findOne', async () => mockStats);

    const testApp = express();
    testApp.use(express.json());
    testApp.use('/api/users', userRoutes);

    const server = testApp.listen(0);
    const { port } = server.address();
    const token = jwt.sign({ id: 'u1' }, process.env.JWT_SECRET);

    const postJson = (path, body) =>
      new Promise((resolve, reject) => {
        const payload = JSON.stringify(body);
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path,
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload)
            }
          },
          (res) => {
            let data = '';
            res.on('data', (chunk) => {
              data += chunk;
            });
            res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(data) }));
          }
        );
        req.on('error', reject);
        req.write(payload);
        req.end();
      });

    try {
      const overXp = await postJson('/api/users/xp', { amount: 501 });
      assert.equal(overXp.statusCode, 400);

      const validXp = await postJson('/api/users/xp', { amount: 250 });
      assert.equal(validXp.statusCode, 200);
      assert.equal(mockStats.totalXP, 350);

      const firstImport = await postJson('/api/users/import-guest', {
        totalXP: 9000,
        gamesPlayed: 4,
        questionsAnswered: 20,
        completedLessons: ['m1_l1', 'm1_l2']
      });
      assert.equal(firstImport.statusCode, 200);
      assert.equal(firstImport.body.status, 'success');
      assert.equal(mockStats.totalXP, 2350);
      assert.equal(mockStats.gamesPlayed, 5);
      assert.equal(mockStats.questionsAnswered, 25);
      assert.deepEqual(mockStats.completedLessons, ['m1_l1', 'm1_l2']);
      assert.equal(mockStats.guestImported, true);

      const secondImport = await postJson('/api/users/import-guest', {
        totalXP: 500
      });
      assert.equal(secondImport.statusCode, 400);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    process.env.JWT_SECRET = prevSecret;
    stubs.restoreAll();
  }
});
