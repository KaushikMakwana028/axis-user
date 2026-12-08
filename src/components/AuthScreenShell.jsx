import React from 'react';
import { Link } from 'react-router-dom';

const AuthScreenShell = ({
  mode = 'login',
  redirectTo = '/photo-cad',
  title,
  subtitle,
  children,
}) => {
  const isLogin = mode === 'login';
  const vectorPreviewUrl = `${process.env.PUBLIC_URL || ''}/photocad/nyc-lower-manhattan-shopfronts-a4eb-vector.webp`;
  const protectedPaths = ['/dashboard', '/convert', '/photo-cad/convert'];
  const backTarget = redirectTo && !protectedPaths.includes(redirectTo) ? redirectTo : '/';

  return (
    <div className="auth-screen-root">
      {/* Left Brand & Visual Showcase Panel (Desktop) */}
      <aside className="auth-screen-left" aria-label="AXIS showcase">
        <div className="auth-screen-grid-bg" aria-hidden="true" />
        <div className="auth-screen-glow" aria-hidden="true" />

        <div className="auth-screen-left-inner">
          <div className="auth-screen-top-row">
            <Link to="/" className="auth-screen-brand">
              <span className="auth-screen-brand-icon">⚡</span>
              <span className="auth-screen-brand-text">
                <strong>AXIS</strong>
                <small>DESIGNS &amp; CAD</small>
              </span>
            </Link>

            <Link to={backTarget} className="auth-screen-back-pill">
              <span aria-hidden="true">←</span>
              <span>Back to site</span>
            </Link>
          </div>

          <div className="auth-screen-hero-copy">
            <span className="auth-screen-pill">PhotoCAD &amp; Vector Studio</span>
            <h2>
              Convert any photo into <span>CAD-ready</span> line drawings
            </h2>
            <p>
              Upload everyday images or hand sketches and export crisp, true-scale SVG and AutoCAD
              DXF vectors in seconds.
            </p>
          </div>

          <div className="auth-screen-preview-card">
            <div className="auth-screen-preview-head">
              <span className="dot r" />
              <span className="dot y" />
              <span className="dot g" />
              <span className="auth-screen-preview-label">facade-elevation.dxf &bull; CAD Preview</span>
            </div>
            <div className="auth-screen-preview-media">
              <img src={vectorPreviewUrl} alt="CAD vector elevation example" />
            </div>
          </div>

          <div className="auth-screen-highlights">
            <span>✓ SVG &amp; AutoCAD DXF</span>
            <span>✓ mm · cm · inches Scale</span>
            <span>✓ 200+ Free Templates</span>
          </div>
        </div>
      </aside>

      {/* Right Form Canvas */}
      <main className="auth-screen-right">
        {/* Mobile Top Navigation Strip */}
        <div className="auth-screen-mobile-bar">
          <Link to="/" className="auth-screen-brand is-dark">
            <span className="auth-screen-brand-icon">⚡</span>
            <span className="auth-screen-brand-text">
              <strong>AXIS</strong>
              <small>DESIGNS</small>
            </span>
          </Link>

          <Link to={backTarget} className="auth-screen-back-pill is-light">
            <span aria-hidden="true">←</span>
            <span>Back</span>
          </Link>
        </div>

        <div className="auth-screen-form-wrap">
          <div className="auth-screen-card">
            <div className="auth-screen-mode-tabs" role="navigation" aria-label="Account screens">
              <Link
                to="/login"
                state={{ from: redirectTo }}
                className={`auth-screen-mode-tab ${isLogin ? 'active' : ''}`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className={`auth-screen-mode-tab ${!isLogin ? 'active' : ''}`}
              >
                Create Account
              </Link>
            </div>

            <div className="auth-screen-heading">
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthScreenShell;
