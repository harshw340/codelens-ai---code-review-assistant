import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UserRepository, type UserRecord } from '../storage/repository.js';
import { ApiError } from '../utils/ApiError.js';

const SALT_ROUNDS = 10;

export interface AuthResponse {
  token: string;
  user: UserRecord;
}

export function signAuthToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId }, env.JWT_SECRET, options);
}

export const AuthService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    const existing = await UserRepository.findByEmail(input.email, false);
    if (existing) {
      throw new ApiError(409, 'Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await UserRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    const token = signAuthToken(user.id);
    return { token, user };
  },

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const userWithPassword = await UserRepository.findByEmail(input.email, true);
    if (!userWithPassword || !userWithPassword.password) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(input.password, userWithPassword.password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const { password: _pw, ...safeUser } = userWithPassword;
    const token = signAuthToken(safeUser.id);
    return { token, user: safeUser };
  },

  async getCurrentUser(userId: string): Promise<UserRecord> {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(401, 'User account not found');
    }
    return user;
  },
};
