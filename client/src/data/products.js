export const HERO_MEDIA = {
  // Replace these two files in client/public/videos to change the hero video.
  heroVideo: '/videos/hero.mp4',
  heroPoster: '/videos/hero-poster.jpg',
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
    id: 'boots',
    name: "Men's Boots",
    subtitle: 'Structured Chelsea and lace-up silhouettes built for rugged durability.',
    image:
      'https://images.unsplash.com/photo-1629937757554-84e1271f0507?auto=format&fit=crop&w=1000&q=80',
    filterCategory: 'Boots',
  },
  {
    id: 'joggers',
    name: "Men's Joggers",
    subtitle: 'Cushioned performance and lifestyle joggers engineered for daily motion.',
    image:
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1000&q=80',
    filterCategory: 'Joggers',
  },
];

export const MENS_CATEGORIES = ['Sneakers', 'Boots', 'Joggers'];

export const ALL_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12'];

export const COLOR_FILTERS = [
  { label: 'Black', match: ['black', 'obsidian', 'onyx', 'triple', 'basalt', 'graphite', 'slate', 'charcoal'] },
  { label: 'White', match: ['white', 'chalk', 'alabaster', 'pearl', 'optic'] },
  { label: 'Grey', match: ['grey', 'bone', 'stone', 'ash', 'cloud'] },
  { label: 'Accent', match: ['crimson', 'cobalt', 'lime', 'sand', 'brown', 'tan'] },
];
