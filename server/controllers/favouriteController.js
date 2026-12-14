import User from '../models/User.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import { ensureSongInDb } from '../services/musicProviderService.js';

export async function getFavourites(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate('likedSongs');
    return res.json({
      likedSongs: user?.likedSongs || [],
      followedArtists: user?.followedArtists || [],
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleFavourite(req, res, next) {
  try {
    const songInput = req.body?.track || req.params.songId;
    const song = await ensureSongInDb(songInput);
    if (!song) {
      return next(new ApiError(404, 'Song not found or unavailable.'));
    }

    const user = await User.findById(req.user._id);
    const existingIndex = user.likedSongs.findIndex(
      (id) => String(id) === String(song._id)
    );

    let liked = false;
    if (existingIndex >= 0) {
      user.likedSongs.splice(existingIndex, 1);
      liked = false;
    } else {
      user.likedSongs.unshift(song._id);
      liked = true;
    }

    await user.save();
    await user.populate('likedSongs');

    return res.json({
      liked,
      likedSongs: user.likedSongs,
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleFollowedArtist(req, res, next) {
  try {
    const artistName = String(req.body.artistName || '').trim();
    if (!artistName || artistName.length > 160) {
      return next(new ApiError(400, 'Valid artist name is required.'));
    }

    const user = await User.findById(req.user._id);
    const existingIndex = user.followedArtists.findIndex(
      (name) => name.toLowerCase() === artistName.toLowerCase()
    );

    let following = false;
    if (existingIndex >= 0) {
      user.followedArtists.splice(existingIndex, 1);
      following = false;
    } else {
      user.followedArtists.unshift(artistName);
      following = true;
    }

    await user.save();

    return res.json({
      following,
      followedArtists: user.followedArtists,
    });
  } catch (err) {
    return next(err);
  }
}
