
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import RefreshToken from '../models/refreshToken.model.js';
import { AppError } from '../utils/helpers.js';


const ISSUER   = process.env.JWT_ISSUER   || 'task-management-api';
const AUDIENCE = process.env.JWT_AUDIENCE || 'task-management-client';

const ACCESS_SECRET  = () => {
  const s = process.env.ACCESS_TOKEN_SECRET;
  if (!s) throw new Error('ACCESS_TOKEN_SECRET env var is not set');
  return s;
};

const REFRESH_SECRET = () => {
  const s = process.env.REFRESH_TOKEN_SECRET;
  if (!s) throw new Error('REFRESH_TOKEN_SECRET env var is not set');
  return s;
};

const ACCESS_TTL_SECONDS  = Number(process.env.ACCESS_TOKEN_TTL_SECONDS)  || 15 * 60;        // 15 min
const REFRESH_TTL_SECONDS = Number(process.env.REFRESH_TOKEN_TTL_SECONDS) || 30 * 24 * 3600; // 30 days

// Helpers

const nowSeconds = () => Math.floor(Date.now() / 1000);

export const signAccessToken = (userId) => {
  const jti = uuidv4();
  const payload = {

    sub: String(userId),   
    iss: ISSUER,          
    aud: AUDIENCE,       
    iat: nowSeconds(),     
    exp: nowSeconds() + ACCESS_TTL_SECONDS,
    jti,                   

    type: 'access',
  };
  return jwt.sign(payload, ACCESS_SECRET(), { algorithm: 'HS256' });
};


export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, ACCESS_SECRET(), {
      algorithms: ['HS256'],
      issuer:     ISSUER,
      audience:   AUDIENCE,
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token expired.', 401, ['TOKEN_EXPIRED']);
    }
    throw new AppError('Invalid access token.', 401, ['TOKEN_INVALID']);
  }
};


export const signRefreshToken = async (userId, familyId) => {
  const jti      = uuidv4();
  const family   = familyId || uuidv4(); // new family on first login
  const expiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);

  const payload = {
    sub:      String(userId),
    iss:      ISSUER,
    aud:      AUDIENCE,
    iat:      nowSeconds(),
    exp:      nowSeconds() + REFRESH_TTL_SECONDS,
    jti,
    familyId: family,
    type:     'refresh',
  };

  const token = jwt.sign(payload, REFRESH_SECRET(), { algorithm: 'HS256' });

  await RefreshToken.create({ jti, familyId: family, user: userId, expiresAt });

  return { token, jti, familyId: family };
};


export const verifyRefreshTokenJwt = (token) => {
  try {
    return jwt.verify(token, REFRESH_SECRET(), {
      algorithms: ['HS256'],
      issuer:     ISSUER,
      audience:   AUDIENCE,
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Refresh token expired. Please log in again.', 401, ['REFRESH_EXPIRED']);
    }
    throw new AppError('Invalid refresh token.', 401, ['REFRESH_INVALID']);
  }
};


export const rotateRefreshToken = async (incomingToken) => {
  
  const payload = verifyRefreshTokenJwt(incomingToken);

  if (payload.type !== 'refresh') {
    throw new AppError('Invalid token type.', 401, ['TOKEN_INVALID']);
  }

  const { jti, familyId, sub: userId } = payload;

  const storedToken = await RefreshToken.findOne({ jti });

  if (!storedToken) {
    throw new AppError('Refresh token not recognised. Please log in again.', 401, ['REFRESH_UNKNOWN']);
  }

  if (storedToken.revoked) {

    await RefreshToken.updateMany({ familyId, user: userId }, { revoked: true });
    throw new AppError(
      'Refresh token reuse detected. All sessions have been revoked. Please log in again.',
      401,
      ['REFRESH_REUSE']
    );
  }

  storedToken.revoked = true;
  await storedToken.save();

  const accessToken            = signAccessToken(userId);
  const { token: refreshToken } = await signRefreshToken(userId, familyId);

  return { accessToken, refreshToken, userId };
};

// Revocation helpers

export const revokeRefreshToken = async (jti) => {
  await RefreshToken.findOneAndUpdate({ jti }, { revoked: true });
};

export const revokeAllUserTokens = async (userId) => {
  await RefreshToken.updateMany({ user: userId, revoked: false }, { revoked: true });
};

// Cookie helpers

export const REFRESH_COOKIE_NAME = 'refreshToken';

export const setRefreshCookie = (res, token) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,                                
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',                             
    maxAge:   REFRESH_TTL_SECONDS * 1000,           
    path:     '/api/v1/auth',                 
  });
};


export const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path:     '/api/v1/auth',
  });
};
