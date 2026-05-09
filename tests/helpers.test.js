import { buildPagination, sendSuccess, sendError, AppError } from '../src/utils/helpers.js';

const mockFn = () => {
  const calls = [];
  const fn = (...args) => { calls.push(args); return fn._returnValue; };
  fn.mock = { calls };
  fn.mockReturnValue = (val) => { fn._returnValue = val; return fn; };
  return fn;
};

const mockRes = () => {
  const res = {};
  res.status = mockFn().mockReturnValue(res);
  res.json = mockFn().mockReturnValue(res);
  return res;
};

describe('buildPagination', () => {
  test('calculates total pages correctly', () => {
    expect(buildPagination(100, 1, 10).totalPages).toBe(10);
  });
  test('hasNextPage is true when not on last page', () => {
    const r = buildPagination(100, 1, 10);
    expect(r.hasNextPage).toBe(true);
    expect(r.hasPrevPage).toBe(false);
  });
  test('hasPrevPage is true when not on first page', () => {
    expect(buildPagination(100, 3, 10).hasPrevPage).toBe(true);
  });
  test('hasNextPage is false on the last page', () => {
    expect(buildPagination(10, 1, 10).hasNextPage).toBe(false);
  });
  test('handles zero total', () => {
    const r = buildPagination(0, 1, 10);
    expect(r.total).toBe(0);
    expect(r.totalPages).toBe(0);
  });
  test('handles fractional page count by rounding up', () => {
    expect(buildPagination(15, 1, 10).totalPages).toBe(2);
  });
});

describe('AppError', () => {
  test('sets statusCode, message, and isOperational', () => {
    const err = new AppError('Not found', 404);
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Not found');
    expect(err.isOperational).toBe(true);
  });
  test('accepts error details array', () => {
    const err = new AppError('Validation failed', 422, ['Title required', 'Status invalid']);
    expect(err.errors).toHaveLength(2);
  });
});

describe('sendSuccess', () => {
  test('sends 200 by default', () => {
    const res = mockRes();
    sendSuccess(res, { task: 'test' });
    expect(res.status.mock.calls[0][0]).toBe(200);
    expect(res.json.mock.calls[0][0].success).toBe(true);
  });
  test('sends custom status code', () => {
    const res = mockRes();
    sendSuccess(res, {}, 201);
    expect(res.status.mock.calls[0][0]).toBe(201);
  });
});

describe('sendError', () => {
  test('sends error response with success: false', () => {
    const res = mockRes();
    sendError(res, 'Something failed', 400);
    expect(res.status.mock.calls[0][0]).toBe(400);
    expect(res.json.mock.calls[0][0].success).toBe(false);
    expect(res.json.mock.calls[0][0].message).toBe('Something failed');
  });
  test('includes errors array when provided', () => {
    const res = mockRes();
    sendError(res, 'Validation failed', 422, ['Title required']);
    expect(res.json.mock.calls[0][0].errors).toEqual(['Title required']);
  });
});
