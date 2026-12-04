import { Router } from 'express';
import { uploadImageController } from '../controller/uploadController.js';

const router = Router();

router.post('/', async (req, res) => {
  const result = await uploadImageController(req.body || {});
  res.status(result.status).json(result.payload);
});

export default router;
