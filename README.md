# TuneFlow — Music Streaming Application

TuneFlow is a responsive, installable (PWA) MERN-stack music streaming application built for mobile phones, tablets, laptops, and desktops, focused on legally available free music.

## Features

- **Discovery & Search**: Welcome greeting, genres, trending songs, new releases, recommended music, popular artists, featured albums, and live debounced search with pagination.
- **Legal Free Streaming**: Pluggable backend provider architecture integrating **Internet Archive** (Creative Commons / Public Domain / Netlabels) and **Jamendo API v3.0** (server-side API key protection), with artist and license attribution and stream verification.
- **Persistent Global HTML5 Audio Player**: Play/Pause, Next/Previous, seekable progress bar, volume/mute, shuffle, repeat (`off`/`all`/`one`), queue management, Media Session lock-screen controls, and graceful error/interruption handling.
- **Accounts & Library Sync**: JWT authentication, `bcryptjs` password hashing, protected routes, personal playlists CRUD, Liked Songs, Followed Artists, and Recently Played history stored in MongoDB.
- **Installable PWA**: Web App Manifest, PNG & SVG icons, safe Service Worker (caches public static assets only—never private API responses), Android/Desktop install prompt, iOS Add to Home Screen guide, and offline status indicator.

## Project Structure

- `client/` — React + Vite + Tailwind CSS frontend & PWA
- `server/` — Node.js + Express + MongoDB backend API
- [DEPLOYMENT.md](file:///v:/Music-App/DEPLOYMENT.md) — Production deployment guide for MongoDB Atlas, Render, and Vercel

## Local Development

1. **Backend (`server/`)**:
   ```powershell
   cd server
   copy .env.example .env
   # Set MONGO_URI and a strong JWT_SECRET in .env (optional: JAMENDO_CLIENT_ID)
   npm install
   npm run dev
   ```
2. **Frontend (`client/`)**:
   ```powershell
   cd client
   copy .env.example .env
   npm install
   npm run dev
   ```
3. **Run Tests**:
   ```powershell
   cd server; npm test
   cd ..\client; npm test
   ```
