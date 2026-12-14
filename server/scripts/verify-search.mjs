import 'dotenv/config';
import { searchSongs, verifySongStream } from '../services/musicProviderService.js';

const TEST_QUERIES = [
  'Arijit Singh',
  'Kumar Sanu',
  '1999 Songs',
  'Bhojpuri Songs',
  'Pawan Singh',
  'Sidhu Moose Wala',
  'Tum Hi Ho',
  'Punjabi Songs',
];

async function runLiveSearchVerification() {
  console.log('=== TuneFlow Search Engine Live Verification ===\n');

  for (const q of TEST_QUERIES) {
    const res = await searchSongs({ query: q, limit: 5 });
    const playable = res.tracks.filter((t) => t.isPlayable && t.audioUrl);
    console.log(
      `Query: "${q}" -> ${res.tracks.length} results (${playable.length} playable, total matched: ${res.total})`
    );

    if (res.tracks[0]) {
      const top = res.tracks[0];
      console.log(
        `  Top: "${top.title}" by ${top.artist} | Album: ${top.album} | Year: ${top.releaseYear ?? 'N/A'} | Lang: ${top.language ?? 'N/A'} | Source: ${top.source} (${top.streamType})`
      );
    }

    if (playable[0]) {
      const check = await verifySongStream(playable[0].id);
      console.log(
        `  Stream Check (${playable[0].source}): ${check.ok ? 'OK' : `FAILED (${check.reason})`}`
      );
    }
    console.log('');
  }
}

runLiveSearchVerification().catch((err) => {
  console.error('Verification script failed:', err);
  process.exit(1);
});
