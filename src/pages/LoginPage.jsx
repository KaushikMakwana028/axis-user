import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { clearAuthError, loginUser } from '../redux/authSlice';

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = (location.state && location.state.from) || '/photo-cad';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    document.title = 'Sign In — AXIS';
  }, []);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser({ email, password }));
  };

  return (
    <div className="app-container">
      <Header />

      <main className="axis-auth-page">
        <div className="axis-auth-shell">
          <div className="axis-auth-card">
            <div className="axis-auth-brand">
              <span className="axis-auth-logo-mark">⚡</span>
              <div>
                <h1 className="axis-auth-title">Sign in to AXIS</h1>
                <p className="axis-auth-sub">
                  Access your account for PhotoCAD and design tools.
                </p>
              </div>
            </div>

            {error && (
              <div className="axis-auth-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="axis-auth-form">
              <div className="axis-auth-field">
                <label htmlFor="login-email">Email Address</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="axis-auth-field">
                <label htmlFor="login-password">Password</label>
                <div className="axis-auth-pass-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="axis-auth-eye"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button type="submit" className="axis-auth-submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="axis-auth-switch-note">
              Don&apos;t have an account yet?{' '}
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="axis-auth-switch-link"
              >
                Create free account
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default LoginPage;
