import { OAuth2Client } from 'google-auth-library';
import { env } from '../../utils/env.js';
import { UnauthorizedError } from '../../utils/errors.js';

const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export const googleAuthService = {
  async verifyToken(idToken: string) {
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      
      if (!payload) {
        throw new UnauthorizedError('Invalid Google ID token payload');
      }

      // Ensure audience matches
      const aud = payload.aud;
      if (aud !== env.GOOGLE_CLIENT_ID) {
        throw new UnauthorizedError('Google ID token audience mismatch');
      }

      // Require email_verified = true
      if (!payload.email_verified) {
        throw new UnauthorizedError('Google email is not verified');
      }

      return payload;
    } catch (error: any) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError(error.message || 'Google authentication failed');
    }
  },
};

