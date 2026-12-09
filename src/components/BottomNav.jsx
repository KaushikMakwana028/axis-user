import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSidebar } from '../contexts/SidebarContext';

const BottomNav = () => {
  const location = useLocation();
  const { mobileMenuOpen, openMobileMenu } = useSidebar();
  const path = location.pathname;

  if (path === '/login' || path === '/register') {
    return null;
  }

  const isHomeActive = path === '/';
  const isDesignActive = path === '/products' || path.startsWith('/product/');
  const isCategoryActive = path.startsWith('/categor');
  const isToolsActive = path.startsWith('/tools');
  const isMoreActive = mobileMenuOpen;

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation Bar">
      <div className="bottom-nav-inner">
        {/* Home Tab */}
        <Link
          to="/"
          className={`bottom-nav-item ${isHomeActive ? 'active' : ''}`}
          aria-label="Home"
          aria-current={isHomeActive ? 'page' : undefined}
        >
          <span className="bottom-nav-pill">
            <span className="bottom-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" />
              </svg>
            </span>
            <span className="bottom-nav-label">Home</span>
          </span>
        </Link>

        {/* Design Tab */}
        <Link
          to="/products"
          className={`bottom-nav-item ${isDesignActive ? 'active' : ''}`}
          aria-label="Design"
          aria-current={isDesignActive ? 'page' : undefined}
        >
          <span className="bottom-nav-pill">
            <span className="bottom-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2" />
                <polyline points="2 17 12 22 22 17" />
                <polyline points="2 12 12 17 22 12" />
              </svg>
            </span>
            <span className="bottom-nav-label">Design</span>
          </span>
        </Link>

        {/* Category Tab */}
        <Link
          to="/categories"
          className={`bottom-nav-item ${isCategoryActive ? 'active' : ''}`}
          aria-label="Category"
          aria-current={isCategoryActive ? 'page' : undefined}
        >
          <span className="bottom-nav-pill">
            <span className="bottom-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </span>
            <span className="bottom-nav-label">Category</span>
          </span>
        </Link>

        {/* Tools Tab */}
        <Link
          to="/tools"
          className={`bottom-nav-item ${isToolsActive ? 'active' : ''}`}
          aria-label="Tools"
          aria-current={isToolsActive ? 'page' : undefined}
        >
          <span className="bottom-nav-pill">
            <span className="bottom-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </span>
            <span className="bottom-nav-label">Tools</span>
          </span>
        </Link>

        {/* More / Sidebar Menu Tab */}
        <button
          type="button"
          className={`bottom-nav-item bottom-nav-btn ${isMoreActive ? 'active' : ''}`}
          onClick={openMobileMenu}
          aria-label="More options and menu"
          aria-expanded={isMoreActive}
        >
          <span className="bottom-nav-pill">
            <span className="bottom-nav-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </span>
            <span className="bottom-nav-label">More</span>
          </span>
        </button>
      </div>
    </nav>
  );
};

export default BottomNav;
