const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

const BLOCKED_EXACT_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/wrangler.toml',
  '/netlify.toml',
  '/agents.md',
  '/state.md',
  '/tasks.md',
  '/cloudflare_setup.md',
  '/deploy-testversion.md',
  '/yamli_handler_report.md',
  '/deploy-testversion.bat',
  '/ready-to-deploy.bat',
  '/spacekeytap.txt'
]);

const BLOCKED_PREFIXES = [
  '/workers/',
  '/android-keyboard/',
  '/node_modules/'
];

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  const reqPath = (req.path || '/').toLowerCase();
  const hasDotSegment = reqPath.split('/').some((seg) => seg.startsWith('.') && seg.length > 1);
  if (
    hasDotSegment ||
    BLOCKED_EXACT_PATHS.has(reqPath) ||
    BLOCKED_PREFIXES.some((prefix) => reqPath === prefix.slice(0, -1) || reqPath.startsWith(prefix))
  ) {
    return res.status(404).type('text/plain').send('Not Found');
  }
  next();
});

app.use('/assets', express.static(path.join(__dirname, 'public/assets'), { dotfiles: 'deny' }));
app.use(express.static(__dirname, { dotfiles: 'deny', index: 'index.html' }));

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
