import Product from '../models/Product.js';
import { CATEGORY_FIELDS, isOnSale } from '../utils/availability.js';
import { ensureDatabaseConnected, isValidObjectId } from '../utils/dbCheck.js';
import { getSiteUrl } from '../utils/siteUrl.js';

const PAGES = ['/', '/shop', '/new-arrivals'];

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => ENTITIES[character]);

function describe(product) {
  const sizes = product.sizes.filter((s) => s.stock > 0).map((s) => s.size.replace(/^UK\s*/i, ''));
  return [
    `Condition ${product.condition}/10.`,
    sizes.length > 0 ? `UK ${sizes.join(', ')}.` : 'Sold out.',
    'Cash on delivery across Pakistan.',
  ].join(' ');
}

/**
 * GET /api/share/product/:id
 * A small page for WhatsApp, Facebook and similar apps, which build a link preview without running
 * the shop's code. client/vercel.json sends only those apps here. People get the normal page.
 */
export async function getProductPreview(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const { id } = req.params;
    const product = await Product.findOne(
      isValidObjectId(id) ? { _id: id } : { slug: id.toLowerCase() }
    ).populate('category', CATEGORY_FIELDS);
    const found = isOnSale(product);

    const title = found
      ? `${product.name}, PKR ${product.price.toLocaleString('en-US')}`
      : 'STRIDE | Thrift shoes in Pakistan';
    const description = found ? describe(product) : 'This pair is no longer available.';
    const url = found ? `${getSiteUrl()}/product/${product._id}` : `${getSiteUrl()}/shop`;
    const image = found && /^https?:\/\//.test(product.images[0]) ? product.images[0] : '';
    const tags = {
      'og:site_name': 'STRIDE',
      'og:type': 'product',
      'og:title': title,
      'og:description': description,
      'og:url': url,
      ...(image && { 'og:image': image }),
      ...(found && {
        'product:price:amount': product.price,
        'product:price:currency': 'PKR',
      }),
    };

    res.status(found ? 200 : 404).type('html').send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="twitter:card" content="summary_large_image">
${Object.entries(tags)
  .map(([name, value]) => `<meta property="${name}" content="${escapeHtml(value)}">`)
  .join('\n')}
</head>
<body><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></body>
</html>`);
  } catch (error) {
    next(error);
  }
}

/** GET /api/share/sitemap.xml, served to search engines as /sitemap.xml */
export async function getSitemap(_req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const products = await Product.find({ status: 'active' }, 'status gender category updatedAt')
      .populate('category', CATEGORY_FIELDS)
      .sort({ createdAt: -1 });
    const entries = [
      ...PAGES.map((path) => `<url><loc>${escapeHtml(getSiteUrl() + path)}</loc></url>`),
      ...products
        .filter(isOnSale)
        .map(
          (p) =>
            `<url><loc>${escapeHtml(`${getSiteUrl()}/product/${p._id}`)}</loc>` +
            `<lastmod>${p.updatedAt.toISOString()}</lastmod></url>`
        ),
    ];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`);
  } catch (error) {
    next(error);
  }
}
