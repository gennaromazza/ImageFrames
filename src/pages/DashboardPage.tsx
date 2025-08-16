import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/**
 * Dashboard landing page for staff (admin/member). Provides quick links
 * into the backoffice sections and displays basic user information.
 */
const DashboardPage: React.FC = () => {
  const { profile, signOut } = useAuth();
  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Backoffice Dashboard</h1>
      <p className="mb-4">Welcome, {profile?.displayName || profile?.email}</p>
      <div className="mb-4 space-x-4">
        <Link
          to="/dashboard/albums"
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Manage Albums
        </Link>
        <button
          onClick={() => signOut()}
          className="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
        >
          Sign out
        </button>
      </div>
      <p className="text-sm text-gray-500">
        From the dashboard you can create albums, upload pages, draw markers and
        associate media. See the Albums section for more details.
      </p>
    </div>
  );
};

export default DashboardPage;