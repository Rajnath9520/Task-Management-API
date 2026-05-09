import Joi from 'joi';

// Task Validators 

export const createTaskSchema = Joi.object({
  title: Joi.string().min(3).max(150).required().messages({
    'string.min': 'Title must be at least 3 characters',
    'string.max': 'Title cannot exceed 150 characters',
    'any.required': 'Title is required',
  }),
  description: Joi.string().max(1000).allow('').optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').default('pending'),
  priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
});

export const updateTaskSchema = Joi.object({
  title: Joi.string().min(3).max(150).messages({
    'string.min': 'Title must be at least 3 characters',
    'string.max': 'Title cannot exceed 150 characters',
  }),
  description: Joi.string().max(1000).allow(''),
  status: Joi.string().valid('pending', 'in-progress', 'completed'),
  priority: Joi.string().valid('low', 'medium', 'high'),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

export const taskQuerySchema = Joi.object({
  status: Joi.string().valid('pending', 'in-progress', 'completed'),
  priority: Joi.string().valid('low', 'medium', 'high'),
  search: Joi.string().max(100).trim(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sortBy: Joi.string().valid('createdAt', 'updatedAt', 'title', 'priority', 'status').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

// Auth Validators

export const registerSchema = Joi.object({
  name: Joi.string().min(2).max(80).required().messages({
    'any.required': 'Name is required',
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required',
  }),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});
