import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/**
 * LoginPage provides authentication via email/password. Users may toggle
 * between sign in and registration modes. Upon successful login or
 * registration the user is redirected to the appropriate entry point
 * depending on their role. Guests must access the application via a
 * deeplink, as there is no explicit guest login form.
 */
const LoginPage: React.FC = () => {
  const { user, profile, signIn, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirect after login based on role
  React.useEffect(() => {
    if (user && profile) {
      if (profile.role === 'admin' || profile.role === 'member') {
        navigate('/dashboard');
      } else {
        navigate('/scan');
      }
    }
  }, [user, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await register(displayName.trim(), email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-md">
        <h1 className="mb-4 text-2xl font-semibold text-center">{isRegister ? 'Register' : 'Sign in'}</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-sm font-medium">Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <div className="mt-4 text-center">
          {isRegister ? (
            <button
              onClick={() => setIsRegister(false)}
              className="text-sm text-blue-600 hover:underline"
            >
              Already have an account? Sign in
            </button>
          ) : (
            <button
              onClick={() => setIsRegister(true)}
              className="text-sm text-blue-600 hover:underline"
            >
              Don’t have an account? Register
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;