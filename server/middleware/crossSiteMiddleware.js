const READ_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Refuses changes that a page on another website asks the browser to make. Browsers set
 * Sec-Fetch-Site themselves, so a page cannot fake it. The shop calls the API on its own address
 * (forwarded by Vercel, previews included), which counts as same-origin.
 */
export function blockCrossSiteWrites(allowedOrigin) {
  return (req, res, next) => {
    const isCrossSite = req.get('Sec-Fetch-Site') === 'cross-site';
    if (READ_METHODS.includes(req.method) || !isCrossSite || req.get('Origin') === allowedOrigin) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: 'This request came from another website, so it was refused.',
    });
  };
}
