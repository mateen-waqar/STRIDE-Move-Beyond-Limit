import { isAllowedCategorySlug } from './allowedCategories.js';

/** What to populate on a product before asking isOnSale about it. */
export const CATEGORY_FIELDS = 'name slug status';

/** Whether customers can buy a product. Switching its category off takes it off sale too. */
export function isOnSale(product) {
  return (
    product?.status === 'active' &&
    product.gender === 'Men' &&
    product.category?.status === 'active' &&
    isAllowedCategorySlug(product.category.slug)
  );
}
