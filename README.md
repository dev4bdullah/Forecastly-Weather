# Forecastly

A full-stack weather app with a Next.js frontend and a standalone Express backend.
The backend uses Open-Meteo's public weather and geocoding APIs, so no API key ever reaches the browser.

## Screenshots

### Home

![Forecastly home screen](./screenshots/forecastly-home.png)

### City forecast

![Forecastly forecast for London](./screenshots/forecastly-city-forecast.png)

### City comparison

![Forecastly comparison of London and Tokyo](./screenshots/forecastly-city-comparison.png)

## Requirements

- Node.js 20.9 or newer (Next.js 16 requirement; the backend alone runs on Node 18.17+)
- No weather API key required for the default Open-Meteo integration

## Run it locally

Open two terminals.

**Backend**

```bash
cd backend
npm install
npm run dev          # http://localhost:5000
```

**Frontend**

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

`frontend/.env.local` already points at `http://localhost:5000/api`.

## API

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/weather?city=London` | Weather by city name (`City, CC` also works) |
| GET | `/api/weather?lat=51.5&lon=-0.12` | Weather by coordinates |
| GET | `/api/compare?cityA=London&cityB=Tokyo` | Two cities in one response |
| GET | `/api/recent-searches` | Last 5 searched cities (cookie based) |
| POST | `/api/recent-searches` | Body `{ name, country, lat, lon }` |
| DELETE | `/api/recent-searches` | Clear the list |

Errors always look like `{ "error": { "code": "CITY_NOT_FOUND", "message": "..." } }`
with a matching HTTP status (400, 404, 429, 502, 503, 504).

## Forecast coverage

Open-Meteo provides a 7-day forecast with hourly data in the public API, and the app uses it directly without a key.
The frontend shows both the next 24 hours and the daily outlook from that same feed.

## Deploying

**Netlify (configured):** `netlify.toml` builds the Next.js app from `frontend/`, and `frontend/netlify/functions/api.mjs`
serves `/api/*` on the same domain using the backend's weather services. No environment variables are needed.

**Separate hosts:**


- Set `CLIENT_ORIGIN` on the backend to your frontend URL and `NEXT_PUBLIC_API_URL` on the frontend to your API URL.
- With `NODE_ENV=production` the recent-searches cookie is sent as `SameSite=None; Secure`, which is required when
  the frontend and backend live on different domains (HTTPS only).
- Set `TRUST_PROXY=1` behind a reverse proxy so rate limiting sees real client IPs.
- The cache and rate limiter are in memory. That suits a single instance; move them to Redis if you scale out.
