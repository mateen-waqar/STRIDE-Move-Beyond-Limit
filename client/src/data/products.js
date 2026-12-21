export const HERO_MEDIA = {
  heroImage:
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1600&q=85',
  promoImage:
    'https://images.unsplash.com/photo-1535709718101-fc0f03ce7ffa?auto=format&fit=crop&w=1400&q=85',
  storyImage:
    'https://images.unsplash.com/photo-1629937757554-84e1271f0507?auto=format&fit=crop&w=1200&q=85',
};

export const COLLECTIONS = [
  {
    id: 'sneakers',
    name: "Men's Sneakers",
    subtitle: 'Architectural court & street silhouettes crafted in full-grain leather.',
    image:
      'https://images.unsplash.com/photo-1634624943296-54ce51cf732c?auto=format&fit=crop&w=1000&q=80',
    filterCategory: 'Sneakers',
  },
  {
    id: 'running',
    name: "Men's Running Shoes",
    subtitle: 'Carbon-plated distance runners engineered for tempo and endurance.',
    image:
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1000&q=80',
    filterCategory: 'Running Shoes',
  },
  {
    id: 'sports',
    name: "Men's Sports & Boots",
    subtitle: 'High-output training shoes and rugged everyday boots built to last.',
    image:
      'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=1000&q=80',
    filterCategory: 'Sports Shoes',
  },
];

export const MENS_CATEGORIES = [
  'Sneakers',
  'Casual Shoes',
  'Formal Shoes',
  'Sports Shoes',
  'Running Shoes',
  'Boots',
  'Sandals & Slides',
];

export const ALL_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12'];

export const COLOR_FILTERS = [
  { label: 'Black', match: ['black', 'obsidian', 'onyx', 'triple', 'basalt', 'graphite', 'slate', 'charcoal'] },
  { label: 'White', match: ['white', 'chalk', 'alabaster', 'pearl', 'optic'] },
  { label: 'Grey', match: ['grey', 'bone', 'stone', 'ash', 'cloud'] },
  { label: 'Accent', match: ['crimson', 'cobalt', 'lime', 'sand', 'brown', 'tan'] },
];
