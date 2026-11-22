import { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { authService } from './auth.service.js';
import { getRefreshTokenCookieOptions } from './auth.utils.js';
import { sendSuccess } from '../../utils/response.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { env } from '../../utils/env.js';
import { InternalServerError } from '../../utils/errors.js';

export const registerController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const { name, email, password } = req.body;
  const result = await authService.register({ name, email, password });

  res.cookie('refreshToken', result.rawRefreshToken, getRefreshTokenCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
    },
    201,
    'User registered successfully'
  );
});

export const loginController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });

  res.cookie('refreshToken', result.rawRefreshToken, getRefreshTokenCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
    },
    200,
    'Login successful'
  );
});

export const googleAuthController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const { idToken } = req.body;
  const result = await authService.loginWithGoogle(idToken);

  res.cookie('refreshToken', result.rawRefreshToken, getRefreshTokenCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
    },
    200,
    'Google authentication successful'
  );
});

export const googleAuthConfigController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const clientId = env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new InternalServerError('Google OAuth client ID is not configured on the backend server');
  }

  return sendSuccess(
    res,
    {
      clientId,
    },
    200,
    'Google config retrieved successfully'
  );
});

export const refreshController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const rawRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await authService.refreshToken(rawRefreshToken);

  res.cookie('refreshToken', result.rawRefreshToken, getRefreshTokenCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
    },
    200,
    'Token refreshed successfully'
  );
});

export const logoutController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const rawRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  await authService.logout(rawRefreshToken);

  const { maxAge, ...clearOptions } = getRefreshTokenCookieOptions();
  res.clearCookie('refreshToken', clearOptions);

  return sendSuccess(res, { message: 'Logged out successfully' }, 200);
});

export const getCurrentUserController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const user = await authService.getCurrentUser(userId);

    return sendSuccess(res, user, 200);
  }
);

export const createExtensionCodeController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const email = req.user!.email;
    const result = authService.createExtensionAuthCode(userId, email);

    return sendSuccess(res, result, 201, 'Extension authorization code generated');
  }
);

export const exchangeExtensionCodeController = asyncHandler(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { code } = req.body;
    const result = await authService.exchangeExtensionAuthCode(code);

    return sendSuccess(res, result, 200, 'Extension authorized successfully');
  }
);

