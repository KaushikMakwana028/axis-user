import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';
import photocadService, { PHOTOCAD_FORMATS } from '../services/photocadService';
import { setUserCredits } from '../redux/authSlice';
import { formatDate } from '../utils/formatters';
import { confirmAction, showError, showSuccess, showToast } from '../utils/alerts';
import '../styles/dashboard.css';

const UserDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('history'); // history | plans | ledger
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [histPage, setHistPage] = useState(1);
  const [histTotalPages, setHistTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Optional download export sizing preferences
  const [exportLongest, setExportLongest] = useState('');
  const [exportUnits, setExportUnits] = useState('mm');
  const [dxfVersion, setDxfVersion] = useState('r2000');

  const [downloadingKey, setDownloadingKey] = useState('');
  const [purchasingPlanId, setPurchasingPlanId] = useState(null);
  const [compareIdx, setCompareIdx] = useState(null);
  const [modalSplit, setModalSplit] = useState(50);

  // Keyboard shortcuts for Comparison Lightbox Modal
  useEffect(() => {
    if (compareIdx === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCompareIdx(null);
      } else if (e.key === 'ArrowLeft' && history.length > 1) {
        setModalSplit(50);
        setCompareIdx((idx) => (idx - 1 + history.length) % history.length);
      } else if (e.key === 'ArrowRight' && history.length > 1) {
        setModalSplit(50);
        setCompareIdx((idx) => (idx + 1) % history.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareIdx, history.length]);

  useEffect(() => {
    document.title = 'Dashboard & PhotoCAD History — AXIS';
  }, []);

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!token && !user) {
      navigate('/login', { replace: true, state: { from: location.pathname } });
    }
  }, [token, user, navigate, location.pathname]);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const res = await photocadService.getDashboard();
      if (res?.status && res?.data) {
        setDashboard(res.data);
        if (typeof res.data.user?.credits === 'number') {
          dispatch(setUserCredits(res.data.user.credits));
        }
      }
    } catch (err) {
      showError(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, dispatch]);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setHistLoading(true);
    try {
      const res = await photocadService.getHistory({
        page: histPage,
        per_page: 9,
        status: statusFilter || undefined,
        search: searchQuery || undefined,
      });
      if (res?.status && res?.data) {
        setHistory(res.data.conversions || []);
        setHistTotalPages(res.data.total_pages || 1);
      }
    } catch (err) {
      showError(err.message || 'Could not load history.');
    } finally {
      setHistLoading(false);
    }
  }, [token, histPage, statusFilter, searchQuery]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleRefreshProcessing = async (convId) => {
    try {
      const res = await photocadService.getStatus(convId);
      if (res?.status && res?.data) {
        if (typeof res.data.credits_remaining === 'number') {
          dispatch(setUserCredits(res.data.credits_remaining));
        }
        await loadHistory();
        await loadDashboard();
      }
    } catch (err) {
      showError(err.message || 'Could not refresh status.');
    }
  };

  const handleDownload = async (conv, fmt) => {
    const key = `${conv.id}-${fmt.key}`;
    setDownloadingKey(key);
    try {
      const opts = {};
      if (exportLongest && Number(exportLongest) > 0) {
        opts.longest = Number(exportLongest);
        opts.units = exportUnits;
      } else if (exportUnits !== 'mm') {
        opts.units = exportUnits;
      }
      if (fmt.key === 'dxf' && dxfVersion !== 'r2000') {
        opts.dxf_version = dxfVersion;
      }
      const blob = await photocadService.downloadFile(conv.id, fmt.key, opts);
      const filename = `${photocadService.slugify(conv.title)}.${fmt.ext}`;
      photocadService.saveBlob(blob, filename);
      showToast('success', `Downloaded ${filename}`);
    } catch (err) {
      showError(err.message || 'Download failed.');
    } finally {
      setDownloadingKey('');
    }
  };

  const handleDelete = async (conv) => {
    const confirmed = await confirmAction({
      title: 'Delete conversion?',
      text: `Remove "${conv.title}" from your PhotoCAD history?`,
      confirmText: 'Yes, delete',
      icon: 'warning',
    });
    if (!confirmed) return;
    try {
      await photocadService.deleteConversion(conv.id);
      showToast('success', 'Conversion deleted from history.');
      await loadHistory();
      await loadDashboard();
    } catch (err) {
      showError(err.message || 'Could not delete conversion.');
    }
  };

  const handlePurchasePlan = async (plan) => {
    setPurchasingPlanId(plan.id);
    try {
      const res = await photocadService.purchasePlan(plan.id);
      if (res?.status) {
        showSuccess('Plan Activated!', res.message || 'Credits added to your account.');
        if (typeof res.data?.credits_remaining === 'number') {
          dispatch(setUserCredits(res.data.credits_remaining));
        }
        await loadDashboard();
      }
    } catch (err) {
      showError(err.message || 'Could not activate plan.');
    } finally {
      setPurchasingPlanId(null);
    }
  };

  const stats = dashboard?.stats || {};
  const plans = dashboard?.plans || [];
  const purchases = dashboard?.purchases || [];
  const transactions = dashboard?.transactions || [];
  const creditsLeft = stats.credits_remaining ?? user?.credits ?? 0;
  const rawPlan = dashboard?.active_plan || dashboard?.latest_plan || null;
  const activePlan = creditsLeft > 0 ? (dashboard?.active_plan || rawPlan) : null;
  const latestPlan = rawPlan;

  const isPlanActive = (plan) =>
    Boolean(
      activePlan &&
        creditsLeft > 0 &&
        ((activePlan.plan_id && Number(activePlan.plan_id) === Number(plan.id)) ||
          (activePlan.plan_name &&
            activePlan.plan_name.trim().toLowerCase() === String(plan.name || '').trim().toLowerCase()))
    );

  const creditsUsed = Math.max(0, (stats.total_credits_spent ?? 0) - (stats.total_credits_refunded ?? 0));

  return (
    <div className="app-container udash-shell">
      <Header />

      <main className="udash-main">
        <div className="udash-header">
          <div>
            <span className="udash-eyebrow">⚡ PhotoCAD Account</span>
            <h1 className="udash-title">
              Welcome, {user?.name || dashboard?.user?.name || 'Creator'}
            </h1>
            <p className="udash-sub">
              Manage your PhotoCAD credits, view plan details, and re-download any converted vector drawing.
            </p>
          </div>
          <div className="udash-header-actions">
            <Link to="/convert" className="udash-btn udash-btn-primary">
              + Convert Image
            </Link>
            <button
              type="button"
              className="udash-btn udash-btn-outline"
              onClick={() => setActiveTab('plans')}
            >
              Buy Credits
            </button>
          </div>
        </div>

        {loading && !dashboard ? (
          <LoadingSpinner text="Loading your dashboard..." />
        ) : (
          <>
            {/* Summary Metrics */}
            <div className="udash-stats-grid">
              <div className="udash-stat-card highlight">
                <div className="udash-stat-top">
                  <div className="udash-stat-top-left">
                    <span className="udash-stat-ico">⚡</span>
                    <span className="udash-stat-label">Credits Left</span>
                  </div>
                  <span className="udash-stat-chip light">Auto-refund</span>
                </div>
                <div className="udash-stat-val-row">
                  <div className="udash-stat-value">{creditsLeft}</div>
                  <svg className="udash-spark-mini" viewBox="0 0 80 24" preserveAspectRatio="none" aria-hidden="true">
                    <path fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.2" strokeLinecap="round" d="M2,19 L16,15 L30,17 L44,10 L58,12 L78,4" />
                  </svg>
                </div>
                <div className="udash-stat-meta">1 credit per conversion</div>
              </div>

              <div className="udash-stat-card">
                <div className="udash-stat-top">
                  <div className="udash-stat-top-left">
                    <span className="udash-stat-ico blue">📐</span>
                    <span className="udash-stat-label">Conversions</span>
                  </div>
                  <span className="udash-stat-chip blue">{stats.completed_conversions ?? 0} done</span>
                </div>
                <div className="udash-stat-val-row">
                  <div className="udash-stat-value">{stats.total_conversions ?? 0}</div>
                  <svg className="udash-spark-mini" viewBox="0 0 80 24" preserveAspectRatio="none" aria-hidden="true">
                    <path fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" d="M2,20 L18,16 L34,18 L50,11 L65,8 L78,4" />
                  </svg>
                </div>
                <div className="udash-stat-meta">
                  {stats.completed_conversions ?? 0} complete · {stats.failed_conversions ?? 0} failed
                </div>
              </div>

              <div className="udash-stat-card">
                <div className="udash-stat-top">
                  <div className="udash-stat-top-left">
                    <span className="udash-stat-ico green">✓</span>
                    <span className="udash-stat-label">Credits Used</span>
                  </div>
                  <span className="udash-stat-chip green">{stats.total_credits_refunded ?? 0} refunded</span>
                </div>
                <div className="udash-stat-val-row">
                  <div className="udash-stat-value">{creditsUsed}</div>
                  <svg className="udash-spark-mini" viewBox="0 0 80 24" preserveAspectRatio="none" aria-hidden="true">
                    <path fill="none" stroke="#0f9d6b" strokeWidth="2" strokeLinecap="round" d="M2,18 L18,19 L34,14 L50,15 L64,9 L78,5" />
                  </svg>
                </div>
                <div className="udash-stat-meta">Failed conversions refund automatically</div>
              </div>

              <div
                className={`udash-stat-card ${activePlan ? 'is-plan-card' : latestPlan ? 'is-finished-card' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab('plans')}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveTab('plans'); }}
                style={{ cursor: 'pointer' }}
                title="View Credit Plans & Top Up"
              >
                <div className="udash-stat-top">
                  <div className="udash-stat-top-left">
                    <span className="udash-stat-ico amber">★</span>
                    <span className="udash-stat-label">{activePlan ? 'Active Plan' : 'Plan Status'}</span>
                  </div>
                  {activePlan ? (
                    <span className="udash-stat-chip active">● Active</span>
                  ) : latestPlan ? (
                    <span className="udash-stat-chip finished">Finished</span>
                  ) : (
                    <span className="udash-stat-chip amber">Explore</span>
                  )}
                </div>
                <div className="udash-stat-val-row">
                  <div className="udash-stat-value udash-stat-plan-name">
                    {activePlan ? activePlan.plan_name : latestPlan ? latestPlan.plan_name : 'No Plan'}
                  </div>
                  <span className="udash-stat-link">Plans →</span>
                </div>
                <div className="udash-stat-meta">
                  {activePlan
                    ? `+${activePlan.credits_granted} credits · ${formatDate(activePlan.created_at)}`
                    : latestPlan
                      ? 'Credits finished · Renew plan'
                      : 'Click to browse credit packs'}
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="udash-tabs-row">
              <div className="udash-tabs" role="tablist">
                <button
                  type="button"
                  className={`udash-tab ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => setActiveTab('history')}
                >
                  Conversion History ({stats.total_conversions ?? 0})
                </button>
                <button
                  type="button"
                  className={`udash-tab ${activeTab === 'plans' ? 'active' : ''}`}
                  onClick={() => setActiveTab('plans')}
                >
                  Credit Plans &amp; Top Up
                  {activePlan && <span className="udash-tab-dot" title={`Active: ${activePlan.plan_name}`} />}
                </button>
                <button
                  type="button"
                  className={`udash-tab ${activeTab === 'ledger' ? 'active' : ''}`}
                  onClick={() => setActiveTab('ledger')}
                >
                  Purchases &amp; Credit Ledger
                </button>
              </div>

              {activePlan ? (
                <div className="udash-active-pill-bar">
                  <span className="udash-active-dot" />
                  <span>
                    Active Plan: <strong>{activePlan.plan_name}</strong>
                  </span>
                </div>
              ) : latestPlan && (
                <button
                  type="button"
                  className="udash-active-pill-bar is-finished"
                  onClick={() => setActiveTab('plans')}
                >
                  <span>
                    <strong>{latestPlan.plan_name}</strong> · Credits Finished
                  </span>
                </button>
              )}
            </div>

            {/* TAB 1: CONVERSION HISTORY */}
            {activeTab === 'history' && (
              <>
                <div className="udash-controls-card">
                <div className="udash-toolbar">
                  <div className="udash-filter-group">
                    {[
                      { val: '', label: 'All' },
                      { val: 'complete', label: 'Complete' },
                      { val: 'processing', label: 'Processing' },
                      { val: 'failed', label: 'Failed' },
                    ].map((f) => (
                      <button
                        key={f.val || 'all'}
                        type="button"
                        className={`udash-pill ${statusFilter === f.val ? 'active' : ''}`}
                        onClick={() => {
                          setStatusFilter(f.val);
                          setHistPage(1);
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <form
                    className="udash-search-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSearchQuery(searchInput.trim());
                      setHistPage(1);
                    }}
                  >
                    <input
                      type="text"
                      className="udash-search-input"
                      placeholder="Search drawing title..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <button type="submit" className="udash-btn udash-btn-outline" style={{ padding: '7px 14px' }}>
                      Search
                    </button>
                  </form>
                </div>

                {/* Export Sizing Bar */}
                <div className="udash-scale-bar">
                  <strong>Export Scale Settings:</strong>
                  <label>
                    Longest Edge:{' '}
                    <input
                      type="number"
                      min="1"
                      placeholder="Default (300)"
                      value={exportLongest}
                      onChange={(e) => setExportLongest(e.target.value)}
                      style={{ width: '125px' }}
                    />
                  </label>
                  <label>
                    Units:{' '}
                    <select value={exportUnits} onChange={(e) => setExportUnits(e.target.value)}>
                      <option value="mm">mm</option>
                      <option value="cm">cm</option>
                      <option value="in">inches</option>
                      <option value="m">m</option>
                      <option value="ft">ft</option>
                    </select>
                  </label>
                  <label>
                    DXF:{' '}
                    <select value={dxfVersion} onChange={(e) => setDxfVersion(e.target.value)}>
                      <option value="r2000">AutoCAD R2000</option>
                      <option value="r12">AutoCAD R12</option>
                    </select>
                  </label>
                </div>
                </div>

                {histLoading ? (
                  <LoadingSpinner text="Loading your conversions..." />
                ) : history.length > 0 ? (
                  <>
                    <div className="udash-history-grid">
                      {history.map((conv, idx) => {
                        const hasVector = Boolean(conv.preview_url);
                        const hasOriginal = Boolean(conv.input_image_url);
                        const canCompare = hasVector || hasOriginal;
                        return (
                          <article key={conv.id} className="udash-conv-card">
                            <div
                              className={`udash-conv-media ${canCompare ? 'is-clickable' : ''} ${hasVector && hasOriginal ? 'has-hover-swap' : ''}`}
                              role={canCompare ? 'button' : undefined}
                              tabIndex={canCompare ? 0 : undefined}
                              title={canCompare ? 'Click to compare original & vector' : undefined}
                              onClick={() => {
                                if (!canCompare) return;
                                setModalSplit(50);
                                setCompareIdx(idx);
                              }}
                              onKeyDown={(e) => {
                                if (!canCompare) return;
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setModalSplit(50);
                                  setCompareIdx(idx);
                                }
                              }}
                            >
                              {hasVector ? (
                                <img
                                  src={conv.preview_url}
                                  alt={`${conv.title} vector`}
                                  className="udash-conv-img is-vector-layer"
                                  draggable={false}
                                />
                              ) : hasOriginal ? (
                                <img
                                  src={conv.input_image_url}
                                  alt={conv.title}
                                  className="udash-conv-img"
                                  draggable={false}
                                />
                              ) : (
                                <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
                                  {conv.status === 'processing' ? 'Processing...' : 'No preview'}
                                </span>
                              )}

                              {hasVector && hasOriginal && (
                                <img
                                  src={conv.input_image_url}
                                  alt={`${conv.title} original`}
                                  className="udash-conv-img is-original-hover"
                                  draggable={false}
                                />
                              )}

                              {canCompare && (
                                <span className="udash-conv-expand-btn" aria-hidden="true">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="18 15 12 9 6 15" />
                                  </svg>
                                </span>
                              )}
                            </div>

                            <div className="udash-conv-body">
                            <div className="udash-conv-head">
                              <h3 className="udash-conv-title">{conv.title}</h3>
                              <span className={`udash-status ${conv.status}`}>{conv.status}</span>
                            </div>

                            <div className="udash-conv-meta">
                              <span>{formatDate(conv.created_at)}</span>
                              {conv.width_mm && (
                                <span>
                                  · {Math.round(conv.width_mm)} × {Math.round(conv.height_mm)} mm
                                </span>
                              )}
                              <span>· {conv.detailed ? 'Detailed' : 'Simple'}</span>
                              {conv.credit_refunded && <span>· Credit Refunded</span>}
                            </div>

                            {conv.error_message && (
                              <div style={{ fontSize: '0.8rem', color: '#dc2626' }}>
                                {conv.error_message}
                              </div>
                            )}

                            <div className="udash-dl-row">
                              {conv.status === 'complete' &&
                                PHOTOCAD_FORMATS.map((fmt) => {
                                  const key = `${conv.id}-${fmt.key}`;
                                  return (
                                    <button
                                      key={fmt.key}
                                      type="button"
                                      className="udash-dl-btn"
                                      disabled={downloadingKey === key}
                                      onClick={() => handleDownload(conv, fmt)}
                                    >
                                      {downloadingKey === key ? '...' : fmt.label}
                                    </button>
                                  );
                                })}

                              {conv.status === 'processing' && (
                                <button
                                  type="button"
                                  className="udash-dl-btn"
                                  onClick={() => handleRefreshProcessing(conv.id)}
                                >
                                  ↻ Check Status
                                </button>
                              )}

                              {conv.status !== 'processing' && (
                                <button
                                  type="button"
                                  className="udash-del-btn"
                                  onClick={() => handleDelete(conv)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                        );
                      })}
                    </div>

                    <Pagination
                      currentPage={histPage}
                      totalPages={histTotalPages}
                      onPageChange={setHistPage}
                    />
                  </>
                ) : (
                  <div className="empty-state-box">
                    <span className="empty-icon">⚡</span>
                    <h3>No conversions yet</h3>
                    <p>Upload a photo in PhotoCAD to generate your first DXF, DWG, SVG, or PDF drawing.</p>
                    <Link to="/convert" className="btn-gradient">
                      Open Converter
                    </Link>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: PLANS */}
            {activeTab === 'plans' && (
              <>
                {activePlan ? (
                  <div className="udash-active-banner">
                    <div className="udash-active-banner-left">
                      <span className="udash-active-banner-ico">★</span>
                      <div>
                        <div className="udash-active-banner-title">
                          Current Active Plan: <strong>{activePlan.plan_name}</strong>
                        </div>
                        <div className="udash-active-banner-sub">
                          +{activePlan.credits_granted} credits activated on {formatDate(activePlan.created_at)} · You currently have <strong>{creditsLeft} credits left</strong>
                        </div>
                      </div>
                    </div>
                    <span className="udash-active-banner-pill">● Active</span>
                  </div>
                ) : latestPlan && (
                  <div className="udash-active-banner is-finished">
                    <div className="udash-active-banner-left">
                      <span className="udash-active-banner-ico is-finished">!</span>
                      <div>
                        <div className="udash-active-banner-title">
                          Last Plan Finished: <strong>{latestPlan.plan_name}</strong>
                        </div>
                        <div className="udash-active-banner-sub">
                          All +{latestPlan.credits_granted} credits have been used · Pick any credit pack below to continue converting.
                        </div>
                      </div>
                    </div>
                    <span className="udash-active-banner-pill is-finished">Finished</span>
                  </div>
                )}

                <div className="udash-plans-grid">
                  {plans.map((plan) => {
                    const isActive = isPlanActive(plan);
                    return (
                      <article
                        key={plan.id}
                        className={`udash-plan-card ${isActive ? 'active-plan' : ''} ${plan.is_popular ? 'popular' : ''}`}
                      >
                        <div className="udash-plan-badges">
                          {isActive && (
                            <span className="udash-plan-badge is-active">✓ Active Plan</span>
                          )}
                          {plan.is_popular && (
                            <span className="udash-plan-badge is-popular">Recommended</span>
                          )}
                        </div>

                        <div className="udash-plan-head">
                          <h3 className="udash-plan-title">{plan.name}</h3>
                          <p className="udash-plan-tagline">{plan.tagline}</p>
                        </div>

                        <div className="udash-plan-price">
                          {plan.currency === 'INR' ? '₹' : `${plan.currency} `}
                          {Number(plan.price).toLocaleString('en-IN')}
                          <span>/ {plan.credits} credits</span>
                        </div>

                        <div className="udash-plan-validity">
                          {plan.validity_days ? `Valid for ${plan.validity_days} days` : 'Credits never expire'}
                        </div>

                        {Array.isArray(plan.features) && plan.features.length > 0 && (
                          <ul className="udash-plan-features">
                            {plan.features.map((f, i) => (
                              <li key={i}>
                                <span className="udash-check">✓</span>
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <button
                          type="button"
                          className={`udash-btn udash-plan-cta ${isActive ? 'udash-btn-emerald' : 'udash-btn-primary'}`}
                          disabled={purchasingPlanId === plan.id}
                          onClick={() => handlePurchasePlan(plan)}
                        >
                          {purchasingPlanId === plan.id
                            ? 'Activating...'
                            : isActive
                              ? `Top Up +${plan.credits} Credits`
                              : `Get ${plan.credits} Credits`}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB 3: PURCHASES & LEDGER */}
            {activeTab === 'ledger' && (
              <>
                <div className="udash-table-card">
                  <h3 className="udash-table-title">Plan Purchases &amp; Allocations</h3>
                  <div className="udash-table-wrap">
                    <table className="udash-table">
                      <thead>
                        <tr>
                          <th>Plan</th>
                          <th>Credits</th>
                          <th>Amount</th>
                          <th>Reference</th>
                          <th>Status</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchases.length > 0 ? (
                          purchases.map((p) => (
                            <tr key={p.id} className={activePlan && p.id === activePlan.id ? 'udash-tr-active' : ''}>
                              <td>
                                <strong>{p.plan_name}</strong>
                                {activePlan && p.id === activePlan.id && (
                                  <span className="udash-table-active-tag">Active Plan</span>
                                )}
                              </td>
                              <td>+{p.credits_granted}</td>
                              <td>{p.currency} {Number(p.amount_paid).toFixed(2)}</td>
                              <td><code>{p.payment_ref || p.payment_method}</code></td>
                              <td><span className={`udash-status ${p.status === 'approved' ? 'complete' : p.status === 'pending' ? 'processing' : 'failed'}`}>{p.status}</span></td>
                              <td>{formatDate(p.created_at)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="6" style={{ textAlign: 'center', color: '#64748b' }}>
                              No plan purchases yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="udash-table-card">
                  <h3 className="udash-table-title">Credit Transaction History</h3>
                  <div className="udash-table-wrap">
                    <table className="udash-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Change</th>
                          <th>Balance After</th>
                          <th>Description</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.length > 0 ? (
                          transactions.map((tx) => (
                            <tr key={tx.id}>
                              <td>
                                <span className={`udash-status ${tx.type === 'credit' ? 'complete' : tx.type === 'refund' ? 'processing' : 'failed'}`}>
                                  {tx.type}
                                </span>
                              </td>
                              <td>
                                <strong>{tx.type === 'debit' ? `-${tx.amount}` : `+${tx.amount}`}</strong>
                              </td>
                              <td>{tx.balance_after}</td>
                              <td>{tx.description}</td>
                              <td>{formatDate(tx.created_at)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>
                              No credit transactions yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      <Footer />

      {/* Interactive Before/After Comparison Lightbox Modal */}
      {compareIdx !== null && history[compareIdx] && (() => {
        const activeConv = history[compareIdx];
        const beforeUrl = activeConv.input_image_url || activeConv.preview_url;
        const afterUrl = activeConv.preview_url || activeConv.input_image_url;
        const bothPresent = Boolean(activeConv.input_image_url && activeConv.preview_url);

        return (
          <div
            className="udash-cmp-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Compare ${activeConv.title}`}
            onClick={() => setCompareIdx(null)}
          >
            {history.length > 1 && (
              <button
                type="button"
                className="udash-cmp-nav prev"
                aria-label="Previous conversion"
                onClick={(e) => {
                  e.stopPropagation();
                  setModalSplit(50);
                  setCompareIdx((compareIdx - 1 + history.length) % history.length);
                }}
              >
                ‹
              </button>
            )}

            <div className="udash-cmp-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="udash-cmp-close"
                aria-label="Close comparison"
                onClick={() => setCompareIdx(null)}
              >
                ×
              </button>

              <div className="udash-cmp-stage">
                <div className="udash-cmp-layer">
                  <img src={beforeUrl} alt={activeConv.title} draggable={false} />
                </div>

                {bothPresent && (
                  <>
                    <div
                      className="udash-cmp-layer is-after"
                      style={{ clipPath: `inset(-1px 0px -1px ${modalSplit}%)` }}
                    >
                      <img src={afterUrl} alt={`${activeConv.title} vector`} draggable={false} />
                    </div>

                    <div className="udash-cmp-divider" style={{ left: `${modalSplit}%` }} />
                    <div className="udash-cmp-handle" style={{ left: `${modalSplit}%` }} aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M7 4L3 10L7 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M13 4L17 10L13 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={modalSplit}
                      onChange={(e) => setModalSplit(Number(e.target.value))}
                      className="udash-cmp-range"
                      aria-label="Drag to compare original photo and converted CAD vector"
                    />
                  </>
                )}
              </div>
            </div>

            {history.length > 1 && (
              <button
                type="button"
                className="udash-cmp-nav next"
                aria-label="Next conversion"
                onClick={(e) => {
                  e.stopPropagation();
                  setModalSplit(50);
                  setCompareIdx((compareIdx + 1) % history.length);
                }}
              >
                ›
              </button>
            )}
          </div>
        );
      })()}
    </div>
  );
};

export default UserDashboard;
