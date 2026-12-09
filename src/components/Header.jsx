import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TOOLS } from '../tools/toolsList';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCategories } from '../redux/categorySlice';
import { fetchSubcategories } from '../redux/subcategorySlice';
import { useSidebar } from '../contexts/SidebarContext';
import { logoutUser } from '../redux/authSlice';
import SearchAutocomplete from './SearchAutocomplete';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { mobileMenuOpen, setMobileMenuOpen, openMobileMenu } = useSidebar();

  const { categories } = useSelector((state) => state.category);
  const { subcategories } = useSelector((state) => state.subcategory);
  const { user } = useSelector((state) => state.auth);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [mobileExpandedCatId, setMobileExpandedCatId] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Load categories and subcategories if not loaded
  useEffect(() => {
    if (categories.length === 0) {
      dispatch(fetchCategories({ limit: 50 }));
    }
    if (subcategories.length === 0) {
      dispatch(fetchSubcategories({ limit: 100 }));
    }
  }, [dispatch, categories.length, subcategories.length]);

  // Keep search input synced with URL query if on /products
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('search');
    if (q) {
      setSearchTerm(q);
    }
  }, [location.search]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.nav-item-wrapper')) {
        setActiveDropdownId(null);
      }
      if (!e.target.closest('.header-user-wrap')) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Close dropdown and drawer on route change
  useEffect(() => {
    setActiveDropdownId(null);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search, setMobileMenuOpen]);

  // Lock body scroll on mobile menu open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setMobileExpandedCatId(null);
  };

  // Group subcategories by category_id (safely comparing numbers)
  const getSubcategoriesForCategory = (categoryId) => {
    return subcategories.filter(
      (sub) => Number(sub.category_id) === Number(categoryId)
    );
  };

  const currentPath = location.pathname;
  const isHomeRoute = currentPath === '/';
  const isProductsRoute = currentPath === '/products' || currentPath.startsWith('/product/');
  const isCategoriesRoute = currentPath === '/categories';
  const isPhotoCadRoute = currentPath === '/photo-cad';
  const isConvertRoute = currentPath === '/convert' || currentPath === '/photo-cad/convert';
  const isToolsRoute = currentPath.startsWith('/tools');
  const isDashboardRoute = currentPath === '/dashboard';

  // Mobile Drawer rendered via Portal to avoid any clipping/backdrop-filter issues
  const mobileDrawerElement = typeof document !== 'undefined' ? (
    <>
      <div
        className={`mobile-overlay ${mobileMenuOpen ? 'active' : ''}`}
        onClick={closeMobileMenu}
        aria-hidden="true"
      />

      <aside
        className={`mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}
        aria-label="Mobile Navigation"
      >
        <div className="drawer-header">
          <Link to="/" className="brand-logo" onClick={closeMobileMenu}>
            <div className="logo-symbol">⚡</div>
            <div className="logo-text">
              <span className="logo-main">AXIS</span>
              <span className="logo-sub">DESIGNS</span>
            </div>
          </Link>
          <button
            type="button"
            className="drawer-close"
            onClick={closeMobileMenu}
            aria-label="Close menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search inside mobile drawer with live suggestions */}
        <div className="drawer-search-container">
          <SearchAutocomplete
            className="drawer-search-wrapper"
            inputClassName="drawer-search-input"
            buttonClassName="drawer-search-btn"
            iconClassName="drawer-search-icon"
            placeholder="Search designs, DXF, SVG..."
            buttonText="Go"
            initialValue={searchTerm}
            onSelectResult={closeMobileMenu}
          />
        </div>

        <nav className="drawer-nav" aria-label="Mobile sections">
          <div className="drawer-section-title">Explore</div>

          <Link
            to="/"
            className={`drawer-nav-link ${isHomeRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" />
              </svg>
            </span>
            <span>Home</span>
          </Link>

          <Link
            to="/products"
            className={`drawer-nav-link ${isProductsRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2" />
                <polyline points="2 17 12 22 22 17" />
                <polyline points="2 12 12 17 22 12" />
              </svg>
            </span>
            <span>All Designs</span>
          </Link>

          <Link
            to="/categories"
            className={`drawer-nav-link ${isCategoriesRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </span>
            <span>Categories Directory</span>
          </Link>

          <div className="drawer-section-title">Studio &amp; Tools</div>

          <Link
            to="/photo-cad"
            className={`drawer-nav-link ${isPhotoCadRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z" />
                <path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z" />
              </svg>
            </span>
            <span>PhotoCAD</span>
            <span className="drawer-nav-badge">AI</span>
          </Link>

          <Link
            to="/convert"
            className={`drawer-nav-link ${isConvertRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </span>
            <span>Photo Converter</span>
          </Link>

          <Link
            to="/tools"
            className={`drawer-nav-link ${isToolsRoute ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="drawer-nav-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </span>
            <span>CAD Tools</span>
          </Link>

          {user && (
            <Link
              to="/dashboard"
              className={`drawer-nav-link ${isDashboardRoute ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <span className="drawer-nav-ico">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="8" height="9" rx="2" />
                  <rect x="13" y="3" width="8" height="5" rx="2" />
                  <rect x="13" y="10" width="8" height="11" rx="2" />
                  <rect x="3" y="14" width="8" height="7" rx="2" />
                </svg>
              </span>
              <span>Dashboard</span>
              <span className="drawer-nav-badge">{user.credits ?? 0} cr</span>
            </Link>
          )}

          {categories.length > 0 && (
            <>
              <div className="drawer-section-title">
                <span>Categories</span>
                <span className="drawer-section-count">{categories.length}</span>
              </div>

              <div className="drawer-cat-list">
                {categories.map((cat) => {
                  const subs = getSubcategoriesForCategory(cat.id);
                  const hasSubmenu = subs.length > 0;
                  const isExpanded = mobileExpandedCatId === cat.id;
                  const categorySlugOrId = cat.slug || cat.id;
                  const isCatActive = currentPath.startsWith(`/category/${categorySlugOrId}`);

                  return (
                    <div className={`drawer-cat-item ${isExpanded ? 'expanded' : ''}`} key={cat.id}>
                      <div className="drawer-nav-link-row">
                        <Link
                          to={`/category/${categorySlugOrId}`}
                          className={`drawer-cat-link ${isCatActive ? 'active' : ''}`}
                          onClick={closeMobileMenu}
                        >
                          <span className="drawer-cat-ico">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                            </svg>
                          </span>
                          <span className="drawer-cat-name">{cat.name}</span>
                          {hasSubmenu && (
                            <span className="drawer-cat-count">{subs.length}</span>
                          )}
                        </Link>
                        {hasSubmenu && (
                          <button
                            type="button"
                            className="drawer-expand-btn"
                            onClick={() =>
                              setMobileExpandedCatId(isExpanded ? null : cat.id)
                            }
                            aria-label={`Toggle ${cat.name} subcategories`}
                            aria-expanded={isExpanded}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className={`drawer-caret ${isExpanded ? 'rotated' : ''}`}
                            >
                              <polyline points="6 9 12 15 18 9" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {hasSubmenu && isExpanded && (
                        <div className="drawer-submenu">
                          <Link
                            to={`/category/${categorySlugOrId}`}
                            className="drawer-sublink view-all-sublink"
                            onClick={closeMobileMenu}
                          >
                            All in {cat.name} →
                          </Link>
                          {subs.map((sub) => {
                            const subSlugOrId = sub.slug || sub.id;
                            const isSubActive = currentPath === `/category/${categorySlugOrId}/${subSlugOrId}`;
                            return (
                              <Link
                                key={sub.id}
                                to={`/category/${categorySlugOrId}/${subSlugOrId}`}
                                className={`drawer-sublink ${isSubActive ? 'active' : ''}`}
                                onClick={closeMobileMenu}
                              >
                                {sub.name}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </nav>

        <div className="drawer-footer">
          <div className="drawer-account-box">
            {user ? (
              <div className="drawer-account-logged">
                <div className="drawer-account-meta">
                  <span className="header-user-avatar">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </span>
                  <div className="drawer-account-info">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <span className="drawer-credit-chip">⚡ {user.credits ?? 0}</span>
                </div>
                <div className="drawer-account-btns">
                  <Link
                    to="/dashboard"
                    className="drawer-auth-btn primary"
                    onClick={closeMobileMenu}
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    className="drawer-account-signout"
                    onClick={() => {
                      dispatch(logoutUser());
                      closeMobileMenu();
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="drawer-guest-card">
                <div className="drawer-guest-copy">
                  <strong>AXIS Creator Account</strong>
                  <span>Convert photos &amp; track credits</span>
                </div>
                <div className="drawer-account-actions">
                  <Link
                    to="/login"
                    state={{ from: location.pathname }}
                    className="drawer-auth-btn primary"
                    onClick={closeMobileMenu}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    state={{ from: location.pathname }}
                    className="drawer-auth-btn"
                    onClick={closeMobileMenu}
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  ) : null;

  return (
    <>
      <header className="header">
        <div className="header-top">
          <button
            className="hamburger-btn"
            onClick={openMobileMenu}
            aria-label="Open menu"
          >
            <span />
            <span />
            <span />
          </button>

          <Link to="/" className="brand-logo" onClick={closeMobileMenu}>
            <div className="logo-symbol">⚡</div>
            <div className="logo-text">
              <span className="logo-main">AXIS</span>
              <span className="logo-sub">DESIGNS</span>
            </div>
          </Link>

          <SearchAutocomplete
            className="search-wrapper"
            placeholder="Search DXF, SVG, CDR, AI laser cut files..."
            buttonText="Search"
            initialValue={searchTerm}
          />

          <div className="header-actions">
            <Link to="/products" className="header-cta-btn">
              Explore All
            </Link>

            <div className="header-user-wrap">
              {user ? (
                <>
                  <button
                    type="button"
                    className="header-user-btn is-logged-in"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    aria-label="User account menu"
                  >
                    <span className="header-user-avatar">
                      {(user.name || 'U').charAt(0).toUpperCase()}
                    </span>
                    <span className="header-user-name">
                      {(user.name || 'Account').split(' ')[0]} · {user.credits ?? 0}⚡
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div className="header-user-dropdown" role="menu">
                      <div className="header-user-dropdown-head">
                        <strong>{user.name}</strong>
                        <span>{user.email} · {user.credits ?? 0} credits</span>
                      </div>
                      <Link
                        to="/dashboard"
                        className="header-user-dropdown-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        Dashboard &amp; History
                      </Link>
                      <Link
                        to="/photo-cad"
                        className="header-user-dropdown-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        PhotoCAD Plans
                      </Link>
                      <button
                        type="button"
                        className="header-user-dropdown-item danger"
                        onClick={() => {
                          dispatch(logoutUser());
                          setUserMenuOpen(false);
                        }}
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className="header-user-btn"
                  onClick={() =>
                    navigate('/login', { state: { from: location.pathname } })
                  }
                  aria-label="Sign in or create account"
                  title="Sign in / Register"
                >
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span className="header-user-label">Sign in</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search Bar Row (Under Header on Small Screens) */}
        <div className="mobile-search-row">
          <SearchAutocomplete
            className="mobile-search-form"
            inputClassName="mobile-search-input"
            buttonClassName="mobile-search-submit"
            iconClassName="search-icon"
            placeholder="Search laser designs..."
            buttonText="Search"
            initialValue={searchTerm}
          />
        </div>

        {/* Desktop Navigation */}
        <nav className="main-nav desktop-only">
          <div className="nav-item-wrapper">
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              Home
            </Link>
          </div>

          <div className="nav-item-wrapper">
            <Link
              to="/products"
              className={`nav-link ${
                location.pathname === '/products' && !location.search ? 'active' : ''
              }`}
            >
              All Designs
            </Link>
          </div>

          <div className="nav-item-wrapper">
            <Link
              to="/categories"
              className={`nav-link ${
                location.pathname === '/categories' ? 'active' : ''
              }`}
            >
              Categories
            </Link>
          </div>

          {/* Tools dropdown (static, not from API) */}
          <div
            className={`nav-item-wrapper ${activeDropdownId === 'tools' ? 'dropdown-active' : ''}`}
            onMouseEnter={() => setActiveDropdownId('tools')}
            onMouseLeave={() => setActiveDropdownId(null)}
          >
            <div className="nav-link-composite">
              <Link
                to="/tools"
                className={`nav-link ${location.pathname.startsWith('/tools') ? 'active' : ''}`}
                onClick={() => setActiveDropdownId(null)}
              >
                Tools
              </Link>
              <button
                type="button"
                className={`dropdown-caret-btn ${activeDropdownId === 'tools' ? 'open' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdownId((prev) => (prev === 'tools' ? null : 'tools'));
                }}
                aria-label="Toggle Tools dropdown"
                aria-expanded={activeDropdownId === 'tools'}
              >
                ▾
              </button>
            </div>
            {activeDropdownId === 'tools' && (
              <div className="mega-menu">
                <div className="mega-menu-header">
                  <h4>Tools</h4>
                  <Link to="/tools" className="mega-menu-view-all" onClick={() => setActiveDropdownId(null)}>
                    All Tools →
                  </Link>
                </div>
                <div className="mega-menu-grid">
                  {TOOLS.map((t) => (
                    <Link
                      key={t.path}
                      to={t.path}
                      className="mega-menu-item"
                      onClick={() => setActiveDropdownId(null)}
                    >
                      <span className="mega-menu-item-bullet">•</span>
                      <span className="mega-menu-item-name">{t.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="nav-item-wrapper">
            <Link
              to="/photo-cad"
              className={`nav-link ${location.pathname === '/photo-cad' ? 'active' : ''}`}
            >
              PhotoCAD
            </Link>
          </div>

          {/* Dynamic Categories from API with Dropdown using Slug URLs */}
          {categories.map((cat) => {
            const subs = getSubcategoriesForCategory(cat.id);
            const hasSubmenu = subs.length > 0;
            const isDropdownOpen = activeDropdownId === cat.id;
            const categorySlugOrId = cat.slug || cat.id;

            return (
              <div
                key={cat.id}
                className={`nav-item-wrapper ${isDropdownOpen ? 'dropdown-active' : ''}`}
                onMouseEnter={() => {
                  if (hasSubmenu) setActiveDropdownId(cat.id);
                }}
                onMouseLeave={() => {
                  setActiveDropdownId(null);
                }}
              >
                <div className="nav-link-composite">
                  <Link
                    to={`/category/${categorySlugOrId}`}
                    className={`nav-link ${
                      location.pathname.startsWith(`/category/${categorySlugOrId}`)
                        ? 'active'
                        : ''
                    }`}
                    onClick={() => setActiveDropdownId(null)}
                  >
                    {cat.name}
                  </Link>

                  {hasSubmenu && (
                    <button
                      type="button"
                      className={`dropdown-caret-btn ${isDropdownOpen ? 'open' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDropdownId((prev) => (prev === cat.id ? null : cat.id));
                      }}
                      aria-label={`Toggle ${cat.name} dropdown`}
                      aria-expanded={isDropdownOpen}
                    >
                      ▾
                    </button>
                  )}
                </div>

                {hasSubmenu && isDropdownOpen && (
                  <div
                    className="mega-menu"
                    onMouseEnter={() => setActiveDropdownId(cat.id)}
                    onMouseLeave={() => setActiveDropdownId(null)}
                  >
                    <div className="mega-menu-header">
                      <h4>{cat.name}</h4>
                      <Link
                        to={`/category/${categorySlugOrId}`}
                        className="mega-menu-view-all"
                        onClick={() => setActiveDropdownId(null)}
                      >
                        All in {cat.name} →
                      </Link>
                    </div>
                    <div className="mega-menu-grid">
                      {subs.map((sub) => {
                        const subSlugOrId = sub.slug || sub.id;
                        return (
                          <Link
                            key={sub.id}
                            to={`/category/${categorySlugOrId}/${subSlugOrId}`}
                            className="mega-menu-item"
                            onClick={() => setActiveDropdownId(null)}
                          >
                            <span className="mega-menu-item-bullet">•</span>
                            <span className="mega-menu-item-name">{sub.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </header>

      {/* Portal Drawer to Body */}
      {mobileDrawerElement && createPortal(mobileDrawerElement, document.body)}
    </>
  );
};

export default Header;