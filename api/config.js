const { getConfig } = require('../lib/reels');

module.exports = function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache');

  if (req.method === 'GET') {
    const config = getConfig();
    const envBehold = process.env.BEHOLD_FEED_URL || '';
    const hasIgToken = Boolean(process.env.IG_ACCESS_TOKEN);
    return res.status(200).json({
      instagramHandle: config.instagramHandle || 'somz.frames',
      beholdFeedUrl: envBehold || config.beholdFeedUrl || '',
      hasIgToken,
      autoSyncConfigured: Boolean(envBehold || config.beholdFeedUrl || hasIgToken),
      persistent: false
    });
  }

  return res.status(501).json({
    persistent: false,
    error: 'On Vercel, set BEHOLD_FEED_URL or IG_ACCESS_TOKEN in Vercel Project Settings -> Environment Variables, or update config.json.'
  });
};
