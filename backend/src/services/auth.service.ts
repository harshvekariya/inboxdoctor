import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { JwtPayload, LoginResponse } from '../types/auth.types';
import { HttpError } from '../middlewares/errorHandler';

// Hardcoded user (no database)
const HARDCODED_USER = {
  id: 'admin-001',
  email: 'admin@inboxdoctor.com',
  password: 'admin123',
};

export function login(email: string, password: string): LoginResponse {
  if (
    email !== HARDCODED_USER.email ||
    password !== HARDCODED_USER.password
  ) {
    throw new HttpError('Invalid email or password', 401);
  }

  const payload: JwtPayload = {
    userId: HARDCODED_USER.id,
    email: HARDCODED_USER.email,
  };

  const token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });

  return {
    token,
    user: {
      id: HARDCODED_USER.id,
      email: HARDCODED_USER.email,
    },
  };
}

export function verifyToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, config.jwt.secret) as JwtPayload;
  } catch {
    throw new HttpError('Invalid or expired token', 401);
  }
}
