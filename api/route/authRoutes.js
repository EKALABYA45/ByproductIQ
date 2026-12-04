import { Router } from 'express';
import { extractBearerToken } from '../controller/supabaseClient.js';
import {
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

router.get('/session', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await sessionController(token);
  res.status(result.status).json(result.payload);
});

router.patch('/profile', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await updateProfileController(token, req.body || {});
  res.status(result.status).json(result.payload);
});

router.post('/logout', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await logoutController(token);
  res.status(result.status).json(result.payload);
});

export default router;
