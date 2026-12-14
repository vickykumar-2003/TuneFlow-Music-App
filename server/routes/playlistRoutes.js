import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireBodyFields } from '../middleware/validateMiddleware.js';
import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  getPlaylistById,
  getUserPlaylists,
  removeSongFromPlaylist,
  updatePlaylist,
} from '../controllers/playlistController.js';

const router = Router();

router.use(protect);

router.post('/', requireBodyFields(['name']), createPlaylist);
router.get('/', getUserPlaylists);
router.get('/:id', getPlaylistById);
router.put('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);
router.post('/:id/songs', addSongToPlaylist);
router.delete('/:id/songs/:songId', removeSongFromPlaylist);

export default router;
