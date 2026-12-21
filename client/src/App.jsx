import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { StorefrontProvider } from './context/StorefrontContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AuthProvider>
          <StorefrontProvider>
            <AppRoutes />
          </StorefrontProvider>
        </AuthProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
