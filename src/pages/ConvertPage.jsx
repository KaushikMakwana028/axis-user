import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ParticleStage from '../components/ParticleStage';
import photocadService, { PHOTOCAD_FORMATS } from '../services/photocadService';
import { fetchCurrentUser, setUserCredits } from '../redux/authSlice';
import { showError, showToast, showWarning } from '../utils/alerts';
import '../styles/convert.css';

const PUBLIC_ASSET = (file) => `${process.env.PUBLIC_URL || ''}/photocad/${file}`;
const ALLOWED_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'tif', 'gif', 'heic', 'heif', 'svg', 'pdf'];

const SAMPLES = [
  {
    id: 'dog',
    label: 'Golden Retriever',
    src: PUBLIC_ASSET('golden-retriever-owner-de10-original-thumb.webp'),
  },
  {
    id: 'building',
    label: 'Urban Infill House',
    src: PUBLIC_ASSET('contemporary-urban-infill-house-d81c-original-thumb.webp'),
  },
  {
    id: 'car',
    label: 'Fiat 124 Spider',
    src: PUBLIC_ASSET('fiat-124-spider-convertible-14a5-original-thumb.webp'),
  },
];

const ConvertPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useSelector((state) => state.auth);

  const [file, setFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [sampleKey, setSampleKey] = useState('');
  const [detailed, setDetailed] = useState(true);
  const [removeBackground, setRemoveBackground] = useState(false);
  const [pdfPage, setPdfPage] = useState('1');
  const [maxMb, setMaxMb] = useState(4);
  const [sandboxMode, setSandboxMode] = useState(false);

  const [phase, setPhase] = useState('idle'); // idle | converting | done
  const [status, setStatus] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState(null);
  const [resultPreviewUrl, setResultPreviewUrl] = useState(null);
  const [format, setFormat] = useState('svg');
  const [exportLongest, setExportLongest] = useState('');
  const [exportUnits, setExportUnits] = useState('mm');
  const [dxfVersion, setDxfVersion] = useState('r2000');
  const [downloading, setDownloading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [split, setSplit] = useState(50);

  // Recent conversions for the 4x3 studio thumbnail grid
  const [recentItems, setRecentItems] = useState([]);
  const [activeSlotKey, setActiveSlotKey] = useState('');

  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const stageRef = useRef(null);
  const previewRef = useRef(null);

  const clearPreview = useCallback(() => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setResultPreviewUrl(null);
  }, []);

  useEffect(() => {
    document.title = 'PhotoCAD Converter — AXIS';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Require login for User Converter page
  useEffect(() => {
    if (!token && !user) {
      navigate('/login', { replace: true, state: { from: location.pathname } });
    }
  }, [token, user, navigate, location.pathname]);

  const loadRecentHistory = useCallback(() => {
    if (!token) return;
    photocadService
      .getHistory({ page: 1, per_page: 10, status: 'complete' })
      .then((res) => {
        if (res?.status && res?.data?.conversions) {
          setRecentItems(res.data.conversions);
        }
      })
      .catch(() => {});
  }, [token]);

  // Sync live user credits, config, and recent thumbnails
  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
      loadRecentHistory();
    }
    photocadService
      .getCreditPlans()
      .then((res) => {
        if (res?.status && res?.data?.config) {
          setMaxMb(res.data.config.max_file_size_mb || 4);
          setSandboxMode(Boolean(res.data.config.sandbox_mode));
        }
      })
      .catch(() => {});
  }, [dispatch, token, loadRecentHistory]);

  // Accept optional pre-selected sample from /photo-cad navigation state
  useEffect(() => {
    const incoming = location.state && location.state.sample;
    if (incoming && incoming.src) {
      fetch(incoming.src)
        .then((r) => r.blob())
        .then((blob) => {
          const f = new File([blob], `${incoming.id || 'sample'}.webp`, { type: blob.type || 'image/webp' });
          setSampleKey(incoming.sampleKey || 'car');
          setFile(f);
          setPhotoUrl(URL.createObjectURL(f));
          setActiveSlotKey('current');
        })
        .catch(() => {});
    }
  }, [location.state]);

  useEffect(() => {
    if (phase !== 'converting') return undefined;
    setElapsed(0);
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => () => photoUrl && URL.revokeObjectURL(photoUrl), [photoUrl]);
  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
      clearPreview();
    },
    [clearPreview]
  );

  const handleFile = (f) => {
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      showError(`Unsupported file (.${ext}). Allowed: JPG, PNG, WebP, AVIF, TIFF, GIF, HEIC, SVG, PDF.`);
      return;
    }
    if (f.size > maxMb * 1024 * 1024) {
      showError(`File must be under ${maxMb} MB.`);
      return;
    }
    clearPreview();
    setSampleKey('');
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setFile(f);
    setPhotoUrl(URL.createObjectURL(f));
    setResult(null);
    setPhase('idle');
    setStatus('');
    setActiveSlotKey('current');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handlePickSample = async (s) => {
    try {
      const resp = await fetch(s.src);
      const blob = await resp.blob();
      const f = new File([blob], `${s.id}.webp`, { type: blob.type || 'image/webp' });
      clearPreview();
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      setSampleKey(s.id);
      setFile(f);
      setPhotoUrl(URL.createObjectURL(f));
      setResult(null);
      setPhase('idle');
      setStatus('');
      setActiveSlotKey('current');
    } catch {
      showError('Could not load sample image.');
    }
  };

  const handleSelectHistoryItem = async (conv) => {
    if (phase === 'converting') return;
    clearPreview();
    setFile(null);
    setPhotoUrl(null);
    setResult(conv);
    setSplit(50);
    setPhase('done');
    setActiveSlotKey(`hist-${conv.id}`);

    if (conv.preview_url) {
      setResultPreviewUrl(conv.preview_url);
    } else {
      try {
        const previewBlob = await photocadService.downloadFile(conv.id, 'preview');
        const blobUrl = URL.createObjectURL(previewBlob);
        previewRef.current = blobUrl;
        setResultPreviewUrl(blobUrl);
      } catch {
        setResultPreviewUrl(conv.input_image_url || null);
      }
    }
  };

  const onConvert = async () => {
    setResult(null);

    if ((user?.credits ?? 0) < 1) {
      showWarning('You have 0 credits left. Please purchase a credit plan in your Dashboard to continue.', 'Out of Credits');
      return;
    }
    if (!file && !sandboxMode) {
      showWarning('Please select an image first.', 'No Image Selected');
      return;
    }

    setPhase('converting');
    setStatus('Analyzing image...');
    setSplit(50);
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (stageRef.current) {
      stageRef.current.reset();
      stageRef.current.start();
    }

    try {
      const isPdf = file && file.name.toLowerCase().endsWith('.pdf');
      const startRes = await photocadService.startConversion({
        file,
        detailed,
        removeBackground,
        page: isPdf ? Number(pdfPage) || 1 : null,
        sample: sandboxMode ? sampleKey || 'car' : '',
      });

      if (typeof startRes?.data?.credits_remaining === 'number') {
        dispatch(setUserCredits(startRes.data.credits_remaining));
      }

      const convId = startRes?.data?.conversion?.id;
      if (!convId) {
        throw new Error(startRes?.message || 'Could not start conversion.');
      }

      const doneData = await photocadService.waitForConversion(convId, {
        signal: controller.signal,
      });

      if (typeof doneData?.credits_remaining === 'number') {
        dispatch(setUserCredits(doneData.credits_remaining));
      }

      const conv = doneData?.conversion;
      if (!conv || conv.status !== 'complete') {
        throw new Error(conv?.error_message || 'Conversion failed (your credit has been refunded).');
      }

      setResult(conv);
      loadRecentHistory();
      showToast('success', 'Vector drawing ready and saved to your history!');

      try {
        const previewBlob = await photocadService.downloadFile(conv.id, 'preview');
        clearPreview();
        const blobUrl = URL.createObjectURL(previewBlob);
        previewRef.current = blobUrl;
        setResultPreviewUrl(blobUrl);
        if (photoUrl && stageRef.current) {
          await stageRef.current.setTarget(blobUrl);
          // ParticleStage onDone fires setPhase('done') once particles finish converging
        } else {
          setPhase('done');
        }
      } catch {
        if (stageRef.current) stageRef.current.reset();
        setPhase('done');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      dispatch(fetchCurrentUser());
      if (stageRef.current) stageRef.current.reset();
      showError(err.message || 'Conversion failed.', 'Conversion Failed');
      setPhase('idle');
    }
  };

  const onDownload = async () => {
    if (!result) return;
    const fmt = PHOTOCAD_FORMATS.find((f) => f.key === format) || PHOTOCAD_FORMATS[0];
    setDownloading(true);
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
      const blob = await photocadService.downloadFile(result.id, fmt.key, opts);
      const fname = `${photocadService.slugify(result.title)}.${fmt.ext}`;
      photocadService.saveBlob(blob, fname);
      showToast('success', `Downloaded ${fname}`);
    } catch (err) {
      showError(err.message || 'Could not download file.');
    } finally {
      setDownloading(false);
    }
  };

  const reset = () => {
    if (abortRef.current) abortRef.current.abort();
    if (stageRef.current) stageRef.current.reset();
    clearPreview();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setFile(null);
    setPhotoUrl(null);
    setSampleKey('');
    setResult(null);
    setPhase('idle');
    setStatus('');
    setActiveSlotKey('');
  };

  const converting = phase === 'converting';
  const outOfCredits = (user?.credits ?? 0) < 1;
  const selectedFormat = PHOTOCAD_FORMATS.find((f) => f.key === format) || PHOTOCAD_FORMATS[0];

  // Build 10 history/current slots + "+" slot + "All ->" slot (12 total = 4x3 grid like PhotoCAD)
  const queueSlots = [];
  if (photoUrl) {
    queueSlots.push({ key: 'current', thumb: photoUrl, title: file?.name || 'Current', type: 'current' });
  }
  recentItems.forEach((c) => {
    if (queueSlots.length < 10) {
      queueSlots.push({
        key: `hist-${c.id}`,
        thumb: c.input_image_url || c.preview_url,
        title: c.title,
        type: 'history',
        conv: c,
      });
    }
  });
  const emptyCount = Math.max(0, 10 - queueSlots.length);

  return (
    <div className="app-container ucv-shell">
      <Header />

      <main className="ucv-main">
        <div className="ucv-topbar">
          <div className="ucv-title-wrap">
            <h1>PhotoCAD Converter</h1>
            <span className="ucv-eyebrow">⚡ AI Vector Studio</span>
          </div>

          <div className="ucv-pills">
            <Link to="/dashboard" className="ucv-credit-pill">
              ⚡ {user?.credits ?? 0} Credits Left
            </Link>
            <Link to="/dashboard" className="ucv-dash-link">
              Dashboard &amp; History →
            </Link>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*,.pdf,.svg,.heic,.heif,.tiff,.tif,.avif"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="ucv-studio-grid">
          {/* LEFT: Main Preview / Canvas Stage */}
          <div
            className={`ucv-canvas-card ${dragOver ? 'is-dragover' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
          >
            {!file && phase !== 'done' ? (
              <div
                className="ucv-dropzone"
                onClick={() => inputRef.current && inputRef.current.click()}
              >
                <div className="ucv-dz-ico">
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 16V4m0 0L7 9m5-5 5 5" />
                    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                  </svg>
                </div>
                <h2>Drop your image here to convert</h2>
                <p>Photos, sketches, logos &amp; blueprints up to {maxMb} MB</p>
                <span className="ucv-dz-cta">Convert Image</span>
                <div className="ucv-dz-formats">
                  <span>JPG</span>
                  <span>PNG</span>
                  <span>WebP</span>
                  <span>SVG</span>
                  <span>PDF</span>
                  <span>HEIC</span>
                  <span>TIFF</span>
                </div>
              </div>
            ) : phase === 'converting' ? (
              <div className="ucv-stage-box">
                <ParticleStage
                  ref={stageRef}
                  photoUrl={photoUrl}
                  autoStart
                  onStatus={setStatus}
                  onDone={() => setPhase('done')}
                />
                <div className="ucv-status-pill">
                  <span className="ucv-dot" />
                  <span>{status || 'Converting to vector...'} ({elapsed}s)</span>
                </div>
              </div>
            ) : phase === 'done' && result ? (
              (() => {
                const beforeImg = photoUrl || result.input_image_url || null;
                if (beforeImg && resultPreviewUrl) {
                  return (
                    <div
                      className="ucv-compare-stage"
                      aria-label={`Before and after comparison for ${result.title || 'conversion'}`}
                    >
                      <button
                        type="button"
                        className="ucv-float-pill"
                        onClick={() => inputRef.current && inputRef.current.click()}
                      >
                        + New image
                      </button>

                      <div className="ucv-compare-layer">
                        <img
                          src={beforeImg}
                          alt={result.title || 'Original photo'}
                          className="ucv-compare-img"
                          draggable={false}
                        />
                      </div>

                      <div
                        className="ucv-compare-layer is-after"
                        style={{ clipPath: `inset(-1px 0px -1px ${split}%)` }}
                      >
                        <img
                          src={resultPreviewUrl}
                          alt={`${result.title || 'Vector'} line drawing`}
                          className="ucv-compare-img"
                          draggable={false}
                        />
                      </div>

                      <div className="ucv-compare-divider" style={{ left: `${split}%` }} />
                      <div className="ucv-compare-handle" style={{ left: `${split}%` }} aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <path d="M7 4L3 10L7 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M13 4L17 10L13 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={split}
                        onChange={(e) => setSplit(Number(e.target.value))}
                        className="ucv-compare-range"
                        aria-label="Drag to compare original photo and converted CAD vector"
                      />

                      <span className="ucv-compare-tag left">Original</span>
                      <span className="ucv-compare-tag right">Vector</span>
                    </div>
                  );
                }

                return (
                  <div className="ucv-preview-wrap is-vector">
                    <button
                      type="button"
                      className="ucv-float-pill"
                      onClick={() => inputRef.current && inputRef.current.click()}
                    >
                      + New image
                    </button>
                    <span className="ucv-status-pill ok">✓ Vector Ready</span>
                    {resultPreviewUrl ? (
                      <img src={resultPreviewUrl} alt={result.title || 'Vector result'} className="ucv-preview-img" />
                    ) : (
                      <div style={{ textAlign: 'center', color: '#64748b' }}>
                        <strong>{result.title}</strong>
                        <p style={{ margin: '6px 0 0', fontSize: '0.85rem' }}>Ready to download on the right.</p>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="ucv-preview-wrap">
                <button
                  type="button"
                  className="ucv-float-pill"
                  onClick={() => inputRef.current && inputRef.current.click()}
                >
                  ⇄ Replace image
                </button>
                <button
                  type="button"
                  className="ucv-float-pill right"
                  onClick={reset}
                >
                  ✕ Clear
                </button>
                <img src={photoUrl} alt={file?.name || 'Selected'} className="ucv-preview-img" />
              </div>
            )}
          </div>

          {/* RIGHT: Compact Studio Control Panel (Matching PhotoCAD Reference) */}
          <aside className="ucv-sidebar">
            <div className="ucv-side-card">
              {phase !== 'done' ? (
                <>
                  <button
                    type="button"
                    className="ucv-cta-btn"
                    onClick={onConvert}
                    disabled={converting || outOfCredits || (!file && !sandboxMode)}
                  >
                    {converting
                      ? `Converting (${elapsed}s)…`
                      : 'Convert to Vector'}
                  </button>

                  <div className="ucv-toggle-row">
                    <label className="ucv-ios-switch">
                      <input
                        type="checkbox"
                        checked={removeBackground}
                        onChange={(e) => setRemoveBackground(e.target.checked)}
                        disabled={converting}
                      />
                      <span>Remove bg</span>
                    </label>

                    <label className="ucv-ios-switch">
                      <input
                        type="checkbox"
                        checked={detailed}
                        onChange={(e) => setDetailed(e.target.checked)}
                        disabled={converting}
                      />
                      <span>Max detail</span>
                    </label>
                  </div>

                  {file && file.name.toLowerCase().endsWith('.pdf') && (
                    <div className="ucv-pdf-row">
                      <span>PDF Page</span>
                      <input
                        type="number"
                        min="1"
                        value={pdfPage}
                        onChange={(e) => setPdfPage(e.target.value)}
                        disabled={converting}
                      />
                    </div>
                  )}

                  <div className="ucv-side-links">
                    <span>Uses 1 credit per job</span>
                    <button
                      type="button"
                      className="ucv-link-btn"
                      onClick={() => inputRef.current && inputRef.current.click()}
                      disabled={converting}
                    >
                      {file ? 'Choose different file' : 'Select image'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{result?.title || 'CAD Drawing'}</strong>
                    <button type="button" className="ucv-link-btn" onClick={reset}>
                      Convert new
                    </button>
                  </div>

                  <div className="ucv-export-box">
                    <div className="ucv-chips" role="radiogroup" aria-label="Export format">
                      {PHOTOCAD_FORMATS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          className={`ucv-chip ${format === f.key ? 'active' : ''}`}
                          onClick={() => setFormat(f.key)}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="ucv-scale-mini">
                      <input
                        type="number"
                        min="1"
                        placeholder="Size (300)"
                        value={exportLongest}
                        onChange={(e) => setExportLongest(e.target.value)}
                      />
                      <select value={exportUnits} onChange={(e) => setExportUnits(e.target.value)}>
                        <option value="mm">mm</option>
                        <option value="cm">cm</option>
                        <option value="in">in</option>
                        <option value="m">m</option>
                        <option value="ft">ft</option>
                      </select>
                      {format === 'dxf' && (
                        <select value={dxfVersion} onChange={(e) => setDxfVersion(e.target.value)}>
                          <option value="r2000">R2000</option>
                          <option value="r12">R12</option>
                        </select>
                      )}
                    </div>

                    <button
                      type="button"
                      className="ucv-cta-btn"
                      onClick={onDownload}
                      disabled={downloading}
                    >
                      {downloading ? 'Downloading…' : `↓ Download ${selectedFormat.label}`}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* 4x3 Thumbnail Queue & Recent History Grid */}
            <div className="ucv-thumb-grid">
              <button
                type="button"
                className="ucv-slot is-btn"
                title="Add image"
                onClick={() => inputRef.current && inputRef.current.click()}
              >
                <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>+</span>
              </button>

              {queueSlots.map((slot) => (
                <button
                  key={slot.key}
                  type="button"
                  className={`ucv-slot is-filled ${activeSlotKey === slot.key ? 'active' : ''}`}
                  title={slot.title}
                  onClick={() => {
                    if (slot.type === 'history' && slot.conv) {
                      handleSelectHistoryItem(slot.conv);
                    } else if (slot.type === 'current' && photoUrl) {
                      setResult(null);
                      setPhase('idle');
                      setActiveSlotKey('current');
                    }
                  }}
                >
                  {slot.thumb ? <img src={slot.thumb} alt={slot.title} /> : <span>CAD</span>}
                </button>
              ))}

              {Array.from({ length: emptyCount }).map((_, idx) => (
                <div key={`empty-${idx}`} className="ucv-slot is-empty" aria-hidden="true" />
              ))}

              <Link to="/dashboard" className="ucv-slot is-all" title="View all conversions">
                <span>All</span>
                <span>→</span>
              </Link>
            </div>

            {/* Bottom "Try these" Samples Row */}
            <div className="ucv-try-grid">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="ucv-try-thumb"
                  title={`Try ${s.label}`}
                  onClick={() => handlePickSample(s)}
                >
                  <img src={s.src} alt={s.label} />
                </button>
              ))}
              <div className="ucv-try-label">
                <span>Try these</span>
                <span>←</span>
              </div>
            </div>
          </aside>
        </div>

        {outOfCredits && (
          <div className="ucv-alert error">
            <span>You have 0 credits left. Top up your credits to convert images.</span>
            <Link to="/dashboard" className="ucv-link-btn" style={{ color: '#b91c1c' }}>
              Buy Credit Plan →
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ConvertPage;
