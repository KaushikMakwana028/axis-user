import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  loginUser,
  registerUser,
  openAuthModal,
  closeAuthModal,
  clearAuthError,
} from '../redux/authSlice';
import { showError } from '../utils/alerts';

const AuthModal = () => {
  const dispatch = useDispatch();
  const { authModalMode, loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!authModalMode) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        dispatch(closeAuthModal());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalMode, dispatch]);

  useEffect(() => {
    if (authModalMode && error) {
      showError(error, 'Authentication Error');
    }
  }, [authModalMode, error]);

  if (!authModalMode || typeof document === 'undefined') {
    return null;
  }

  const isRegister = authModalMode === 'register';

  const switchMode = (nextMode) => {
    dispatch(clearAuthError());
    dispatch(openAuthModal(nextMode));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isRegister) {
      dispatch(registerUser({ name, email, password, phone }));
    } else {
      dispatch(loginUser({ email, password }));
    }
  };

  return createPortal(
    <div
      className="axis-auth-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="axis-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) dispatch(closeAuthModal());
      }}
    >
      <div className="axis-auth-modal">
        <button
          type="button"
          className="axis-auth-close"
          onClick={() => dispatch(closeAuthModal())}
          aria-label="Close sign in dialog"
        >
          ✕
        </button>

        <div className="axis-auth-brand">
          <span className="axis-auth-logo-mark">⚡</span>
          <div>
            <h2 id="axis-auth-title" className="axis-auth-title">
              {isRegister ? 'Create your AXIS account' : 'Sign in to AXIS'}
            </h2>
            <p className="axis-auth-sub">
              {isRegister
                ? 'Save your profile and access PhotoCAD tools.'
                : 'Welcome back! Enter your email and password.'}
            </p>
          </div>
        </div>

        <div className="axis-auth-tabs" role="tablist" aria-label="Account mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`axis-auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`axis-auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="axis-auth-form">
          {isRegister && (
            <div className="axis-auth-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>
          )}

          <div className="axis-auth-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus={!isRegister}
            />
          </div>

          {isRegister && (
            <div className="axis-auth-field">
              <label htmlFor="auth-phone">
                Phone Number <span className="axis-auth-optional">(Optional)</span>
              </label>
              <input
                id="auth-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          )}

          <div className="axis-auth-field">
            <label htmlFor="auth-password">Password</label>
            <div className="axis-auth-pass-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={isRegister ? 'At least 6 characters' : 'Enter password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={isRegister ? 6 : undefined}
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
            {loading
              ? isRegister
                ? 'Creating account...'
                : 'Signing in...'
              : isRegister
              ? 'Create Account'
              : 'Sign In'}
          </button>
        </form>

        <p className="axis-auth-switch-note">
          {isRegister ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button
            type="button"
            className="axis-auth-switch-link"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Sign in' : 'Create free account'}
          </button>
        </p>
      </div>
    </div>,
    document.body
  );
};

export default AuthModal;
