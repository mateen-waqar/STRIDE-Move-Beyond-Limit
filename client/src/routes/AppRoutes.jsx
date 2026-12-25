import { useEffect } from 'react';
import { matchPath, Route, Routes, useLocation } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';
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
import SellerOrdersPage from '../pages/seller/SellerOrdersPage.jsx';
import SellerOrderDetailPage from '../pages/seller/SellerOrderDetailPage.jsx';
import SellerCustomersPage from '../pages/seller/SellerCustomersPage.jsx';
import SellerAnalyticsPage from '../pages/seller/SellerAnalyticsPage.jsx';
import SellerSettingsPage from '../pages/seller/SellerSettingsPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// A page that needs a more exact title, such as the product page, sets its own once it has loaded
const PAGE_TITLES = {
  '/': '',
  '/shop': 'All shoes',
  '/new-arrivals': 'New in',
  '/product/:id': 'Shoes',
  '/wishlist': 'Wishlist',
  '/cart': 'Your bag',
  '/checkout': 'Checkout',
  '/order-success/:id': 'Order placed',
  '/orders': 'Your orders',
  '/orders/:id': 'Your order',
  '/login': 'Sign in',
  '/register': 'Create an account',
  '/account': 'Your account',
  '/seller/login': 'Seller sign in',
  '/seller': 'Seller dashboard',
  '/seller/products': 'Products',
  '/seller/products/new': 'Add a product',
  '/seller/products/:id/edit': 'Edit product',
  '/seller/categories': 'Categories',
  '/seller/inventory': 'Inventory',
  '/seller/orders': 'Orders',
  '/seller/orders/:id': 'Order',
  '/seller/customers': 'Customers',
  '/seller/analytics': 'Analytics',
  '/seller/settings': 'Store settings',
};

function PageTitle() {
  const { pathname } = useLocation();
  const path = Object.keys(PAGE_TITLES).find((pattern) => matchPath(pattern, pathname));
  usePageTitle(path ? PAGE_TITLES[path] : 'Page not found');
  return null;
}

export default function AppRoutes() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollToTop />
      <PageTitle key={pathname} />
      <Routes>
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/new-arrivals" element={<CategoryPage />} />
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
          <Route path="orders" element={<SellerOrdersPage />} />
          <Route path="orders/:id" element={<SellerOrderDetailPage />} />
          <Route path="customers" element={<SellerCustomersPage />} />
          <Route path="analytics" element={<SellerAnalyticsPage />} />
          <Route path="settings" element={<SellerSettingsPage />} />
        </Route>
      </Routes>
    </>
  );
}
