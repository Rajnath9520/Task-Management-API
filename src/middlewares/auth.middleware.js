import User from '../models/user.model.js';
import { verifyAccessToken } from '../services/token.service.js';
import { AppError, asyncHandler } from '../utils/helpers.js';


export const protect = asyncHandler(async (req, res, next) => {

  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    throw new AppError('Not authenticated. Please provide a Bearer token.', 401);
  }
  const token = auth.split(' ')[1];

  const payload = verifyAccessToken(token);

  if (payload.type !== 'access') {
    throw new AppError('Invalid token type. Use an access token.', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }

  req.user    = user;
  req.tokenId = payload.jti; 
  next();
});
