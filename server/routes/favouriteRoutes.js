import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireBodyFields } from '../middleware/validateMiddleware.js';
import {
  getFavourites,
  toggleFavourite,
  toggleFollowedArtist,
} from '../controllers/favouriteController.js';

const router = Router();

router.use(protect);

router.get('/', getFavourites);
router.post('/artists', requireBodyFields(['artistName']), toggleFollowedArtist);
router.post('/:songId', toggleFavourite);

export default router;
