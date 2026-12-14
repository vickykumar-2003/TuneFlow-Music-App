import { Router } from 'express';
import {
  getHomeFeed,
  getProviders,
  getSingleSong,
  getSongs,
  listCategories,
  searchCatalog,
  verifySong,
} from '../controllers/songController.js';
import { sanitizePagination } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/categories', listCategories);
router.get('/home', getHomeFeed);
router.get('/providers/status', getProviders);
router.get('/search', sanitizePagination, searchCatalog);
router.get('/', sanitizePagination, getSongs);
router.get('/:id/verify', verifySong);
router.get('/:id', getSingleSong);

export default router;
