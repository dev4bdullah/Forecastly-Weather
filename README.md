# Forecastly

Forecastly is a full-stack weather dashboard that turns raw weather data into a readable, decision-friendly overview. The app focuses on quick answers: what is the weather right now, what is expected over the next hours and days, how does one city compare with another, and how clean is the air in the current location.

The project follows a clean split between a Next.js frontend and an Express backend. The backend is the only component that talks to Open-Meteo, which keeps the browser free from API credentials and simplifies deployment.

## Output Screens

### Home

![Forecastly home screen output](./screenshots/forecastly-home.png)

### City forecast

![Forecastly city forecast output for London](./screenshots/forecastly-city-forecast.png)

### City comparison

![Forecastly city comparison output for London and Tokyo](./screenshots/forecastly-city-comparison.png)

## What the app does

Forecastly helps a user answer practical weather questions without visiting multiple pages or services:

- Search for a city by name and view the current weather summary
- Use browser geolocation to show weather for the user's current area
- See a 24-hour trend chart and a 7-day forecast summary
- Compare two cities side by side using the same weather model and unit system
- Check the local Air Quality Index and contextual weather conditions
- Revisit recent searches from a lightweight client-side persistence layer
- Switch between Celsius and Fahrenheit without reloading the app

The interface is designed to feel like a weather briefing rather than a raw data table: the app summarizes conditions in understandable language and exposes the deeper metrics in a structured dashboard.

## Core product ideas

### Weather-first UX
The frontend is built around a “single place, clear story” experience. A user can search a city and immediately see:

- the current conditions,
- the local time context,
- the short textual summary,
- an hourly breakdown,
- the daily outlook,
- and any relevant air-quality signal.

### API privacy by design
The app intentionally does not expose the Open-Meteo API credentials to the browser. Instead, the Express backend acts as a proxy. This reduces the attack surface and keeps environment variables and API access within the server-side layer.

### Reusable weather data pipeline
Both the standard weather route and the comparison route run through the same backend logic. The app normalizes Open-Meteo responses into a consistent payload so the frontend can render charts, cards, and summaries consistently across views.

## Architecture

### Frontend
- Next.js 16 app router
- React 19 components
- client-side state for search, view switching, temperature unit toggling, and weather rendering
- reusable UI sections such as forecast rows, charts, AQI panels, and summary cards
- geolocation utilities and persistent local state for user preferences and recent searches

### Backend
- Express server with CORS controls and request validation
- dedicated route modules for weather, compare, and recent-search logic
- middleware for rate limiting, error handling, and 404 responses
- cookie-based recent-search persistence for a small set of remembered locations

### Data source
Open-Meteo provides the core weather, geocoding, and air-quality endpoints. The app uses public APIs and transforms the data into a more app-friendly shape before sending it to the browser.

## Project structure

```text
weather-app/
├── backend/
│   ├── src/
│   │   ├── app.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── README.md (if present)
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   └── styles/
│   ├── .env.example
│   ├── .env.local
│   ├── next.config.*
│   └── package.json
├── screenshots/
│   ├── forecastly-home.png
│   ├── forecastly-city-forecast.png
│   └── forecastly-city-comparison.png
└── README.md
```

## How weather requests work

1. The user enters a city name or taps “Use my location”.
2. The frontend calls the backend API rather than directly hitting a third-party weather service.
3. The backend resolves the location and fetches the corresponding weather and air-quality data from Open-Meteo.
4. The response is normalized for the frontend and rendered as a structured dashboard.
5. Recent searches are stored in a cookie so the app can show the user’s last few cities immediately.

This design keeps the frontend focused on presentation while the backend owns the external integration and safety concerns.

## API overview

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | Basic health and uptime ping |
| GET | `/api/weather?city=London` | Fetch weather by city name |
| GET | `/api/weather?lat=51.5&lon=-0.12` | Fetch weather by coordinates |
| GET | `/api/compare?cityA=London&cityB=Tokyo` | Compare two cities in one response |
| GET | `/api/recent-searches` | Retrieve the last few recent searches |
| POST | `/api/recent-searches` | Save a city to the user’s recent-search list |
| DELETE | `/api/recent-searches` | Clear stored recent searches |

Errors are returned in a consistent format such as:

```json
{
  "error": {
    "code": "CITY_NOT_FOUND",
    "message": "No city matched that search."
  }
}
```

with an HTTP status matching the error category, such as 400, 404, 429, 502, 503, or 504.

## Reliability and production considerations

The app includes a few practical safeguards that are worth knowing about:

- Rate limiting protects the backend from excessive requests.
- Request cancellation prevents stale responses from replacing newer searches.
- Errors are normalized so the UI can show user-friendly messages instead of raw service failures.
- Cookie-based history is optional and safe to degrade if not available.
- When the frontend and backend are on different domains, the app expects cookie settings to be compatible with cross-site requests.

## Forecast coverage

Open-Meteo supplies the 7-day forecast and hourly forecast payload used by the app. Forecastly exposes that translated data in a digestible way: immediate conditions, next-day patterns, and daily summaries are all shown in the same dashboard, making it easier to reason about the full weather picture.

## Deployment notes

- Set `CLIENT_ORIGIN` in the backend to the frontend URL you are serving.
- Set `NEXT_PUBLIC_API_URL` in the frontend to the public API base URL.
- In production, the recent-searches cookie should be sent with `SameSite=None; Secure` when the frontend and backend are on separate domains.
- Set `TRUST_PROXY=1` when running behind a reverse proxy so the app can determine the real client IPs for rate limiting.
- The current cache and rate limiter are in memory, which is suitable for a single instance but should be replaced with a shared store like Redis if the app is scaled horizontally.

## Requirements

- Node.js 20.9 or newer for the frontend (Next.js 16 requirement)
- Node.js 18.17 or newer for the backend
- No API key required for the default Open-Meteo integration

## Running locally

Open two terminals.

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend URL: `http://localhost:5000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:3000`

For a fresh checkout, create `frontend/.env.local` from `frontend/.env.example` and set
`NEXT_PUBLIC_API_URL=http://localhost:5000/api`. The local `.env.local` file is ignored by Git.

## Summary

Forecastly is a modern weather application built to feel fast, transparent, and useful. It combines server-side API integration, interactive frontend components, and practical UX decisions so users can get meaningful weather insights without leaving the page or dealing with raw API complexity.
