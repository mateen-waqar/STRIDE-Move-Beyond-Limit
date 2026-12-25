import { Link } from 'react-router-dom';
import { useStorefront } from '../hooks/useStorefront.js';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  const { storeSettings } = useStorefront();
  const { supportEmail, supportPhone } = storeSettings;

  return (
    <footer className="border-t border-neutral-200 bg-neutral-950 text-neutral-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-1">
            <p className="text-base font-bold tracking-[0.28em] text-white uppercase">STRIDE</p>
            <p className="text-xs leading-relaxed text-neutral-400">
              Move Beyond Limits. Exclusively engineered men&rsquo;s footwear across Sneakers,
              Boots, and Joggers.
            </p>
            {(supportEmail || supportPhone) && (
              <ul className="space-y-2.5 text-xs text-neutral-400">
                {supportEmail && (
                  <li>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="break-all transition-colors hover:text-white"
                    >
                      {supportEmail}
                    </a>
                  </li>
                )}
                {supportPhone && (
                  <li>
                    <a
                      href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`}
                      className="transition-colors hover:text-white"
                    >
                      {supportPhone}
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-white uppercase">Shop</p>
            <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/shop" className="transition-colors hover:text-white">
                  All Men&rsquo;s Footwear
                </Link>
              </li>
              <li>
                <Link to="/new-arrivals" className="transition-colors hover:text-white">
                  New Arrivals
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-white uppercase">
              Categories
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/shop?category=Sneakers" className="transition-colors hover:text-white">
                  Sneakers
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Boots" className="transition-colors hover:text-white">
                  Boots
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Joggers" className="transition-colors hover:text-white">
                  Joggers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-white uppercase">Account</p>
            <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
              <li>
                <Link to="/cart" className="transition-colors hover:text-white">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="transition-colors hover:text-white">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/orders" className="transition-colors hover:text-white">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/seller" className="transition-colors hover:text-white">
                  Seller Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-neutral-800 pt-8 text-xs text-neutral-500 sm:flex-row">
          <span>&copy; {CURRENT_YEAR} STRIDE Men&rsquo;s Footwear. All rights reserved.</span>
          <span className="tracking-[0.18em] uppercase">Move Beyond Limits</span>
        </div>
      </div>
    </footer>
  );
}
