import { Router } from 'express';
import {
  getProviders,
  getSingleSong,
  getSongs,
  searchCatalog,
  verifySong,
} from '../controllers/songController.js';
import { sanitizePagination } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/providers/status', getProviders);
router.get('/search', sanitizePagination, searchCatalog);
router.get('/', sanitizePagination, getSongs);
router.get('/:id/verify', verifySong);
router.get('/:id', getSingleSong);

export default router;
