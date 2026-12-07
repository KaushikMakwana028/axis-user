import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { clearAuthError, registerUser } from '../redux/authSlice';

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = (location.state && location.state.from) || '/photo-cad';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    document.title = 'Create Account — AXIS';
  }, []);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(registerUser({ name, email, password, phone, address }));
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
                <h1 className="axis-auth-title">Create your AXIS account</h1>
                <p className="axis-auth-sub">
                  Register in seconds to save your profile with AXIS PhotoCAD.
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
                <label htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="axis-auth-field">
                <label htmlFor="reg-email">Email Address</label>
                <input
                  id="reg-email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="axis-auth-field">
                <label htmlFor="reg-phone">
                  Phone Number <span className="axis-auth-optional">(Optional)</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="axis-auth-field">
                <label htmlFor="reg-address">
                  Address <span className="axis-auth-optional">(Optional)</span>
                </label>
                <input
                  id="reg-address"
                  type="text"
                  placeholder="City, State"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="axis-auth-field">
                <label htmlFor="reg-password">Password</label>
                <div className="axis-auth-pass-wrap">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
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
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <p className="axis-auth-switch-note">
              Already have an account?{' '}
              <Link
                to="/login"
                state={{ from: redirectTo }}
                className="axis-auth-switch-link"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RegisterPage;
