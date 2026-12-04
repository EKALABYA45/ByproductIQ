import { Router } from 'express';
import { handleChatController } from '../controller/chatController.js';

const router = Router();

router.post('/', handleChatController);

export default router;
