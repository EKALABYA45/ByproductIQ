import { Router } from 'express';
import authRoutes from './authRoutes.js';
import listingRoutes from './listingRoutes.js';
import enquiryRoutes from './enquiryRoutes.js';
import chatRoutes from './chatRoutes.js';
import healthRoutes from './healthRoutes.js';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/listings', listingRoutes);
apiRouter.use('/enquiries', enquiryRoutes);
apiRouter.use('/chat', chatRoutes);
apiRouter.use('/health', healthRoutes);

export default apiRouter;
