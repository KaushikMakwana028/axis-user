import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../Header';
import Footer from '../Footer';
import '../../tools.css';

const ToolShell = ({ title, subtitle, crumb, children }) => (
  <div className="app-container">
    <Header />
    <main className="main-content tool-main">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span className="crumb-sep">›</span>
        <Link to="/tools">Tools</Link>
        {crumb && (
          <>
            <span className="crumb-sep">›</span>
            <span className="crumb-current">{crumb}</span>
          </>
        )}
      </div>

      <div className="tool-page-header">
        <div className="tool-page-badge">
          <span className="tool-badge-sparkle">⚡</span> Interactive Laser Cut Tool
        </div>
        <h1 className="tool-page-title">{title}</h1>
        {subtitle && <p className="tool-page-subtitle">{subtitle}</p>}
      </div>

      {children}
    </main>
    <Footer />
  </div>
);

export default ToolShell;
