import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import {
  createListingController,
  deleteListingController,
  getListingByIdController,
  getListingsController,
  getSavedListingsController,
  toggleSavedListingController,
  updateListingController,
} from '../controller/listingController.js';

const router = Router();

router.get('/', optionalAuth, async (req, res) => {
  const result = await getListingsController(req.query || {}, req.accessToken || null);
  res.status(result.status).json(result.payload);
});

router.get('/saved', requireAuth, async (req, res) => {
  const result = await getSavedListingsController(req.accessToken);
  res.status(result.status).json(result.payload);
});

router.get('/:id', optionalAuth, async (req, res) => {
  const result = await getListingByIdController(req.params.id, req.accessToken || null);
  res.status(result.status).json(result.payload);
});

router.post('/', requireAuth, async (req, res) => {
  const result = await createListingController(req.body || {}, req.accessToken);
  res.status(result.status).json(result.payload);
});

router.patch('/:id', requireAuth, async (req, res) => {
  const result = await updateListingController(req.params.id, req.body || {}, req.accessToken);
  res.status(result.status).json(result.payload);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const result = await deleteListingController(req.params.id, req.accessToken);
  res.status(result.status).json(result.payload);
});

router.post('/:id/save', requireAuth, async (req, res) => {
  const result = await toggleSavedListingController(req.params.id, req.accessToken);
  res.status(result.status).json(result.payload);
});

export default router;
