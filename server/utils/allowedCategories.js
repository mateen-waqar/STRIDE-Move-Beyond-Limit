export const ALLOWED_CATEGORIES = [
  {
    name: 'Sneakers',
    slug: 'sneakers',
    description: "Architectural men's court and street sneakers.",
  },
  {
    name: 'Boots',
    slug: 'boots',
    description: "Rugged and dress men's Chelsea and lace-up boots.",
  },
  {
    name: 'Joggers',
    slug: 'joggers',
    description: "Performance and lifestyle men's joggers built for daily motion.",
  },
];

export const ALLOWED_CATEGORY_SLUGS = ALLOWED_CATEGORIES.map((c) => c.slug);

export function isAllowedCategorySlug(slug) {
  return ALLOWED_CATEGORY_SLUGS.includes(String(slug || '').toLowerCase());
}
