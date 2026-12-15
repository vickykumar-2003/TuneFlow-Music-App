import mongoose from 'mongoose';
import Song from '../models/Song.js';
import { env } from '../config/env.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import { verifyAudioUrl } from '../services/providers/providerBase.js';
import {
  discoverSongs,
  getCategories,
  getHomeCollections,
  getProviderStatuses,
  getSongById,
  invalidateCatalogCache,
  searchSongs,
  verifySongStream,
} from '../services/musicProviderService.js';

export async function getSongs(req, res, next) {
  try {
    const {
      section = 'trending',
      genre = '',
      category = '',
      language = '',
      fullOnly = 'false',
      page = 1,
      limit = 12,
    } = req.query;
    const data = await discoverSongs({
      section,
      genre,
      category,
      language,
      fullOnly,
      page,
      limit,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getHomeFeed(_req, res, next) {
  try {
    const data = await getHomeCollections();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function listCategories(_req, res) {
  res.json({ categories: getCategories() });
}

export async function searchCatalog(req, res, next) {
  try {
    const {
      q = '',
      genre = '',
      category = '',
      language = '',
      fullOnly = 'false',
      page = 1,
      limit = 16,
    } = req.query;
    const data = await searchSongs({
      query: q,
      genre,
      category,
      language,
      fullOnly,
      page,
      limit,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function getUploadConfig(_req, res) {
  const configured = Boolean(env.cloudinaryCloudName && env.cloudinaryUploadPreset);
  res.json({
    cloudinaryConfigured: configured,
    cloudName: configured ? env.cloudinaryCloudName : null,
    uploadPreset: configured ? env.cloudinaryUploadPreset : null,
  });
}

export async function getMyUploadedSongs(req, res, next) {
  try {
    const songs = await Song.find({ uploadedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ songs: songs.map((s) => s.toJSON()) });
  } catch (err) {
    next(err);
  }
}

export async function createCustomSong(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const artist = String(req.body.artist || '').trim();
    const album = String(req.body.album || 'Single').trim();
    const coverImage = req.body.coverImage ? String(req.body.coverImage).trim() : null;
    const audioUrl = String(req.body.audioUrl || '').trim();
    const genre = String(req.body.genre || 'Hindi Songs').trim();
    const language = req.body.language ? String(req.body.language).trim() : null;
    const duration = Number(req.body.duration) || 0;
    const releaseYear = Number.isInteger(Number(req.body.releaseYear))
      ? Number(req.body.releaseYear)
      : null;

    if (!title || !artist || !audioUrl) {
      return next(new ApiError(400, 'Song title, singer/artist, and audio URL are required.'));
    }

    if (!/^https?:\/\/.+/i.test(audioUrl)) {
      return next(new ApiError(400, 'Audio URL must start with http:// or https://'));
    }

    if (coverImage && !/^https?:\/\/.+/i.test(coverImage)) {
      return next(new ApiError(400, 'Cover image URL must start with http:// or https://'));
    }

    // Verify that the provided MP3/audio URL actually responds and is streamable
    const streamCheck = await verifyAudioUrl(audioUrl, 6000);
    if (!streamCheck.ok) {
      return next(
        new ApiError(
          400,
          `Audio URL could not be verified as streamable (${streamCheck.reason || 'unreachable'}).`
        )
      );
    }

    const song = await Song.create({
      externalId: `usr_${new mongoose.Types.ObjectId().toString()}`,
      title,
      artist,
      album: album || 'Single',
      coverImage,
      audioUrl,
      duration: Number.isFinite(duration) && duration >= 0 ? Math.round(duration) : 0,
      genre,
      language,
      releaseYear,
      streamType: 'full',
      isPlayable: true,
      source: 'Personal Upload',
      license: 'Personal / Authorized Full Track',
      attribution: `${artist} · Uploaded to Personal Library`,
      uploadedBy: req.user._id,
    });

    invalidateCatalogCache();
    return res.status(201).json({ song: song.toJSON() });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCustomSong(req, res, next) {
  try {
    const song = await Song.findByAnyId(req.params.id);
    if (!song) {
      return next(new ApiError(404, 'Uploaded song not found.'));
    }
    if (!song.uploadedBy || String(song.uploadedBy) !== String(req.user._id)) {
      return next(new ApiError(403, 'You do not have permission to delete this track.'));
    }

    await song.deleteOne();
    invalidateCatalogCache();
    return res.json({ message: 'Uploaded song deleted.', id: String(song._id) });
  } catch (err) {
    return next(err);
  }
}

export async function getSingleSong(req, res, next) {
  try {
    const song = await getSongById(req.params.id);
    if (!song) {
      return res.status(404).json({ message: 'Song not found or unavailable.' });
    }
    res.json(song);
  } catch (err) {
    next(err);
  }
}

export async function verifySong(req, res, next) {
  try {
    const result = await verifySongStream(req.params.id);
    if (!result.found) {
      return res.status(404).json({ ok: false, message: 'Song not found.' });
    }
    res.json({
      ok: result.ok,
      reason: result.reason || null,
      status: result.status || null,
    });
  } catch (err) {
    next(err);
  }
}

export function getProviders(_req, res) {
  res.json({ providers: getProviderStatuses() });
}
