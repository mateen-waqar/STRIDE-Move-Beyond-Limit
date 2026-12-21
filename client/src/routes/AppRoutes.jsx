import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import StorefrontLayout from '../layouts/StorefrontLayout.jsx';
import SellerLayout from '../layouts/SellerLayout.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import HomePage from '../pages/HomePage.jsx';
import ShopPage from '../pages/ShopPage.jsx';
import CategoryPage from '../pages/CategoryPage.jsx';
import ProductDetailPage from '../pages/ProductDetailPage.jsx';
import WishlistPage from '../pages/WishlistPage.jsx';
import CartPage from '../pages/CartPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import AccountPage from '../pages/AccountPage.jsx';
import SellerLoginPage from '../pages/SellerLoginPage.jsx';
import SellerDashboardPage from '../pages/SellerDashboardPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/men" element={<CategoryPage mode="men" />} />
          <Route path="/women" element={<CategoryPage mode="women" />} />
          <Route path="/new-arrivals" element={<CategoryPage mode="new-arrivals" />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/account"
            element={
              <ProtectedRoute allowedRoles={['customer', 'seller']}>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/seller/login" element={<SellerLoginPage />} />

        <Route
          path="/seller"
          element={
            <ProtectedRoute allowedRoles={['seller']} redirectTo="/seller/login">
              <SellerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SellerDashboardPage />} />
        </Route>
      </Routes>
    </>
  );
}
