// src/routes/auth.routes.ts
import { Router } from 'express';
import { register, identify } from '../controllers/auth.controller';

const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/identification', identify);

export default authRouter;
