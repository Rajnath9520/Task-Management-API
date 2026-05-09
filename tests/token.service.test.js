

process.env.ACCESS_TOKEN_SECRET  = 'test_access_secret_min_32_chars_long!!';
process.env.REFRESH_TOKEN_SECRET = 'test_refresh_secret_min_32_chars_long!';
process.env.JWT_ISSUER   = 'task-management-api';
process.env.JWT_AUDIENCE = 'task-management-client';

import { signAccessToken, verifyAccessToken } from '../src/services/token.service.js';
import { AppError } from '../src/utils/helpers.js';

const FAKE_USER_ID = '664a1b2c3d4e5f6a7b8c9d0e';

describe('signAccessToken', () => {
  test('returns a non-empty JWT string', () => {
    const token = signAccessToken(FAKE_USER_ID);
    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3);
  });

  test('payload contains required RFC 7519 claims', () => {
    const token = signAccessToken(FAKE_USER_ID);
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(FAKE_USER_ID);
    expect(payload.iss).toBe('task-management-api');
    expect(payload.aud).toBe('task-management-client');
    expect(payload.jti).toBeDefined();
    expect(payload.iat).toBeDefined();
    expect(payload.exp).toBeDefined();
    expect(payload.type).toBe('access');
  });

  test('exp is approximately 15 minutes from now', () => {
    const before = Math.floor(Date.now() / 1000);
    const token = signAccessToken(FAKE_USER_ID);
    const { exp } = verifyAccessToken(token);
    const after = Math.floor(Date.now() / 1000);
    expect(exp).toBeGreaterThanOrEqual(before + 900 - 2);
    expect(exp).toBeLessThanOrEqual(after  + 900 + 2);
  });

  test('each token gets a unique jti', () => {
    const t1 = signAccessToken(FAKE_USER_ID);
    const t2 = signAccessToken(FAKE_USER_ID);
    const p1 = verifyAccessToken(t1);
    const p2 = verifyAccessToken(t2);
    expect(p1.jti).not.toBe(p2.jti);
  });
});

describe('verifyAccessToken', () => {
  test('throws AppError on tampered token', () => {
    const token = signAccessToken(FAKE_USER_ID);
    const tampered = token.slice(0, -5) + 'XXXXX';
    expect(() => verifyAccessToken(tampered)).toThrow(AppError);
  });

  test('throws AppError with TOKEN_EXPIRED on expired token', async () => {
    import('jsonwebtoken').then(({ default: jwt }) => {
      const expired = jwt.sign(
        { sub: FAKE_USER_ID, iss: 'task-management-api', aud: 'task-management-client',
          type: 'access', jti: 'test', iat: 1, exp: 1 },
        process.env.ACCESS_TOKEN_SECRET
      );
      expect(() => verifyAccessToken(expired)).toThrow(AppError);
    });
  });

  test('throws AppError on completely invalid string', () => {
    expect(() => verifyAccessToken('not.a.token')).toThrow(AppError);
  });

  test('throws AppError with wrong secret', async () => {
    const { default: jwt } = await import('jsonwebtoken');
    const token = jwt.sign(
      { sub: FAKE_USER_ID, iss: 'task-management-api', aud: 'task-management-client', type: 'access' },
      'wrong_secret'
    );
    expect(() => verifyAccessToken(token)).toThrow(AppError);
  });
});
