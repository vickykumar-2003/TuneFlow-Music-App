import mongoose from 'mongoose';
import Playlist from '../models/Playlist.js';
import User from '../models/User.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import { ensureSongInDb } from '../services/musicProviderService.js';

function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
}

async function getOwnedPlaylist(playlistId, userId) {
  assertValidObjectId(playlistId, 'playlist ID');
  const playlist = await Playlist.findById(playlistId);
  if (!playlist) {
    throw new ApiError(404, 'Playlist not found.');
  }
  if (String(playlist.owner) !== String(userId)) {
    throw new ApiError(403, 'You do not have permission to modify this playlist.');
  }
  return playlist;
}

export async function createPlaylist(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const coverImage = req.body.coverImage ? String(req.body.coverImage).trim() : null;

    if (!name || name.length > 80) {
      return next(new ApiError(400, 'Playlist name must be between 1 and 80 characters.'));
    }

    const playlist = await Playlist.create({
      name,
      description: description.slice(0, 300),
      owner: req.user._id,
      songs: [],
      coverImage,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { playlists: playlist._id },
    });

    const populated = await playlist.populate('songs');
    return res.status(201).json({ playlist: populated });
  } catch (err) {
    return next(err);
  }
}

export async function getUserPlaylists(req, res, next) {
  try {
    const playlists = await Playlist.find({ owner: req.user._id })
      .populate('songs')
      .sort({ updatedAt: -1 });

    return res.json({ playlists });
  } catch (err) {
    return next(err);
  }
}

export async function getPlaylistById(req, res, next) {
  try {
    const playlist = await getOwnedPlaylist(req.params.id, req.user._id);
    await playlist.populate('songs');
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
}

export async function updatePlaylist(req, res, next) {
  try {
    const playlist = await getOwnedPlaylist(req.params.id, req.user._id);

    if (req.body.name !== undefined) {
      const nextName = String(req.body.name).trim();
      if (!nextName || nextName.length > 80) {
        return next(new ApiError(400, 'Playlist name must be between 1 and 80 characters.'));
      }
      playlist.name = nextName;
    }

    if (req.body.description !== undefined) {
      playlist.description = String(req.body.description).trim().slice(0, 300);
    }

    if (req.body.coverImage !== undefined) {
      playlist.coverImage = req.body.coverImage ? String(req.body.coverImage).trim() : null;
    }

    await playlist.save();
    await playlist.populate('songs');
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
}

export async function deletePlaylist(req, res, next) {
  try {
    const playlist = await getOwnedPlaylist(req.params.id, req.user._id);
    await playlist.deleteOne();

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { playlists: playlist._id },
    });

    return res.json({ message: 'Playlist deleted.', id: String(playlist._id) });
  } catch (err) {
    return next(err);
  }
}

export async function addSongToPlaylist(req, res, next) {
  try {
    const playlist = await getOwnedPlaylist(req.params.id, req.user._id);
    const trackOrId = req.body.track || req.body.songId;
    if (!trackOrId) {
      return next(new ApiError(400, 'Provide a songId or track payload.'));
    }

    const song = await ensureSongInDb(trackOrId);
    if (!song) {
      return next(new ApiError(404, 'Song not found or unavailable.'));
    }

    const alreadyAdded = playlist.songs.some((id) => String(id) === String(song._id));
    if (!alreadyAdded) {
      playlist.songs.push(song._id);
      if (!playlist.coverImage && song.coverImage) {
        playlist.coverImage = song.coverImage;
      }
      await playlist.save();
    }

    await playlist.populate('songs');
    return res.json({ playlist, added: !alreadyAdded });
  } catch (err) {
    return next(err);
  }
}

export async function removeSongFromPlaylist(req, res, next) {
  try {
    const playlist = await getOwnedPlaylist(req.params.id, req.user._id);
    const targetParam = req.params.songId;

    // Allow removal by either MongoDB _id or externalId
    await playlist.populate('songs');
    const beforeCount = playlist.songs.length;

    playlist.songs = playlist.songs
      .filter((songDoc) => {
        const matchesMongo = String(songDoc._id) === String(targetParam);
        const matchesExternal = songDoc.externalId && songDoc.externalId === String(targetParam);
        return !matchesMongo && !matchesExternal;
      })
      .map((songDoc) => songDoc._id);

    if (playlist.songs.length !== beforeCount) {
      await playlist.save();
    }

    await playlist.populate('songs');
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
}
