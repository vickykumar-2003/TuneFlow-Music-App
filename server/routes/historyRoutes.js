import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getHistory, recordHistory } from '../controllers/historyController.js';

const router = Router();

router.use(protect);

router.get('/', getHistory);
router.post('/', recordHistory);

export default router;
