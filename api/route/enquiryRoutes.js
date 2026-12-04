import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createEnquiryController,
  getEnquiriesController,
  respondEnquiryController,
  sendEnquiryMessageController,
} from '../controller/enquiryController.js';

const router = Router();

// All enquiry endpoints require an active authenticated session
router.use(requireAuth);

router.get('/', async (req, res) => {
  const result = await getEnquiriesController(req.accessToken);
  res.status(result.status).json(result.payload);
});

router.post('/', async (req, res) => {
  const result = await createEnquiryController(req.body || {}, req.accessToken);
  res.status(result.status).json(result.payload);
});

router.patch('/:id/respond', async (req, res) => {
  const result = await respondEnquiryController(req.params.id, req.body || {}, req.accessToken);
  res.status(result.status).json(result.payload);
});

router.post('/:id/messages', async (req, res) => {
  const result = await sendEnquiryMessageController(req.params.id, req.body || {}, req.accessToken);
  res.status(result.status).json(result.payload);
});

export default router;
