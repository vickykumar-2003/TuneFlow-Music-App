# TuneFlow Production Deployment Guide

Follow these steps to deploy **TuneFlow** publicly over HTTPS so anyone can use and install it on Android, iPhone, tablets, and laptops.

---

## 1. Database Setup — MongoDB Atlas

1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions and copy the password.
3. Under **Network Access**, add your deployment provider's static outbound IP addresses (or use MongoDB Atlas Private Endpoint / VPC peering). Avoid leaving `0.0.0.0/0` enabled permanently in production.
4. Copy your SRV connection string and append the database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/tuneflow?retryWrites=true&w=majority
   ```

---

## 2. Backend Deployment — Render

You can deploy directly using the included [render.yaml](file:///v:/Music-App/render.yaml) Blueprint or manually as a Web Service:

1. Create a new **Web Service** on [Render](https://render.com/) connected to this repository.
2. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set these **Environment Variables** on Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas SRV string
   - `JWT_SECRET` = long random secret string (32+ chars; auto-generated if using `render.yaml`)
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your Vercel URL (e.g. `https://tuneflow.vercel.app`) — **no trailing slash**
   - `ALLOWED_ORIGINS` = comma-separated origins (e.g. `https://tuneflow.vercel.app`)
   - `JAMENDO_CLIENT_ID` = *(optional)* your Jamendo Developer Client ID (Internet Archive works without a key)
4. Verify your deployed API:
   - Open `https://<your-render-service>.onrender.com/api/health`
   - Confirm `"status": "ok"` and `"database": "connected"`.

---

## 3. Frontend & PWA Deployment — Vercel

1. Import this repository into [Vercel](https://vercel.com/).
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build` (runs `prebuild` icon generation + Vite build)
   - **Output Directory:** `dist`
3. Add **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`
4. Deploy! Vercel automatically provisions **HTTPS** and uses [client/vercel.json](file:///v:/Music-App/client/vercel.json) for:
   - React Router SPA rewrites (`/(.*)` → `/index.html`, excluding `/assets/`, `/icons/`, `/sw.js`, `/manifest.webmanifest`)
   - `Cache-Control: no-cache` on `/sw.js` for instant PWA updates
   - `application/manifest+json` MIME header on `/manifest.webmanifest`
5. After getting your final `https://<your-app>.vercel.app` URL, make sure `CLIENT_URL` and `ALLOWED_ORIGINS` on Render match it exactly, then redeploy/restart the Render service if updated.

---

## 4. Mobile PWA Verification Checklist

1. **Android Chrome**: Visit the `https://` Vercel URL → verify the **Install TuneFlow App** banner or Chrome's **Install app** menu appears → install to Home Screen and confirm standalone display mode (no browser address bar).
2. **iPhone / iPad Safari**: Visit the `https://` Vercel URL → tap **Share → Add to Home Screen** → launch from Home Screen icon and confirm splash screen + standalone mode.
3. **Offline Check**: Toggle Airplane Mode while the app is open → confirm the offline status banner appears and cached screens remain navigable while private `/api/*` data is never cached in Service Worker storage.
