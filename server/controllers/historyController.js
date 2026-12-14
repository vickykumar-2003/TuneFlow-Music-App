import User from '../models/User.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import { ensureSongInDb } from '../services/musicProviderService.js';

const MAX_HISTORY_ITEMS = 30;

export async function getHistory(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate('recentlyPlayed.song');
    const items = (user?.recentlyPlayed || [])
      .filter((entry) => Boolean(entry.song))
      .map((entry) => ({
        ...entry.song.toJSON(),
        playedAt: entry.playedAt,
      }));

    return res.json({ history: items });
  } catch (err) {
    return next(err);
  }
}

export async function recordHistory(req, res, next) {
  try {
    const songInput = req.body?.track || req.body?.songId;
    if (!songInput) {
      return next(new ApiError(400, 'Provide a songId or track payload.'));
    }

    const song = await ensureSongInDb(songInput);
    if (!song) {
      return next(new ApiError(404, 'Song not found or unavailable.'));
    }

    const user = await User.findById(req.user._id);
    const filtered = user.recentlyPlayed.filter(
      (entry) => String(entry.song) !== String(song._id)
    );

    user.recentlyPlayed = [
      { song: song._id, playedAt: new Date() },
      ...filtered,
    ].slice(0, MAX_HISTORY_ITEMS);

    await user.save();
    await user.populate('recentlyPlayed.song');

    const items = user.recentlyPlayed
      .filter((entry) => Boolean(entry.song))
      .map((entry) => ({
        ...entry.song.toJSON(),
        playedAt: entry.playedAt,
      }));

    return res.status(201).json({ history: items });
  } catch (err) {
    return next(err);
  }
}
