import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth/AuthProvider';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AlbumsPage from './pages/AlbumsPage';
import PagesPage from './pages/PagesPage';
import PageEditPage from './pages/PageEditPage';
import ScannerPage from './pages/ScannerPage';
import MediaPage from './pages/MediaPage';
import DeeplinkHandler from './pages/DeeplinkHandler';

/**
 * Main application component.
 *
 * The routing is defined according to the canonical routes specified in §5.
 * Each route maps directly onto a page component under src/pages. Private
 * routes are guarded based on the authenticated user's role. Guests are
 * automatically redirected to the scanner when appropriate.
 */
const App: React.FC = () => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-center">Loading…</div>;
  }

  // Determine whether the current user is staff (admin or member)
  const isStaff = profile?.role === 'admin' || profile?.role === 'member';

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/scan/:albumId" element={<ScannerPage />} />
      <Route path="/media/:mediaId" element={<MediaPage />} />
      <Route path="/a/:albumId" element={<DeeplinkHandler />} />

      {/* Backoffice routes. Only render the page when the user is staff. */}
      <Route
        path="/dashboard"
        element={isStaff ? <DashboardPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/dashboard/albums"
        element={isStaff ? <AlbumsPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/dashboard/albums/:albumId/pages"
        element={isStaff ? <PagesPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/dashboard/albums/:albumId/pages/:pageId/edit"
        element={isStaff ? <PageEditPage /> : <Navigate to="/login" replace />}
      />

      {/* Default redirect: unauthenticated users go to login; authenticated
          users without a specific destination are returned to the backoffice or
          asked to use a deeplink to access an album. */}
      <Route
        path="/"
        element={
          user
            ? isStaff
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/login" replace />
            : <Navigate to="/login" replace />
        }
      />
      {/* Catch all */}
      <Route path="*" element={<div className="p-8">Page not found</div>} />
    </Routes>
  );
};

export default App;