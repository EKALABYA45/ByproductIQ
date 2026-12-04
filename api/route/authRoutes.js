import { Router } from 'express';
import { extractBearerToken } from '../controller/supabaseClient.js';
import { requireAuth, optionalAuth } from '../middleware/authMiddleware.js';
import {
  getUserByIdController,
  loginController,
  logoutController,
  registerController,
  sessionController,
  updateProfileController,
} from '../controller/authController.js';

const router = Router();

router.post('/login', async (req, res) => {
  const result = await loginController(req.body || {});
  res.status(result.status).json(result.payload);
});

router.post('/register', async (req, res) => {
  const result = await registerController(req.body || {});
  res.status(result.status).json(result.payload);
});

router.get('/session', requireAuth, async (req, res) => {
  const result = await sessionController(req.accessToken);
  res.status(result.status).json(result.payload);
});

router.patch('/profile', requireAuth, async (req, res) => {
  const result = await updateProfileController(req.accessToken, req.body || {});
  res.status(result.status).json(result.payload);
});

router.post('/logout', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await logoutController(token);
  res.status(result.status).json(result.payload);
});

router.get('/users/:id', optionalAuth, async (req, res) => {
  const result = await getUserByIdController(req.params.id, req.accessToken || null);
  res.status(result.status).json(result.payload);
});

export default router;
