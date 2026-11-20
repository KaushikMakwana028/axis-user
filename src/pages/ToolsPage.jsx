import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import '../tools.css';
import { TOOLS } from '../tools/toolsList';

const ToolsPage = () => (
  <div className="app-container">
    <Header />
    <main className="main-content tools-page-main">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span className="crumb-sep">›</span>
        <span className="crumb-current">Tools</span>
      </div>

      <div className="tools-hub-hero">
        <div className="tools-hub-badge">
          <span className="badge-sparkle">⚡</span> Free Online CAD Generators
        </div>
        <h1 className="tools-hub-title">
          Free Laser Cut &amp; CNC <span>Tools</span>
        </h1>
        <p className="tools-hub-subtitle">
          Parametric browser-based design generators with interactive 3D view. Customize dimensions in real-time and export production-ready SVG and DXF cut files instantly.
        </p>

        {/* Feature Highlights Pills */}
        <div className="tools-features-row">
          <span className="tools-feature-pill">
            <span className="pill-check">✓</span> 100% Free &amp; Client-Side
          </span>
          <span className="tools-feature-pill">
            <span className="pill-check">✓</span> Live 3D Orbit &amp; Explode
          </span>
          <span className="tools-feature-pill">
            <span className="pill-check">✓</span> LightBurn &amp; CNC Ready
          </span>
        </div>
      </div>

      <div className="tools-catalog-grid">
        {TOOLS.map((t) => (
          <div key={t.path} className="tool-card-wrapper">
            <Link to={t.path} className="tool-card-modern">
              <div className="tool-card-top">
                <div className="tool-icon-wrapper">
                  <span className="tool-main-icon">{t.icon}</span>
                </div>
                <span className={`tool-badge-pill ${t.badgeType || '3d'}`}>
                  {t.badge}
                </span>
              </div>

              <div className="tool-group-tag">{t.group}</div>
              <h2 className="tool-title-modern">{t.name}</h2>
              <p className="tool-desc-modern">{t.desc}</p>

              {/* Tags list */}
              {t.tags && (
                <div className="tool-tags-list">
                  {t.tags.map((tag, i) => (
                    <span key={i} className="tool-tag-item">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="tool-card-footer">
                <span className="tool-cta-text">Launch Generator</span>
                <span className="tool-cta-arrow">→</span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </main>
    <Footer />
  </div>
);

export default ToolsPage;
