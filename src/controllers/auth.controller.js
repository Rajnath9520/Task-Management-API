import User from '../models/user.model.js';
import {
  signAccessToken,
  signRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  setRefreshCookie,
  clearRefreshCookie,
  verifyRefreshTokenJwt,
  REFRESH_COOKIE_NAME,
} from '../services/token.service.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/helpers.js';

// POST /auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({ name, email, password });

  const accessToken            = signAccessToken(user._id);
  const { token: refreshToken } = await signRefreshToken(user._id);

  setRefreshCookie(res, refreshToken);

  sendSuccess(res, { user, accessToken }, 201);
});

// POST /auth/login 
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  const accessToken            = signAccessToken(user._id);
  const { token: refreshToken } = await signRefreshToken(user._id);

  setRefreshCookie(res, refreshToken);

  user.password = undefined;
  sendSuccess(res, { user, accessToken });
});


export const refresh = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!incomingRefreshToken) {
    throw new AppError('Refresh token not provided.', 401, ['REFRESH_MISSING']);
  }

  const { accessToken, refreshToken } = await rotateRefreshToken(incomingRefreshToken);

  setRefreshCookie(res, refreshToken);

  sendSuccess(res, { accessToken });
});

// POST /auth/logout 

export const logout = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (incomingRefreshToken) {
    try {
      const payload = verifyRefreshTokenJwt(incomingRefreshToken);
      await revokeRefreshToken(payload.jti);
    } catch {
    }
  }

  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Logged out successfully.' });
});

//  POST /auth/logout-all

export const logoutAll = asyncHandler(async (req, res) => {
  await revokeAllUserTokens(req.user._id);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Logged out from all devices.' });
});

// GET /auth/me
export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user });
});
