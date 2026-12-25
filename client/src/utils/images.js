const RESIZABLE_HOSTS = ['images.pexels.com', 'images.unsplash.com'];

function resize(url, width) {
  const next = new URL(url);
  const originalWidth = Number(next.searchParams.get('w'));
  const originalHeight = Number(next.searchParams.get('h'));
  next.searchParams.set('w', width);
  if (originalWidth && originalHeight) {
    next.searchParams.set('h', Math.round((originalHeight / originalWidth) * width));
  }
  return next.href;
}

/**
 * Image props for a product photo. Photo hosts that can resize get smaller files for smaller
 * screens. Any other address is used exactly as the seller entered it.
 */
export function productImage(url, sizes) {
  try {
    if (!RESIZABLE_HOSTS.includes(new URL(url).hostname)) return { src: url };
  } catch {
    return { src: url };
  }
  return {
    src: resize(url, 800),
    srcSet: [320, 480, 800, 1200].map((w) => `${resize(url, w)} ${w}w`).join(', '),
    sizes,
  };
}
