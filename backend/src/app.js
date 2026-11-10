const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const rateLimiter = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const weatherRoutes = require('./routes/weather.routes');
const recentSearchesRoutes = require('./routes/recentSearches.routes');
const compareRoutes = require('./routes/compare.routes');

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (curl, server-to-server) are allowed.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
});

app.use(
  '/api',
  rateLimiter({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
    max: Number(process.env.RATE_LIMIT_MAX) || 60,
  })
);

app.use('/api/weather', weatherRoutes);
app.use('/api/recent-searches', recentSearchesRoutes);
app.use('/api/compare', compareRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
