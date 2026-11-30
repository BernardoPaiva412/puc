import { Router } from 'express';
import verification from '../middlewares/verification.middleware';
import { updateTaste } from '../controllers/auth.controller';

const tastesRouter = Router();

tastesRouter.patch('/tastes/:tasteId', verification, updateTaste);

export { tastesRouter };