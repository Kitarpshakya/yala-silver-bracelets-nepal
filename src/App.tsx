import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ItemModal from './components/ItemModal';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminPage from './pages/AdminPage';
import RequireAdmin from './components/RequireAdmin';

export default function App() {
  return (
    <Routes>
      {/* storefront; /product/:id overlays the item modal via <Outlet> */}
      <Route path="/" element={<HomePage />}>
        <Route path="product/:id" element={<ItemModal />} />
      </Route>

      {/* admin CMS — its own pages, not a drawer */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
