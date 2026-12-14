const fs = require('fs');
const path = require('path');

const REELS_PATH = path.join(process.cwd(), 'reels.json');
const CONFIG_PATH = path.join(process.cwd(), 'config.json');

function readJsonFile(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (e) {
    console.error('Error reading JSON:', filePath, e.message);
  }
  return fallback;
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getLocalReels() {
  const fromDisk = readJsonFile(REELS_PATH, null);
  if (Array.isArray(fromDisk)) return fromDisk;
  try {
    return require('../reels.json');
  } catch (e) {
    return [];
  }
}

function getConfig() {
  const defaults = { instagramHandle: 'somz.frames', beholdFeedUrl: '' };
  const fromDisk = readJsonFile(CONFIG_PATH, null);
  if (fromDisk && typeof fromDisk === 'object') {
    return { ...defaults, ...fromDisk };
  }
  try {
    return { ...defaults, ...require('../config.json') };
  } catch (e) {
    return defaults;
  }
}

function extractShortcode(url = '') {
  const match = String(url).match(/instagram\.com\/(?:reel|p)\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function inferCategoriesFromCaption(caption = '') {
  const lower = caption.toLowerCase();
  const categories = [];
  if (lower.includes('travel') || lower.includes('trip') || lower.includes('nature') || lower.includes('montage') || lower.includes('vlog')) {
    categories.push('Travel');
  }
  if (lower.includes('beat') || lower.includes('sync') || lower.includes('music') || lower.includes('rhythm')) {
    categories.push('Beat Sync');
  }
  if (lower.includes('fast') || lower.includes('transition') || lower.includes('speed') || lower.includes('capcut') || lower.includes('edit')) {
    categories.push('Fast-Cut');
  }
  if (lower.includes('cinematic') || lower.includes('film') || lower.includes('color') || lower.includes('grade') || categories.length === 0) {
    categories.push('Cinematic');
  }
  return categories;
}

function cleanTitleFromCaption(caption = '', index = 0) {
  const firstLine = caption
    .split('\n')[0]
    .replace(/#\S+/g, '')
    .replace(/@\S+/g, '')
    .trim();
  if (!firstLine) return `Instagram Reel #${index + 1}`;
  return firstLine.length > 48 ? `${firstLine.slice(0, 45)}...` : firstLine;
}

function cleanDescriptionFromCaption(pruned = '', raw = '') {
  const source = (pruned || raw || '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && l !== '.' && !/^\[.*\]$/.test(l))
    .join(' ')
    .trim();
  return source || 'Official reel automatically synced from @somz.frames on Instagram.';
}

function resolveLocalMedia(permalink, remoteVideoUrl, remotePosterUrl) {
  const code = extractShortcode(permalink);
  let videoUrl = remoteVideoUrl || null;
  let posterUrl = remotePosterUrl || null;
  if (code) {
    const localMp4 = path.join(process.cwd(), 'assets', 'reels', `${code}.mp4`);
    const localJpg = path.join(process.cwd(), 'assets', 'reels', `${code}.jpg`);
    if (fs.existsSync(localMp4)) {
      videoUrl = `assets/reels/${code}.mp4`;
    }
    if (fs.existsSync(localJpg) && fs.statSync(localJpg).size > 2048) {
      posterUrl = `assets/reels/${code}.jpg`;
    }
  }
  return { videoUrl, posterUrl };
}

function mapBeholdPostsToReels(beholdData) {
  const posts = Array.isArray(beholdData) ? beholdData : (beholdData && Array.isArray(beholdData.posts) ? beholdData.posts : []);
  return posts
    .filter(p => p && p.permalink && (
      p.mediaType === 'VIDEO' ||
      p.mediaType === 'REELS' ||
      p.isReel === true ||
      p.permalink.includes('/reel/') ||
      p.permalink.includes('/p/')
    ))
    .map((p, index) => {
      const caption = (p.caption || p.prunedCaption || '').trim();
      const categories = inferCategoriesFromCaption(caption);
      const remotePoster = (p.sizes && p.sizes.large && p.sizes.large.mediaUrl) || p.thumbnailUrl || null;
      const { videoUrl, posterUrl } = resolveLocalMedia(p.permalink, p.mediaUrl, remotePoster);
      return {
        id: p.id || `ig-${index}-${Date.now()}`,
        title: cleanTitleFromCaption(caption, index),
        category: categories[0],
        categories,
        style: 'Auto-synced from @somz.frames',
        description: cleanDescriptionFromCaption(p.prunedCaption, p.caption),
        reelUrl: p.permalink,
        instagramUrl: p.permalink,
        videoUrl,
        posterUrl,
        timestamp: p.timestamp || null
      };
    });
}

function mapInstagramGraphMediaToReels(igData) {
  const items = igData && Array.isArray(igData.data) ? igData.data : [];
  return items
    .filter(p => p && p.permalink && (p.media_type === 'VIDEO' || p.media_type === 'REELS' || p.permalink.includes('/reel/')))
    .map((p, index) => {
      const caption = (p.caption || '').trim();
      const categories = inferCategoriesFromCaption(caption);
      const { videoUrl, posterUrl } = resolveLocalMedia(p.permalink, p.media_url, p.thumbnail_url);
      return {
        id: p.id || `ig-api-${index}`,
        title: cleanTitleFromCaption(caption, index),
        category: categories[0],
        categories,
        style: 'Live Instagram Graph Sync',
        description: cleanDescriptionFromCaption('', caption),
        reelUrl: p.permalink,
        instagramUrl: p.permalink,
        videoUrl,
        posterUrl,
        timestamp: p.timestamp || null
      };
    });
}

function mergeWithFallback(liveReels, fallbackReels) {
  const seen = new Set();
  const merged = [];

  for (const reel of liveReels) {
    const code = extractShortcode(reel.reelUrl || reel.instagramUrl);
    const key = code || String(reel.id);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(reel);
    }
  }

  for (const reel of fallbackReels) {
    const code = extractShortcode(reel.reelUrl || reel.instagramUrl);
    const key = code || String(reel.id);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(reel);
    }
  }

  return merged;
}

async function fetchLatestReels() {
  const fallbackReels = getLocalReels();
  const config = getConfig();
  const igToken = process.env.IG_ACCESS_TOKEN || '';
  const beholdUrl = process.env.BEHOLD_FEED_URL || config.beholdFeedUrl || '';

  // 1. Official Instagram Graph API (if IG_ACCESS_TOKEN is configured in environment)
  if (igToken) {
    try {
      const apiUrl = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=24&access_token=${encodeURIComponent(igToken)}`;
      const res = await fetch(apiUrl);
      if (res.ok) {
        const json = await res.json();
        const liveReels = mapInstagramGraphMediaToReels(json);
        if (liveReels.length > 0) {
          return {
            reels: mergeWithFallback(liveReels, fallbackReels),
            source: 'instagram-api',
            autoSyncEnabled: true,
            syncedAt: new Date().toISOString()
          };
        }
      }
    } catch (err) {
      console.warn('Instagram Graph API fetch failed:', err.message);
    }
  }

  // 2. Behold.so live JSON feed (if BEHOLD_FEED_URL env var or config.json is set)
  if (beholdUrl && beholdUrl.startsWith('http')) {
    try {
      const feedRes = await fetch(beholdUrl);
      if (feedRes.ok) {
        const feedJson = await feedRes.json();
        const liveReels = mapBeholdPostsToReels(feedJson);
        if (liveReels.length > 0) {
          return {
            reels: mergeWithFallback(liveReels, fallbackReels),
            source: 'behold',
            autoSyncEnabled: true,
            syncedAt: new Date().toISOString()
          };
        }
      }
    } catch (err) {
      console.warn('Behold feed fetch failed, falling back to reels.json:', err.message);
    }
  }

  // 3. Fallback to curated reels.json
  return {
    reels: fallbackReels,
    source: 'reels.json',
    autoSyncEnabled: false,
    syncedAt: new Date().toISOString()
  };
}

module.exports = {
  REELS_PATH,
  CONFIG_PATH,
  readJsonFile,
  writeJsonFile,
  getLocalReels,
  getConfig,
  fetchLatestReels
};
