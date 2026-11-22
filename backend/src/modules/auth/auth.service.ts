import { randomBytes } from 'crypto';
import {
  RegisterDTO,
  LoginDTO,
  AuthResult,
  UserResponse,
} from './auth.types.js';
import { authRepository } from './auth.repository.js';
import {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRawRefreshToken,
  hashRefreshToken,
} from './auth.utils.js';
import { googleAuthService } from './google.service.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../utils/errors.js';
import { User } from '../../generated/prisma/client.js';

const REFRESH_TOKEN_EXPIRY_DAYS = 7;

interface ExtensionAuthCodeEntry {
  userId: string;
  email: string;
  expiresAt: number;
}

const EXTENSION_CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const extensionAuthCodes = new Map<string, ExtensionAuthCodeEntry>();

function cleanupExpiredExtensionCodes(): void {
  const now = Date.now();
  for (const [code, entry] of extensionAuthCodes.entries()) {
    if (entry.expiresAt <= now) {
      extensionAuthCodes.delete(code);
    }
  }
}

function sanitizeUser(user: User): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    provider: user.provider,
    createdAt: user.createdAt,
  };
}

function calculateRefreshExpiry(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);
  return expiresAt;
}

export const authService = {
  async loginWithGoogle(idToken: string): Promise<AuthResult> {
    const payload = await googleAuthService.verifyToken(idToken);
    
    if (!payload.email) {
      throw new UnauthorizedError('Google ID token is missing email address');
    }

    const email = payload.email.trim().toLowerCase();
    const name = payload.name || 'Google User';
    const avatarUrl = payload.picture || null;

    let user = await authRepository.findUserByEmail(email);
    const rawRefreshToken = generateRawRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = calculateRefreshExpiry();

    if (!user) {
      // Create user and refresh token atomically in a single Prisma transaction
      const res = await authRepository.createUserWithProviderAndToken(
        name,
        email,
        'google',
        avatarUrl,
        tokenHash,
        expiresAt
      );
      user = res.user;
    } else {
      // Account linking by email: existing user logs in. Update avatar if missing.
      if (avatarUrl && !user.avatarUrl) {
        user = await authRepository.updateUserAvatar(user.id, avatarUrl);
      }
      // Create refresh token for existing user
      await authRepository.createRefreshToken(user.id, tokenHash, expiresAt);
    }

    const accessToken = generateAccessToken({ userId: user.id, email: user.email });

    return {
      user: sanitizeUser(user),
      accessToken,
      rawRefreshToken,
    };
  },

  async register(dto: RegisterDTO): Promise<AuthResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await authRepository.findUserByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError('Email address is already registered');
    }

    const passwordHash = await hashPassword(dto.password);
    const user = await authRepository.createUserWithDefaults(dto.name.trim(), normalizedEmail, passwordHash);

    const accessToken = generateAccessToken({ userId: user.id, email: user.email });
    const rawRefreshToken = generateRawRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = calculateRefreshExpiry();

    await authRepository.createRefreshToken(user.id, tokenHash, expiresAt);

    return {
      user: sanitizeUser(user),
      accessToken,
      rawRefreshToken,
    };
  },

  async login(dto: LoginDTO): Promise<AuthResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await authRepository.findUserByEmail(normalizedEmail);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await comparePassword(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const accessToken = generateAccessToken({ userId: user.id, email: user.email });
    const rawRefreshToken = generateRawRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = calculateRefreshExpiry();

    await authRepository.createRefreshToken(user.id, tokenHash, expiresAt);

    return {
      user: sanitizeUser(user),
      accessToken,
      rawRefreshToken,
    };
  },

  async refreshToken(rawRefreshToken?: string): Promise<AuthResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const tokenRecord = await authRepository.findRefreshTokenByHash(tokenHash);

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (tokenRecord.revoked) {
      // Reuse of revoked refresh token detected: invalidate all sessions for this user
      await authRepository.revokeAllUserRefreshTokens(tokenRecord.userId);
      throw new UnauthorizedError('Revoked token reuse detected. All active sessions have been invalidated');
    }

    const newRawRefreshToken = generateRawRefreshToken();
    const newTokenHash = hashRefreshToken(newRawRefreshToken);
    const newExpiresAt = calculateRefreshExpiry();

    await authRepository.rotateRefreshToken(tokenRecord.id, tokenRecord.userId, newTokenHash, newExpiresAt);

    const accessToken = generateAccessToken({
      userId: tokenRecord.user.id,
      email: tokenRecord.user.email,
    });

    return {
      user: sanitizeUser(tokenRecord.user),
      accessToken,
      rawRefreshToken: newRawRefreshToken,
    };
  },

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const tokenRecord = await authRepository.findRefreshTokenByHash(tokenHash);

    if (tokenRecord && !tokenRecord.revoked) {
      await authRepository.revokeRefreshToken(tokenRecord.id);
    }
  },

  async getCurrentUser(userId: string): Promise<UserResponse> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found');
    }

    return sanitizeUser(user);
  },

  createExtensionAuthCode(userId: string, email: string): { code: string; expiresIn: number } {
    cleanupExpiredExtensionCodes();
    const code = 'algo_ext_' + randomBytes(24).toString('hex');
    const expiresAt = Date.now() + EXTENSION_CODE_TTL_MS;
    extensionAuthCodes.set(code, {
      userId,
      email,
      expiresAt,
    });
    return {
      code,
      expiresIn: Math.floor(EXTENSION_CODE_TTL_MS / 1000),
    };
  },

  async exchangeExtensionAuthCode(code: string): Promise<{ accessToken: string; user: UserResponse }> {
    cleanupExpiredExtensionCodes();
    if (!code || typeof code !== 'string') {
      throw new UnauthorizedError('Extension connection code is required');
    }

    const entry = extensionAuthCodes.get(code);
    if (!entry) {
      throw new UnauthorizedError('Invalid or expired extension connection code');
    }

    // Immediately delete the code to ensure single-use (anti-replay)
    extensionAuthCodes.delete(code);

    if (entry.expiresAt <= Date.now()) {
      throw new UnauthorizedError('Extension connection code has expired');
    }

    const user = await this.getCurrentUser(entry.userId);
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
    });

    return {
      accessToken,
      user,
    };
  },
};

