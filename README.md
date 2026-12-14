**Live Demo:** https://quote-keeper-v2o8.onrender.com

# Quote Keeper

**Live app:** PASTE YOUR RENDER LINK HERE

A responsive quote-of-the-day application with new quotes from DummyJSON, offline fallback, and a searchable collection of favorites. Built from the Workora Full Stack Development Task 4 starter kit.

![Quote Keeper desktop preview](screenshot.png)

## Features

- Server-side `fetch()` to DummyJSON with a three-second timeout, response validation, and 30 built-in proverbs as fallback.
- A daily quote cached in SQLite until midnight in Asia/Kolkata; simultaneous requests share one fetch.
- Save, search, copy and remove favorites without reloading; duplicate prevention using normalized text and a UNIQUE database constraint.
- Copy to clipboard with manual selection fallback; responsive interface and safe text rendering.

## Run locally

Requires Node.js 22.13+ (tested with 22.16.0; built-in `node:sqlite` may emit an experimental warning).

```sh
npm install
npm start
```

Open http://localhost:3000. In another terminal, run `npm run check` (the original Workora checker) and `npm test` (six additional tests).

To test the fallback, stop the server and run `QUOTES_API_URL=http://127.0.0.1:9 npm start`. To clear local favorites and daily quotes, stop the server and run `npm run reset`.

## API

| Method | Address | What it does |
|---|---|---|
| GET | `/api/quotes/random` | Random `{text, author, source}` |
| GET | `/api/quotes/today` | Cached quote plus India date |
| GET | `/api/favorites?q=` | Saved quotes, newest first, optionally filtered |
| POST | `/api/favorites` | Save `{text, author}`; 201 created, 400 invalid, 409 duplicate |
| DELETE | `/api/favorites/:id` | 204 removed, 404 missing |

## Architecture and persistence

`public/` contains HTML, CSS, and JavaScript. `server.js` exposes Express routes, `api.js` contains validation, external fetching and caching, and `store.js` creates SQLite tables `favorites` and `daily`. `data/quotes.seed.json` contains the original 30 fallback quotes. Runtime data is ignored by Git. Set `DB_PATH` to change the database file location and `QUOTES_API_URL` to configure the external service.

This is a shared demo collection: there is no authentication or private per-user history. Do not save sensitive information. On free Render, the local SQLite database may be lost on restart or redeploy; durable production storage would require a persistent disk or external database.

## Deploy on Render

Create a Node Web Service from this repository, select the free plan, set build command `npm install`, start command `npm start`, health check `/api/favorites`, and `NODE_VERSION=22.16.0`. Add the actual public URL to the top of this README. Test the live endpoint with `node check-api.mjs https://YOUR-APP.onrender.com` and manually check the clipboard in HTTPS.

## Verification

- Original Workora API checker: 14/14 passed via a temporary Node HTTP adapter using the real API logic and SQLite, with upstream service intentionally unavailable.
- Additional automated tests: 6/6 passed, including a simulated valid upstream response, timeout, invalid responses, concurrent daily cache, midnight in India and database reopening.
- Browser interactions checked with a local HTTP bridge and simulated clipboard, including fallback selection, save, duplicate, search, delete, random/daily quote and 375px mobile width.
- Express package installation and normal browser navigation were blocked by the build environment. Run the original checker against the actual Express server and verify real HTTPS clipboard and DummyJSON connectivity before submission.

## Learning reflection

Review the code and add your own notes on external API error handling, caching, database constraints and what you would improve next.
