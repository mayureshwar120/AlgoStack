import { AuthProvider } from '../../generated/prisma/client.js';

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface RefreshDTO {
  refreshToken?: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  provider: AuthProvider;
  createdAt: Date;
}

export interface AuthResult {
  user: UserResponse;
  accessToken: string;
  rawRefreshToken: string;
}

export interface AuthResponseData {
  user: UserResponse;
  accessToken: string;
}

