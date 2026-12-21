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
import CheckoutPage from '../pages/CheckoutPage.jsx';
import OrderSuccessPage from '../pages/OrderSuccessPage.jsx';
import OrdersPage from '../pages/OrdersPage.jsx';
import OrderDetailPage from '../pages/OrderDetailPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import AccountPage from '../pages/AccountPage.jsx';
import SellerLoginPage from '../pages/SellerLoginPage.jsx';
import SellerDashboardPage from '../pages/SellerDashboardPage.jsx';
import SellerProductsPage from '../pages/seller/SellerProductsPage.jsx';
import SellerNewProductPage from '../pages/seller/SellerNewProductPage.jsx';
import SellerEditProductPage from '../pages/seller/SellerEditProductPage.jsx';
import SellerCategoriesPage from '../pages/seller/SellerCategoriesPage.jsx';
import SellerInventoryPage from '../pages/seller/SellerInventoryPage.jsx';
import SellerPlaceholderPage from '../pages/seller/SellerPlaceholderPage.jsx';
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
          <Route
            path="/checkout"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order-success/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <OrderSuccessPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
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
          <Route path="products" element={<SellerProductsPage />} />
          <Route path="products/new" element={<SellerNewProductPage />} />
          <Route path="products/:id/edit" element={<SellerEditProductPage />} />
          <Route path="categories" element={<SellerCategoriesPage />} />
          <Route path="inventory" element={<SellerInventoryPage />} />
          <Route
            path="orders"
            element={
              <SellerPlaceholderPage
                title="Orders"
                phase="Phase 5 / 6"
                description="Order management and fulfillment tracking will be implemented in the Orders & Checkout phase."
              />
            }
          />
          <Route
            path="customers"
            element={
              <SellerPlaceholderPage
                title="Customers"
                phase="Upcoming Phase"
                description="Customer directory and order history overview will be connected once checkout and orders are live."
              />
            }
          />
          <Route
            path="analytics"
            element={
              <SellerPlaceholderPage
                title="Analytics"
                phase="Phase 6"
                description="Revenue, conversion, and category performance charts using Recharts will be added in Phase 6."
              />
            }
          />
          <Route
            path="settings"
            element={
              <SellerPlaceholderPage
                title="Store Settings"
                phase="Upcoming Phase"
                description="Storefront shipping thresholds, currency, and notification preferences will be configurable here."
              />
            }
          />
        </Route>
      </Routes>
    </>
  );
}
