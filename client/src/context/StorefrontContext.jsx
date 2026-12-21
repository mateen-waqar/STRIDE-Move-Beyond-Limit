import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import {
  addCartItemApi,
  clearCartApi,
  fetchCart,
  removeCartItemApi,
  updateCartItemApi,
} from '../services/cartService.js';
import {
  addWishlistApi,
  fetchWishlist,
  removeWishlistApi,
} from '../services/wishlistService.js';

export const StorefrontContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StorefrontProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const isCustomer = isAuthenticated && user?.role === 'customer';

  const [cart, setCart] = useState(() => readStorage('stride_cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('stride_wishlist_items', []));
  const [cartError, setCartError] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isCustomer) return;
    try {
      const serverCart = await fetchCart();
      setCart(serverCart?.items || []);
      setCartError('');
    } catch {
      // Keep current state if transient network error occurs
    }
  }, [isCustomer]);

  const refreshWishlist = useCallback(async () => {
    if (!isCustomer) return;
    try {
      const items = await fetchWishlist();
      setWishlist(items);
    } catch {
      // Keep current state
    }
  }, [isCustomer]);

  useEffect(() => {
    if (isCustomer) {
      refreshCart();
      refreshWishlist();
    } else if (!isAuthenticated) {
      setCart(readStorage('stride_cart', []));
      setWishlist(readStorage('stride_wishlist_items', []));
    }
  }, [isCustomer, isAuthenticated, refreshCart, refreshWishlist]);

  useEffect(() => {
    if (isCustomer) return;
    try {
      localStorage.setItem('stride_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, isCustomer]);

  useEffect(() => {
    if (isCustomer) return;
    try {
      localStorage.setItem('stride_wishlist_items', JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist, isCustomer]);

  const addToCart = async (product, size, color, quantity = 1) => {
    setCartError('');
    const productId = product._id || product.id;
    const availableSize = (product.sizes || []).find((s) =>
      s.stock !== undefined ? s.stock > 0 : s.available
    );
    const selectedSize = size || availableSize?.size || product.sizes?.[0]?.size || 'Default';
    const selectedColor = color || product.colors?.[0]?.name || 'Default';

    if (isCustomer) {
      try {
        const serverCart = await addCartItemApi({
          productId,
          size: selectedSize,
          color: selectedColor,
          quantity,
        });
        setCart(serverCart?.items || []);
        return { success: true };
      } catch (err) {
        const message = err.response?.data?.message || 'Unable to add item to bag.';
        setCartError(message);
        return { success: false, message };
      }
    }

    const itemKey = `${productId}__${selectedSize}__${selectedColor}`;
    setCart((prev) => {
      const existing = prev.find((item) => (item._id || item.key) === itemKey);
      if (existing) {
        return prev.map((item) =>
          (item._id || item.key) === itemKey
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          key: itemKey,
          productId,
          name: product.name,
          category: product.category?.name || product.category || 'Footwear',
          price: product.price,
          image: product.images?.[0],
          size: selectedSize,
          color: selectedColor,
          quantity,
        },
      ];
    });
    return { success: true };
  };

  const updateCartQuantity = async (itemIdOrKey, quantity) => {
    setCartError('');
    if (isCustomer) {
      try {
        const serverCart = await updateCartItemApi(itemIdOrKey, quantity);
        setCart(serverCart?.items || []);
      } catch (err) {
        setCartError(err.response?.data?.message || 'Unable to update quantity.');
      }
      return;
    }

    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => (item._id || item.key) !== itemIdOrKey));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        (item._id || item.key) === itemIdOrKey ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = async (itemIdOrKey) => {
    setCartError('');
    if (isCustomer) {
      try {
        const serverCart = await removeCartItemApi(itemIdOrKey);
        setCart(serverCart?.items || []);
      } catch (err) {
        setCartError(err.response?.data?.message || 'Unable to remove item.');
      }
      return;
    }
    setCart((prev) => prev.filter((item) => (item._id || item.key) !== itemIdOrKey));
  };

  const clearCart = async () => {
    setCartError('');
    if (isCustomer) {
      try {
        await clearCartApi();
        setCart([]);
      } catch (err) {
        setCartError(err.response?.data?.message || 'Unable to clear bag.');
      }
      return;
    }
    setCart([]);
  };

  const toggleWishlist = async (productOrId) => {
    const targetId =
      typeof productOrId === 'string' ? productOrId : productOrId?._id || productOrId?.id;
    if (!targetId) return;

    const exists = wishlist.some((item) => (item._id || item.id) === targetId);

    if (isCustomer) {
      try {
        const updated = exists
          ? await removeWishlistApi(targetId)
          : await addWishlistApi(targetId);
        setWishlist(updated);
      } catch {
        // Ignore transient errors
      }
      return;
    }

    setWishlist((prev) => {
      if (exists) {
        return prev.filter((item) => (item._id || item.id) !== targetId);
      }
      if (typeof productOrId === 'object') {
        return [...prev, productOrId];
      }
      return prev;
    });
  };

  const isWishlisted = (productId) =>
    wishlist.some((item) => (item._id || item.id) === productId);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shippingFee = cartSubtotal > 0 && cartSubtotal < 25000 ? 500 : 0;
  const cartTotal = cartSubtotal + shippingFee;

  const value = {
    cart,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    cartError,
    setCartError,
    refreshCart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    wishlist,
    wishlistProducts: wishlist,
    toggleWishlist,
    isWishlisted,
    isSearchOpen,
    setIsSearchOpen,
  };

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}
