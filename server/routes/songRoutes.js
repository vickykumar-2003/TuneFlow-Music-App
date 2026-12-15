import { Router } from 'express';
import {
  createCustomSong,
  deleteCustomSong,
  getHomeFeed,
  getMyUploadedSongs,
  getProviders,
  getSingleSong,
  getSongs,
  getUploadConfig,
  listCategories,
  searchCatalog,
  verifySong,
} from '../controllers/songController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireBodyFields, sanitizePagination } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/categories', listCategories);
router.get('/home', getHomeFeed);
router.get('/providers/status', getProviders);
router.get('/custom/config', getUploadConfig);
router.get('/custom', protect, getMyUploadedSongs);
router.post(
  '/custom',
  protect,
  requireBodyFields(['title', 'artist', 'audioUrl']),
  createCustomSong
);
router.delete('/custom/:id', protect, deleteCustomSong);
router.get('/search', sanitizePagination, searchCatalog);
router.get('/', sanitizePagination, getSongs);
router.get('/:id/verify', verifySong);
router.get('/:id', getSingleSong);

export default router;
