const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { MVP_ROOM_ID } = require('../realtime/socket');
const { getActiveUserIds } = require('../realtime/presence');

const router = express.Router();

router.use(requireAuth);

// POST /tasks
// creates a task, auto-assigned to the current user
// broadcasts task:created to the room
router.post('/', async (req, res, next) => {
  try {
    const { title, description, priority } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        error: {
          code: 'MISSING_TITLE',
          message: 'Title is required',
        },
      });
    }

    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      description: description?.trim() || '',
      priority: priority || 'medium',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(MVP_ROOM_ID).emit('task:created', {
        taskId: task._id,
        userId: task.userId,
        title: task.title,
        description: task.description,
        status: task.status,
        isCurrent: task.isCurrent,
        priority: task.priority,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      });
    }

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

// GET /tasks
// returns active users and their tasks, grouped by user
// includes empty-state for users without tasks
// TODO: add roomId filtering for multi-rooms
router.get('/', async (req, res, next) => {
  try {
    const activeIds = getActiveUserIds();

    const [activeUsers, tasks] = await Promise.all([
      User.find({ _id: { $in: activeIds } }, 'name username profilePhoto'),
      Task.find({}).sort({ createdAt: 1 }),
    ]);

    const tasksByUser = {};
    for (const task of tasks) {
      const key = task.userId.toString();
      if (!tasksByUser[key]) tasksByUser[key] = [];
      tasksByUser[key].push({
        taskId: task._id,
        title: task.title,
        description: task.description,
        status: task.status,
        isCurrent: task.isCurrent,
        priority: task.priority,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      });
    }

    const users = activeUsers.map((user) => ({
      userId: user._id,
      name: user.name,
      username: user.username,
      profilePhoto: user.profilePhoto,
      tasks: tasksByUser[user._id.toString()] || [],
    }));

    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// PATCH /tasks/:taskId
// updates a task, only if it belongs to the current user
router.patch('/:taskId', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { title, description, status, isCurrent, priority } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        error: {
          code: 'TASK_NOT_FOUND',
          message: 'Task not found',
        },
      });
    }

    if (!task.userId.equals(req.user._id)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to modify this task',
        },
      });
    }

    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) task.description = description.trim();
    if (status !== undefined) task.status = status;
    if (isCurrent !== undefined) task.isCurrent = isCurrent;
    if (priority !== undefined) task.priority = priority;

    await task.save();

    const io = req.app.get('io');
    if (io) {
      io.to(MVP_ROOM_ID).emit('task:updated', {
        taskId: task._id,
        userId: task.userId,
        title: task.title,
        description: task.description,
        status: task.status,
        isCurrent: task.isCurrent,
        priority: task.priority,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      });
    }

    res.json({ message: 'Task updated successfully', task });
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/:taskId
// deletes a task, only if it belongs to the current user
router.delete('/:taskId', async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        error: {
          code: 'TASK_NOT_FOUND',
          message: 'Task not found',
        },
      });
    }

    if (!task.userId.equals(req.user._id)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to delete this task',
        },
      });
    }

    await task.deleteOne();

    const io = req.app.get('io');
    if (io) {
      io.to(MVP_ROOM_ID).emit('task:deleted', {
        taskId: task._id,
        userId: task.userId,
      });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
