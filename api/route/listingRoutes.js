import { Router } from 'express';
import { extractBearerToken } from '../controller/supabaseClient.js';
import {
  createListingController,
  deleteListingController,
  getListingByIdController,
  getListingsController,
  toggleSavedListingController,
  updateListingController,
} from '../controller/listingController.js';

const router = Router();

router.get('/', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await getListingsController(req.query || {}, token);
  res.status(result.status).json(result.payload);
});

router.get('/:id', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await getListingByIdController(req.params.id, token);
  res.status(result.status).json(result.payload);
});

router.post('/', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await createListingController(req.body || {}, token);
  res.status(result.status).json(result.payload);
});

router.patch('/:id', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await updateListingController(req.params.id, req.body || {}, token);
  res.status(result.status).json(result.payload);
});

router.delete('/:id', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await deleteListingController(req.params.id, token);
  res.status(result.status).json(result.payload);
});

router.post('/:id/save', async (req, res) => {
  const token = extractBearerToken(req);
  const result = await toggleSavedListingController(req.params.id, token);
  res.status(result.status).json(result.payload);
});

export default router;
