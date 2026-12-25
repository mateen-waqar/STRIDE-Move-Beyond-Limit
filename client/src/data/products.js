// Replace these two files in client/public/videos to change the hero video.
export const HERO_VIDEO = '/videos/hero.mp4';
export const HERO_POSTER = '/videos/hero-poster.jpg';

export const MENS_CATEGORIES = ['Sneakers', 'Boots', 'Joggers'];

export const ALL_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12'];

// Matched against the colour names the seller typed in.
export const COLOR_FILTERS = ['Black', 'White', 'Grey', 'Brown', 'Blue'];

export const PRICE_RANGES = [
  { id: 'under-4k', label: 'Under PKR 4,000', maxPrice: 3999 },
  { id: '4k-6k', label: 'PKR 4,000 to 6,000', minPrice: 4000, maxPrice: 6000 },
  { id: 'above-6k', label: 'Above PKR 6,000', minPrice: 6001 },
];

export const CONDITION_GUIDE = [
  { grade: '9–10', title: 'Like new', text: 'Little or no sign of wear.' },
  { grade: '7–8', title: 'Lightly worn', text: 'Small marks or creases. Plenty of life left.' },
  { grade: '5–6', title: 'Well worn', text: 'Clear wear on the upper or sole. Solid for daily use.' },
  { grade: '1–4', title: 'Heavily worn', text: 'Obvious wear, and priced for it.' },
];
