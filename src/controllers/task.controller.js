import Task from '../models/task.model.js';
import { AppError, asyncHandler, sendSuccess, buildPagination } from '../utils/helpers.js';

//  POST /tasks
export const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({ ...req.body, owner: req.user._id });
  sendSuccess(res, { task }, 201);
});

// GET /tasks
export const getAllTasks = asyncHandler(async (req, res) => {
  const { status, priority, search, page, limit, sortBy, sortOrder } = req.query;

  const filter = { owner: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);

  const pagination = buildPagination(total, page, limit);

  sendSuccess(res, { tasks }, 200, { pagination });
});

// GET /tasks/:id 
export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) throw new AppError('Task not found.', 404);
  sendSuccess(res, { task });
});

//  PUT /tasks/:id 
export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { ...req.body },
    { new: true, runValidators: true }
  );
  if (!task) throw new AppError('Task not found.', 404);
  sendSuccess(res, { task });
});

// DELETE /tasks/:id 
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!task) throw new AppError('Task not found.', 404);
  sendSuccess(res, { message: 'Task deleted successfully.' });
});

// DELETE /tasks
export const bulkDeleteTasks = asyncHandler(async (req, res) => {
  const { status } = req.query;
  if (!status) throw new AppError('status query param is required for bulk delete.', 400);

  const result = await Task.deleteMany({ owner: req.user._id, status });
  sendSuccess(res, { deletedCount: result.deletedCount, message: `Deleted ${result.deletedCount} task(s).` });
});

// PATCH /tasks/:id/status
export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { status },
    { new: true, runValidators: true }
  );
  if (!task) throw new AppError('Task not found.', 404);
  sendSuccess(res, { task });
});

// GET /tasks/stats
export const getTaskStats = asyncHandler(async (req, res) => {
  const stats = await Task.aggregate([
    { $match: { owner: req.user._id } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        lowPriority: { $sum: { $cond: [{ $eq: ['$priority', 'low'] }, 1, 0] } },
        mediumPriority: { $sum: { $cond: [{ $eq: ['$priority', 'medium'] }, 1, 0] } },
        highPriority: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
      },
    },
    { $project: { _id: 0 } },
  ]);

  sendSuccess(res, { stats: stats[0] || { total: 0, pending: 0, inProgress: 0, completed: 0 } });
});
