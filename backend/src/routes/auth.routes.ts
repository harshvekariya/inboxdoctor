import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller';

const router = Router();

// POST /api/auth/login
router.post('/login', AuthController.login);

export default router;
