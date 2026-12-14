const {
  REELS_PATH,
  getLocalReels,
  writeJsonFile,
  fetchLatestReels
} = require('../lib/reels');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET') {
    try {
      const result = await fetchLatestReels();
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to load reels', reels: getLocalReels() });
    }
  }

  // On Vercel serverless, the filesystem is read-only; guide Creator Studio clearly
  if (req.method === 'POST' || req.method === 'DELETE') {
    return res.status(501).json({
      persistent: false,
      error: 'Read-only serverless deployment. Use Behold.so Auto-Sync (BEHOLD_FEED_URL) or IG_ACCESS_TOKEN in Vercel Environment Variables, or edit reels.json in your repo.'
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
