require('dotenv').config();

// Safety net: log instead of crashing the whole server on a stray unhandled
// rejection or exception outside Express's own request lifecycle.
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err);
});

const express    = require('express');
const session    = require('express-session');
const MongoStore = require('connect-mongo');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const path       = require('path');
const fs         = require('fs');

const { initDB } = require('./config/db');
const { UPLOAD_DIR } = require('./config/paths');

// Route imports
const authRoutes  = require('./routes/auth.routes');
const plantRoutes = require('./routes/plant.routes');
const orderRoutes = require('./routes/order.routes');
const adminRoutes = require('./routes/admin.routes');
const aiRoutes    = require('./routes/ai.routes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Trust Proxy ─────────────────────────────────────────────────────────────
// Required on Render (and most PaaS providers): the app sits behind a reverse
// proxy, so Express needs to trust the X-Forwarded-* headers it sets. Without
// this, express-rate-limit throws on every request and secure cookies/IPs
// won't resolve correctly.
app.set('trust proxy', 1);

// ─── Security Headers ───────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));

// ─── Rate Limiting ──────────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs:       15 * 60 * 1000,
  max:            200,
  standardHeaders: true,
  legacyHeaders:  false,
}));

// ─── Body Parsers ───────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Sessions (stored in MongoDB) ───────────────────────────────────────────
app.use(session({
  store: MongoStore.create({
    mongoUrl:   process.env.MONGODB_URI || 'mongodb://localhost:27017/greenroothub',
    ttl:        7 * 24 * 60 * 60,   // 7 days
    autoRemove: 'native',
  }),
  secret:            process.env.SESSION_SECRET || 'greenroothub_fallback_secret',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'lax',
    maxAge:   7 * 24 * 60 * 60 * 1000,
  },
}));

// ─── Static Files ───────────────────────────────────────────────────────────
const buildPath = path.join(__dirname, 'client', 'build');
app.use(express.static(buildPath));
app.use('/uploads',   express.static(UPLOAD_DIR));
app.use('/downloads', express.static(path.join(__dirname, 'public', 'downloads')));

// ─── API Routes ─────────────────────────────────────────────────────────────
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  next();
});
app.use('/api/auth',   authRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin',  adminRoutes);
app.use('/api/ai',     aiRoutes);

// ─── SPA Fallback ───────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  const ext = path.extname(req.path);
  if (ext && ext !== '.html') return res.status(404).send('Not found');
  res.sendFile(path.join(buildPath, 'index.html'));
});

// ─── Global Error Handler ───────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(`[Error] ${req.method} ${req.originalUrl} —`, err.stack || err.message);

  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(400).json({ success: false, message: 'File too large. Max 5MB allowed.' });
  if (err.name === 'CastError')
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  if (err.name === 'ValidationError')
    return res.status(400).json({ success: false, message: Object.values(err.errors).map(e => e.message).join(', ') });

  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

// ─── Start ──────────────────────────────────────────────────────────────────
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🌿 GreenRootHub running at http://localhost:${PORT}`);
    console.log(`   Admin panel: http://localhost:${PORT}/admin`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}\n`);
  });
});
