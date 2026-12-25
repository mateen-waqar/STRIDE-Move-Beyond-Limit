import { Link } from 'react-router-dom';
import { useStorefront } from '../hooks/useStorefront.js';
import Logo from './Logo.jsx';

const CURRENT_YEAR = new Date().getFullYear();

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: 'All shoes', to: '/shop' },
      { label: 'New in', to: '/new-arrivals' },
      { label: 'Sneakers', to: '/shop?category=Sneakers' },
      { label: 'Boots', to: '/shop?category=Boots' },
      { label: 'Joggers', to: '/shop?category=Joggers' },
    ],
  },
  {
    title: 'Your orders',
    links: [
      { label: 'Bag', to: '/cart' },
      { label: 'Wishlist', to: '/wishlist' },
      { label: 'Track an order', to: '/orders' },
      { label: 'Account', to: '/account' },
    ],
  },
];

const linkClass = 'inline-block py-1.5 text-neutral-300 hover:text-white hover:underline';

export default function Footer() {
  const { supportEmail, supportPhone } = useStorefront().storeSettings;

  return (
    <footer className="bg-ink text-white">
      <div className="shell grid gap-x-8 gap-y-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] lg:py-20">
        <div>
          <Logo className="h-24 sm:h-28" />
          <p className="mt-6 max-w-[34ch] text-neutral-300">
            Thrift sneakers, boots and joggers for men, graded and priced one pair at a time.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="font-semibold">{column.title}</h2>
            <ul className="mt-3">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {(supportEmail || supportPhone) && (
          <div>
            <h2 className="font-semibold">Need help?</h2>
            <ul className="mt-3">
              {supportPhone && (
                <li>
                  <a href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`} className={linkClass}>
                    {supportPhone}
                  </a>
                </li>
              )}
              {supportEmail && (
                <li>
                  <a href={`mailto:${supportEmail}`} className={`${linkClass} break-all`}>
                    {supportEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-neutral-700">
        <div className="shell flex flex-wrap justify-between gap-x-8 gap-y-2 py-5 text-sm text-neutral-300">
          <span>
            &copy; {CURRENT_YEAR} STRIDE. Move beyond limits. 3D shoes:{' '}
            <a
              href="https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/"
              className="underline hover:text-white"
            >
              Google Scanned Objects
            </a>
            ,{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              className="underline hover:text-white"
            >
              CC BY-SA 4.0
            </a>
          </span>
          <Link to="/seller" className="hover:text-white hover:underline">
            Seller dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}
