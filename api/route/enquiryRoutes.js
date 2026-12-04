import { Router } from 'express';
import { extractBearerToken } from '../controller/supabaseClient.js';
import {
  createEnquiryController,
  getEnquiriesController,
  respondEnquiryController,
  sendEnquiryMessageController,
} from '../controller/enquiryController.js';

const router = Router();

router.get('/', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await getEnquiriesController(token);
  res.status(result.status).json(result.payload);
});

router.post('/', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await createEnquiryController(req.body || {}, token);
  res.status(result.status).json(result.payload);
});

router.patch('/:id/respond', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await respondEnquiryController(req.params.id, req.body || {}, token);
  res.status(result.status).json(result.payload);
});

router.post('/:id/messages', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await sendEnquiryMessageController(req.params.id, req.body || {}, token);
  res.status(result.status).json(result.payload);
});

export default router;
