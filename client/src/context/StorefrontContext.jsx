import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StorefrontContext } from './storefrontContextValue.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  addCartItemApi,
  clearCartApi,
  fetchCart,
  mergeGuestCartApi,
  removeCartItemApi,
  updateCartItemApi,
} from '../services/cartService.js';
import { fetchPublicProductById } from '../services/productService.js';
import { fetchStoreSettings } from '../services/storeService.js';
import {
  addWishlistApi,
  fetchWishlist,
  mergeGuestWishlistApi,
  removeWishlistApi,
} from '../services/wishlistService.js';
import { formatPKR } from '../utils/formatters.js';
import { getStock, pairsInBag } from '../utils/stock.js';

const CART_KEY = 'stride_cart';
const WISHLIST_KEY = 'stride_wishlist_items';
const PENDING_MERGE_KEY = 'stride_cart_pending_merge';

// Used only until the saved store settings load
const DEFAULT_STORE_SETTINGS = {
  shippingFee: 500,
  freeShippingThreshold: 10000,
  supportEmail: '',
  supportPhone: '',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Returns the ID for merging this guest bag. The same unchanged bag keeps its ID until the
 * merge succeeds, so the server can recognise a retry and not add the items twice.
 */
function getMergeId(items) {
  const snapshot = JSON.stringify(items);
  const pending = readStorage(PENDING_MERGE_KEY, null);
  if (pending?.snapshot === snapshot) return pending.id;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  writeStorage(PENDING_MERGE_KEY, { id, snapshot });
  return id;
}

/** Loads the account bag, first adding any items from the guest bag. */
async function syncCart(guestItems) {
  // Entries with an _id are copies of an account bag that older versions left behind on sign-out
  const items = guestItems
    .filter((item) => !item._id)
    .map(({ productId, name, size, color, quantity }) => ({
      productId,
      name,
      size,
      color,
      quantity,
    }));
  if (items.length === 0) {
    const serverCart = await fetchCart();
    return { items: serverCart?.items || [], message: '', merged: true };
  }

  try {
    const { cart, notices = [] } = await mergeGuestCartApi(items, getMergeId(items));
    writeStorage(PENDING_MERGE_KEY, null);
    return { items: cart?.items || [], message: notices.join(' '), merged: true };
  } catch {
    const serverCart = await fetchCart();
    return {
      items: serverCart?.items || [],
      message: 'We could not add your earlier items to your bag. Refresh the page to try again.',
      merged: false,
    };
  }
}

/** Loads the account wishlist, first adding any items from the guest wishlist. */
async function syncWishlist(guestItems) {
  const productIds = guestItems.map((item) => item._id || item.id).filter(Boolean);
  if (productIds.length === 0) {
    return { items: await fetchWishlist(), merged: true };
  }
  try {
    return { items: await mergeGuestWishlistApi(productIds), merged: true };
  } catch {
    return { items: await fetchWishlist(), merged: false };
  }
}

/**
 * Loads the products behind a guest bag or wishlist as they are now, by ID. A product that is no
 * longer for sale maps to null. One that could not be loaded is left out, so it stays as it was.
 */
async function fetchCurrentProducts(ids) {
  const current = new Map();
  await Promise.all(
    [...new Set(ids)].map(async (id) => {
      try {
        current.set(id, await fetchPublicProductById(id));
      } catch (err) {
        if (err.response?.status === 404) current.set(id, null);
      }
    })
  );
  return current;
}

/** Brings a guest bag up to date, and says what changed for the customer. */
function updateGuestItems(items, current) {
  const notices = new Set();
  const updated = items.flatMap((item) => {
    const product = current.get(item.productId);
    if (product === undefined) return [item];
    if (product === null) {
      notices.add(`${item.name} is no longer for sale, so we took it out of your bag.`);
      return [];
    }
    if (product.price !== item.price) {
      notices.add(
        `${product.name} is now ${formatPKR(product.price)}. It was ${formatPKR(item.price)}.`
      );
    }
    return [
      {
        ...item,
        name: product.name,
        price: product.price,
        image: product.images?.[0],
        availableStock: getStock(product, item.size),
      },
    ];
  });
  return { items: updated, message: [...notices].join(' ') };
}

export function StorefrontProvider({ children }) {
  const { user, isAuthenticated, loading: isAuthLoading } = useAuth();
  const isCustomer = isAuthenticated && user?.role === 'customer';
  const customerId = isCustomer ? user.id : null;

  // Guest items live in localStorage; account items live on the server. They are kept apart so
  // signing out never turns the account bag into a guest bag.
  const [guestCart, setGuestCart] = useState(() => readStorage(CART_KEY, []));
  const [guestWishlist, setGuestWishlist] = useState(() => readStorage(WISHLIST_KEY, []));
  const [accountCart, setAccountCart] = useState(null);
  const [accountWishlist, setAccountWishlist] = useState(null);
  const [cartError, setCartError] = useState('');
  const [wishlistError, setWishlistError] = useState('');
  // Quantities the customer has picked that the server has not confirmed yet, by item ID
  const unsavedQuantities = useRef(new Map());
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS);

  const refreshStoreSettings = useCallback(
    () =>
      fetchStoreSettings()
        .then((settings) => setStoreSettings(settings))
        .catch(() => {
          // Keep current settings if the request fails
        }),
    []
  );

  useEffect(() => {
    refreshStoreSettings();
  }, [refreshStoreSettings]);

  const isCartReady = !isAuthLoading && (!isCustomer || accountCart !== null);
  const isWishlistReady = !isAuthLoading && (!isCustomer || accountWishlist !== null);
  const cart = isCustomer && accountCart ? accountCart : guestCart;
  const wishlist = isCustomer && accountWishlist ? accountWishlist : guestWishlist;

  /** Shows the bag the server sent, keeping quantities that are still on their way to it. */
  const showServerCart = useCallback((serverCart) => {
    setAccountCart(
      (serverCart?.items || []).map((item) => ({
        ...item,
        quantity: unsavedQuantities.current.get(item._id) ?? item.quantity,
      }))
    );
  }, []);

  const refreshCart = useCallback(async () => {
    if (isCustomer) {
      try {
        showServerCart(await fetchCart());
      } catch {
        // Keep current state if transient network error occurs
      }
      return;
    }
    const saved = readStorage(CART_KEY, []);
    const current = await fetchCurrentProducts(saved.map((item) => item.productId));
    setCartError(updateGuestItems(saved, current).message);
    setGuestCart((prev) => updateGuestItems(prev, current).items);
  }, [isCustomer, showServerCart]);

  const refreshWishlist = useCallback(async () => {
    if (isCustomer) return;
    const saved = readStorage(WISHLIST_KEY, []);
    const current = await fetchCurrentProducts(saved.map((item) => item._id || item.id));
    setGuestWishlist((prev) =>
      prev
        .map((item) => {
          const product = current.get(item._id || item.id);
          return product === undefined ? item : product;
        })
        .filter(Boolean)
    );
  }, [isCustomer]);

  useEffect(() => writeStorage(CART_KEY, guestCart), [guestCart]);
  useEffect(() => writeStorage(WISHLIST_KEY, guestWishlist), [guestWishlist]);

  useEffect(() => {
    if (!customerId) return undefined;
    let active = true;

    // Read from storage, not state, so a bag already merged in another tab is not merged again
    syncCart(readStorage(CART_KEY, []))
      .then(({ items, message, merged }) => {
        if (merged) setGuestCart([]);
        if (active) {
          setAccountCart(items);
          setCartError(message);
        }
      })
      .catch(() => {
        if (active) setCartError('We could not load your bag. Refresh the page to try again.');
      });
    syncWishlist(readStorage(WISHLIST_KEY, []))
      .then(({ items, merged }) => {
        if (merged) setGuestWishlist([]);
        if (active) setAccountWishlist(items);
      })
      .catch(() => {
        if (active) setWishlistError('We could not load your wishlist. Refresh the page to try again.');
      });

    const unsaved = unsavedQuantities.current;
    return () => {
      active = false;
      unsaved.clear();
      setAccountCart(null);
      setAccountWishlist(null);
      setCartError('');
      setWishlistError('');
    };
  }, [customerId]);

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
        showServerCart(serverCart);
        return { success: true };
      } catch (err) {
        const message = err.response?.data?.message || 'Unable to add item to bag.';
        setCartError(message);
        return { success: false, message };
      }
    }

    const stock = getStock(product, selectedSize);
    const alreadyInBag = pairsInBag(guestCart, productId, selectedSize);
    if (alreadyInBag + quantity > stock) {
      const message = alreadyInBag
        ? `Only ${stock} left in ${selectedSize}, and your bag already has ${alreadyInBag}.`
        : `Only ${stock} left in ${selectedSize}.`;
      return { success: false, message };
    }

    const itemKey = `${productId}__${selectedSize}__${selectedColor}`;
    setGuestCart((prev) => {
      const existing = prev.find((item) => (item._id || item.key) === itemKey);
      if (existing) {
        return prev.map((item) =>
          (item._id || item.key) === itemKey
            ? { ...item, quantity: item.quantity + quantity, availableStock: stock }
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
          availableStock: stock,
        },
      ];
    });
    return { success: true };
  };

  /**
   * Shows the new quantity at once, then saves it. Quick taps while a save is running are not
   * lost: the latest quantity is sent when that save finishes.
   */
  const saveQuantity = async (itemId, quantity) => {
    const unsaved = unsavedQuantities.current;
    const isSaving = unsaved.has(itemId);
    unsaved.set(itemId, quantity);
    setAccountCart((prev) =>
      prev.map((item) => (item._id === itemId ? { ...item, quantity } : item))
    );
    if (isSaving) return;

    try {
      let sent;
      let serverCart;
      while (unsaved.has(itemId) && unsaved.get(itemId) !== sent) {
        sent = unsaved.get(itemId);
        serverCart = await updateCartItemApi(itemId, sent);
      }
      // Gone from the list means the pair was removed, or the customer signed out, meanwhile
      if (unsaved.delete(itemId)) showServerCart(serverCart);
    } catch (err) {
      if (!unsaved.delete(itemId)) return;
      await refreshCart();
      setCartError(err.response?.data?.message || 'Unable to update quantity.');
    }
  };

  const updateCartQuantity = async (itemIdOrKey, quantity) => {
    setCartError('');
    if (isCustomer) {
      await saveQuantity(itemIdOrKey, quantity);
      return;
    }

    if (quantity <= 0) {
      setGuestCart((prev) => prev.filter((item) => (item._id || item.key) !== itemIdOrKey));
      return;
    }
    setGuestCart((prev) =>
      prev.map((item) =>
        (item._id || item.key) === itemIdOrKey ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = async (itemIdOrKey) => {
    setCartError('');
    if (isCustomer) {
      unsavedQuantities.current.delete(itemIdOrKey);
      try {
        showServerCart(await removeCartItemApi(itemIdOrKey));
      } catch (err) {
        setCartError(err.response?.data?.message || 'Unable to remove item.');
      }
      return;
    }
    setGuestCart((prev) => prev.filter((item) => (item._id || item.key) !== itemIdOrKey));
  };

  const clearCart = async () => {
    setCartError('');
    if (isCustomer) {
      unsavedQuantities.current.clear();
      try {
        await clearCartApi();
        setAccountCart([]);
      } catch (err) {
        setCartError(err.response?.data?.message || 'Unable to clear bag.');
      }
      return;
    }
    setGuestCart([]);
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
        setAccountWishlist(updated);
      } catch {
        // Ignore transient errors
      }
      return;
    }

    setGuestWishlist((prev) => {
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

  const shippingFee =
    cartSubtotal > 0 && cartSubtotal < storeSettings.freeShippingThreshold
      ? storeSettings.shippingFee
      : 0;
  const cartTotal = cartSubtotal + shippingFee;

  const value = {
    cart,
    isCartReady,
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
    isWishlistReady,
    wishlistError,
    refreshWishlist,
    toggleWishlist,
    isWishlisted,
    isSearchOpen,
    setIsSearchOpen,
    storeSettings,
    refreshStoreSettings,
  };

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}
