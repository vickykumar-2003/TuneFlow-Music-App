import {
  discoverSongs,
  getCategories,
  getHomeCollections,
  getProviderStatuses,
  getSongById,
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
      page = 1,
      limit = 12,
    } = req.query;
    const data = await discoverSongs({
      section,
      genre,
      category,
      language,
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
      page = 1,
      limit = 16,
    } = req.query;
    const data = await searchSongs({
      query: q,
      genre,
      category,
      language,
      page,
      limit,
    });
    res.json(data);
  } catch (err) {
    next(err);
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
