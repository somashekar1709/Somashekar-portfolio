const http = require('http');
const fs = require('fs');
const path = require('path');
const {
  REELS_PATH,
  CONFIG_PATH,
  writeJsonFile,
  getLocalReels,
  getConfig,
  fetchLatestReels
} = require('./lib/reels');

const PORT = 3000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp'
};

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 1e6) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

const INDEX_HTML_PATH = path.join(__dirname, 'index.html');
// Static references so Vercel NFT bundles background assets alongside server.js
const BG_ASSETS = [
  path.join(__dirname, 'assets', 'editing-drug-bg.png'),
  path.join(__dirname, 'assets', 'trust-process-bg.jpg')
];
BG_ASSETS.forEach(p => fs.existsSync(p));
let cachedIndexHtml = null;
try {
  if (fs.existsSync(INDEX_HTML_PATH)) {
    cachedIndexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  }
} catch (e) {}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};

function isLocalMutationAllowed(req) {
  if (process.env.VERCEL) return false;
  const origin = req.headers.origin || '';
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return false;
  }
  return true;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  let reqPath = urlObj.pathname;
  if (reqPath === '/') reqPath = '/index.html';

  // 1. GET /api/reels (Auto-fetches IG Graph API or Behold feed if configured, else reels.json)
  if (reqPath === '/api/reels' && req.method === 'GET') {
    try {
      const result = await fetchLatestReels();
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to load reels', reels: getLocalReels() });
    }
  }

  // 2. POST /api/reels (Publish a new reel permanently to local reels.json)
  if (reqPath === '/api/reels' && req.method === 'POST') {
    if (!isLocalMutationAllowed(req)) {
      return sendJson(res, 403, {
        persistent: false,
        error: 'Read-only deployment. Use BEHOLD_FEED_URL or IG_ACCESS_TOKEN in Vercel Environment Variables.'
      });
    }
    try {
      const body = await parseBody(req);
      if (!body.reelUrl) {
        return sendJson(res, 400, { error: 'reelUrl is required' });
      }
      const reels = getLocalReels();
      const primaryCategory = body.category || 'Cinematic';
      const newReel = {
        id: Date.now(),
        title: body.title || 'New Instagram Reel',
        category: primaryCategory,
        categories: Array.isArray(body.categories) && body.categories.length > 0 ? body.categories : [primaryCategory],
        style: body.style || 'Cinematic pacing & sound sync',
        description: body.description || 'Official reel from @somz.frames. Watch the full edit on Instagram.',
        reelUrl: body.reelUrl,
        instagramUrl: body.reelUrl
      };
      reels.unshift(newReel);
      writeJsonFile(REELS_PATH, reels);
      return sendJson(res, 201, { success: true, persistent: true, reel: newReel, reels });
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
  }

  // 3. DELETE /api/reels?id=...
  if (reqPath === '/api/reels' && req.method === 'DELETE') {
    if (!isLocalMutationAllowed(req)) {
      return sendJson(res, 403, { persistent: false, error: 'Cannot delete on read-only deployment.' });
    }
    const idParam = urlObj.searchParams.get('id');
    const reels = getLocalReels();
    const filtered = reels.filter(r => String(r.id) !== String(idParam));
    writeJsonFile(REELS_PATH, filtered);
    return sendJson(res, 200, { success: true, persistent: true, reels: filtered });
  }

  // 4. GET /api/config & POST /api/config
  if (reqPath === '/api/config' && req.method === 'GET') {
    const config = getConfig();
    const hasBeholdUrl = Boolean(process.env.BEHOLD_FEED_URL || config.beholdFeedUrl);
    const hasIgToken = Boolean(process.env.IG_ACCESS_TOKEN);
    return sendJson(res, 200, {
      instagramHandle: config.instagramHandle || 'somz.frames',
      hasBeholdUrl,
      hasIgToken,
      autoSyncConfigured: hasBeholdUrl || hasIgToken,
      persistent: !process.env.VERCEL
    });
  }

  if (reqPath === '/api/config' && req.method === 'POST') {
    if (!isLocalMutationAllowed(req)) {
      return sendJson(res, 403, {
        persistent: false,
        error: 'On Vercel, set BEHOLD_FEED_URL or IG_ACCESS_TOKEN in Project Settings -> Environment Variables.'
      });
    }
    try {
      const body = await parseBody(req);
      const current = getConfig();
      const updated = {
        instagramHandle: body.instagramHandle || current.instagramHandle || 'somz.frames',
        beholdFeedUrl: typeof body.beholdFeedUrl === 'string' ? body.beholdFeedUrl.trim() : current.beholdFeedUrl
      };
      writeJsonFile(CONFIG_PATH, updated);
      return sendJson(res, 200, {
        success: true,
        persistent: true,
        autoSyncConfigured: Boolean(updated.beholdFeedUrl || process.env.IG_ACCESS_TOKEN)
      });
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
  }

  // Block sensitive dotfiles and config.json from static serving
  if (reqPath === '/config.json' || reqPath.split('/').some(seg => seg.startsWith('.'))) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  // Static File Serving
  if (reqPath.includes('..')) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  const filePath = path.join(__dirname, reqPath);
  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      if (!statErr || statErr.code === 'ENOENT') {
        if (cachedIndexHtml) {
          res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html' });
          res.end(cachedIndexHtml, 'utf-8');
          return;
        }
        fs.readFile(path.join(__dirname, 'index.html'), (err, indexContent) => {
          if (err) {
            res.writeHead(500);
            res.end('Error loading index.html');
          } else {
            res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html' });
            res.end(indexContent, 'utf-8');
          }
        });
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${statErr.code}`);
      }
      return;
    }

    const total = stats.size;
    const rangeHeader = req.headers.range;
    if (rangeHeader && (contentType.startsWith('video/') || contentType.startsWith('audio/'))) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
      if (Number.isNaN(start) || start >= total || end >= total || start > end) {
        res.writeHead(416, { ...SECURITY_HEADERS, 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        ...SECURITY_HEADERS,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Accept-Ranges': 'bytes',
      'Content-Length': total,
      'Content-Type': contentType
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});
