import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <a
        href="#content"
        className="btn fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <main
        id="content"
        tabIndex={-1}
        className="flex-1 outline-none focus-visible:shadow-none focus-visible:outline-none"
      >
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
