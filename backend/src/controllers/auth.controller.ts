import { Request, Response, NextFunction } from 'express';
import * as AuthService from '../services/auth.service';
import { loginSchema } from '../validators/auth.validator';
import { successResponse } from '../types/api.types';

export function login(req: Request, res: Response, next: NextFunction): void {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const result = AuthService.login(email, password);
    res.status(200).json(successResponse(result, 'Login successful'));
  } catch (err) {
    next(err);
  }
}
