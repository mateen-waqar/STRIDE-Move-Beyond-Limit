import { escapeRegex } from './regex.js';

const MAX_WORDS = 8;

// Everything in the shop is a men's shoe, so these words say nothing about which one is wanted
const IGNORED_WORDS = new Set(['shoe', 'pair', 'men', "men'", 'for', 'and', 'the', 'in']);

/** "boots" becomes "boot", which also matches "Boots". Words like "gloss" keep their ending. */
function toSingular(word) {
  return word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;
}

/**
 * Turns what a shopper typed into database conditions, one per word and all required. A word can
 * match the name, subtitle, description, colour or category, in any order.
 */
export function buildProductSearch(search, categories) {
  const words = String(search || '')
    .toLowerCase()
    .replaceAll('’', "'")
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(toSingular)
    .filter((word) => !IGNORED_WORDS.has(word))
    .slice(0, MAX_WORDS);

  return words.map((word) => {
    const regex = new RegExp(escapeRegex(word), 'i');
    const categoryIds = categories.filter((c) => regex.test(c.name)).map((c) => c._id);
    return {
      $or: [
        { name: regex },
        { subtitle: regex },
        { description: regex },
        { 'colors.name': regex },
        { category: { $in: categoryIds } },
      ],
    };
  });
}
