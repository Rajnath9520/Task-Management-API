import { Router } from 'express';
import { register, login, refresh, logout, logoutAll, getMe } from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authLimiter } from '../middlewares/rateLimiter.middleware.js';
import { registerSchema, loginSchema } from '../validators/schemas.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication — JWT access + refresh token pair
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     description: |
 *       Creates a new account and returns a short-lived **access token** (body)
 *       + a long-lived **refresh token** (HttpOnly cookie `refreshToken`).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:     { type: string, example: John Doe }
 *               email:    { type: string, example: john@example.com }
 *               password: { type: string, example: secret123 }
 *     responses:
 *       201:
 *         description: Registered. Access token in body; refresh token in Set-Cookie.
 *       409:
 *         description: Email already in use.
 *       422:
 *         description: Validation error.
 */
router.post('/register', authLimiter, validate(registerSchema), register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login
 *     tags: [Auth]
 *     description: |
 *       Authenticates the user and returns a short-lived **access token** (body)
 *       + a long-lived **refresh token** (HttpOnly cookie `refreshToken`).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Login successful.
 *       401:
 *         description: Invalid credentials.
 */
router.post('/login', authLimiter, validate(loginSchema), login);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rotate refresh token and get a new access token
 *     tags: [Auth]
 *     description: |
 *       Reads the **refresh token** from the `refreshToken` HttpOnly cookie,
 *       validates and rotates it, then returns a **new access token** (body)
 *       and sets a **new refresh token** cookie.
 *
 *       **Theft detection:** if the same refresh token jti is used twice
 *       (replay attack), the entire token family is revoked and all sessions
 *       for that user are logged out.
 *     responses:
 *       200:
 *         description: New access token issued. New refresh token in Set-Cookie.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:     { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken: { type: string }
 *       401:
 *         description: |
 *           Possible error codes in `errors[]`:
 *           - `REFRESH_MISSING`  — cookie not present
 *           - `REFRESH_EXPIRED`  — JWT has expired
 *           - `REFRESH_INVALID`  — bad signature
 *           - `REFRESH_UNKNOWN`  — jti not in DB
 *           - `REFRESH_REUSE`    — replay detected, family revoked
 */
router.post('/refresh', authLimiter, refresh);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout (current device)
 *     tags: [Auth]
 *     description: |
 *       Revokes the current refresh token and clears the cookie.
 *       The access token remains cryptographically valid until its natural
 *       expiry (15 min) — clients must discard it locally.
 *     responses:
 *       200:
 *         description: Logged out.
 */
router.post('/logout', logout);

/**
 * @swagger
 * /auth/logout-all:
 *   post:
 *     summary: Logout all devices
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     description: |
 *       Revokes **all** refresh tokens for this user across every device.
 *       Requires a valid access token.
 *     responses:
 *       200:
 *         description: All sessions revoked.
 *       401:
 *         description: Not authenticated.
 */
router.post('/logout-all', protect, logoutAll);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Current user.
 *       401:
 *         description: Not authenticated.
 */
router.get('/me', protect, getMe);

export default router;
