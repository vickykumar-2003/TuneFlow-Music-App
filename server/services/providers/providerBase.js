import axios from 'axios';

/**
 * Normalizes a track object from any legal music provider into TuneFlow's shared Song shape.
 * Matches the Song schema fields used across backend and frontend.
 */
export function normalizeTrack({
  id,
  title,
  artist,
  album = 'Single',
  coverImage = null,
  audioUrl = null,
  duration = 0,
  genre = 'General',
  language = null,
  releaseYear = null,
  streamType = null,
  isPlayable = null,
  source,
  license,
  licenseUrl = null,
  attribution = null,
  externalUrl = null,
}) {
  const safeAudioUrl = audioUrl ? String(audioUrl).trim() : null;
  const resolvedPlayable =
    typeof isPlayable === 'boolean' ? isPlayable : Boolean(safeAudioUrl);
  const resolvedStreamType =
    streamType || (safeAudioUrl ? 'full' : 'metadata');
  const parsedYear = Number.isInteger(Number(releaseYear))
    ? Number(releaseYear)
    : null;

  return {
    id: String(id),
    title: title?.trim() || 'Untitled Track',
    artist: artist?.trim() || 'Independent Artist',
    album: album?.trim() || 'Single',
    coverImage: coverImage || null,
    audioUrl: safeAudioUrl,
    duration: Number.isFinite(Number(duration)) ? Math.round(Number(duration)) : 0,
    genre: genre?.trim() || 'General',
    language: language ? String(language).trim() : null,
    releaseYear:
      parsedYear && parsedYear >= 1900 && parsedYear <= new Date().getFullYear() + 1
        ? parsedYear
        : null,
    streamType: resolvedStreamType,
    isPlayable: resolvedPlayable,
    source,
    license: license || 'Open License',
    licenseUrl,
    attribution: attribution || `${artist || 'Artist'} via ${source}`,
    externalUrl,
  };
}

/**
 * Verifies that an audio URL responds with a healthy streamable status (2xx/3xx)
 * without downloading the whole file.
 */
export async function verifyAudioUrl(audioUrl, timeoutMs = 4500) {
  if (!audioUrl || typeof audioUrl !== 'string') {
    return { ok: false, reason: 'Missing audio URL' };
  }

  try {
    const headRes = await axios.head(audioUrl, {
      timeout: timeoutMs,
      maxRedirects: 4,
      validateStatus: (status) => status >= 200 && status < 400,
    });
    const contentType = String(headRes.headers['content-type'] || '').toLowerCase();
    if (
      contentType &&
      !contentType.includes('audio') &&
      !contentType.includes('octet-stream') &&
      !contentType.includes('video/mp4') &&
      !contentType.includes('video/webm')
    ) {
      return { ok: false, reason: `Unexpected content-type: ${contentType}` };
    }
    return { ok: true, status: headRes.status, contentType };
  } catch (headErr) {
    // Some open-archive CDNs reject HEAD; fallback to a 1-byte Range GET
    try {
      const rangeRes = await axios.get(audioUrl, {
        timeout: timeoutMs,
        maxRedirects: 4,
        headers: { Range: 'bytes=0-1' },
        responseType: 'arraybuffer',
        validateStatus: (status) => status === 200 || status === 206,
      });
      return {
        ok: true,
        status: rangeRes.status,
        contentType: String(rangeRes.headers['content-type'] || ''),
      };
    } catch (rangeErr) {
      return {
        ok: false,
        reason: rangeErr?.message || headErr?.message || 'Audio source unreachable',
      };
    }
  }
}
