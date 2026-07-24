const express = require('express');
const User = require('../models/User');
const Task = require('../models/Task');
const StudySession = require('../models/StudySession');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const POINTS_PER_TASK = 1;

// GET /leaderboard
router.get('/', async (req, res, next) => {
  try {
    const [users, studyByUser, completedTasksByUser] = await Promise.all([
      User.find({}, 'username name profilePhoto'),
      StudySession.aggregate([
        {
          $group: {
            _id: '$userId',
            totalSeconds: { $sum: '$durationSeconds' },
          },
        },
      ]),
      Task.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
      ]),
    ]);

    const secondsByUser = new Map(
      studyByUser.map((s) => [s._id.toString(), s.totalSeconds])
    );
    const tasksByUser = new Map(
      completedTasksByUser.map((t) => [t._id.toString(), t.count])
    );

    const entries = users.map((user) => {
      const id = user._id.toString();
      const totalSeconds = secondsByUser.get(id) ?? 0;
      const hoursStudied = Math.round((totalSeconds / 3600) * 10) / 10;
      const tasksCompleted = tasksByUser.get(id) ?? 0;
      // sessions are not tracked yet
      const pomodoroSessions = 0;
      const points = tasksCompleted * POINTS_PER_TASK;

      return {
        userId: user._id,
        username: user.username,
        name: user.name,
        profilePhoto: user.profilePhoto,
        hoursStudied,
        totalSeconds,
        tasksCompleted,
        pomodoroSessions,
        points,
      };
    });

    // Rank by hours studied, breaking ties by points then earlier signup.
    entries.sort(
      (a, b) => b.hoursStudied - a.hoursStudied || b.points - a.points
    );

    const leaderboard = entries.map((entry, index) => ({
      rank: index + 1,
      ...entry,
    }));

    res.json({ leaderboard });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
