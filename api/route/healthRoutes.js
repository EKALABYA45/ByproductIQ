import { Router } from 'express';
import {
  getHealthController,
  getSupabaseHealthController,
} from '../controller/healthController.js';

const router = Router();

router.get('/', (_req, res) => {
  const result = getHealthController();
  res.status(result.status).json(result.payload);
});

router.get('/supabase', async (_req, res) => {
  const result = await getSupabaseHealthController();
  res.status(result.status).json(result.payload);
});

export default router;
