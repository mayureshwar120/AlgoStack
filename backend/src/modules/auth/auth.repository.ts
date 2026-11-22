import { prisma } from '../../utils/prisma.js';
import { User, RefreshToken, AuthProvider } from '../../generated/prisma/client.js';

export const authRepository = {
  async findUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  async findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  },

  async updateUserAvatar(userId: string, avatarUrl: string): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });
  },

  async createUserWithProviderAndToken(
    name: string,
    email: string,
    provider: AuthProvider,
    avatarUrl: string | null,
    tokenHash: string,
    expiresAt: Date
  ): Promise<{ user: User; refreshToken: RefreshToken }> {
    return prisma.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email,
            provider,
            avatarUrl,
          },
        });

        await tx.userSettings.create({
          data: {
            userId: user.id,
          },
        });

        await tx.dashboardStatistics.create({
          data: {
            userId: user.id,
            weeklyProgress: [false, false, false, false, false, false, false],
          },
        });

        const refreshToken = await tx.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });

        return { user, refreshToken };
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );
  },

  async createUserWithDefaults(name: string, email: string, passwordHash: string): Promise<User> {
    return prisma.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email,
            passwordHash,
            provider: 'email',
          },
        });

        await tx.userSettings.create({
          data: {
            userId: user.id,
          },
        });

        await tx.dashboardStatistics.create({
          data: {
            userId: user.id,
            weeklyProgress: [false, false, false, false, false, false, false],
          },
        });

        return user;
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );
  },

  async createRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  },

  async findRefreshTokenByHash(tokenHash: string): Promise<(RefreshToken & { user: User }) | null> {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  },

  async rotateRefreshToken(
    oldTokenId: string,
    userId: string,
    newTokenHash: string,
    newExpiresAt: Date
  ): Promise<RefreshToken> {
    return prisma.$transaction(
      async (tx) => {
        await tx.refreshToken.update({
          where: { id: oldTokenId },
          data: { revoked: true },
        });

        return tx.refreshToken.create({
          data: {
            userId,
            tokenHash: newTokenHash,
            expiresAt: newExpiresAt,
          },
        });
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );
  },

  async revokeRefreshToken(tokenId: string): Promise<RefreshToken> {
    return prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revoked: true },
    });
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<{ count: number }> {
    return prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
  },
};

