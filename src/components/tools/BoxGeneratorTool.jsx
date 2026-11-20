import React, { useMemo, useState } from 'react';
import ToolShell from './ToolShell';
import Box3DViewer from './Box3DViewer';
import { NumberField, DownloadButtons } from './ToolFields';
import { buildBox, layoutPanels, layoutPolylines, DEFAULT_BOX } from '../../tools/boxGeometry';
import { polylinesToSvg, polylinesToDxf, downloadText } from '../../tools/exporters';

const SWATCHES = [
  '#d6ccb1', // Natural light birch wood (default)
  '#c5833f', // Warm cherry wood
  '#7c6862', // Dark walnut
  '#a3ab84', // Olive tinted ply
  '#f8d5c4', // Light maple
  '#eff2f2', // Frosted white acrylic
  '#131417', // Matte black acrylic
  '#374047', // Charcoal grey
  '#5f6e78', // Slate grey
  '#97a1a7', // Light steel
  '#cb304a', // Crimson acrylic
  '#d85f52', // Terracotta
  '#fc9736', // Tangerine
  '#f7bd69', // Amber yellow
  '#a4d09c', // Mint green
  '#4c8a67', // Forest green
  '#3dcbbe', // Turquoise
  '#25608a', // Ocean blue
  '#75c8c6', // Pastel cyan
  '#fed7c8', // Soft peach
];

const BoxGeneratorTool = ({ withLid = false }) => {
  const [form, setForm] = useState({
    width: String(DEFAULT_BOX.width),
    height: String(DEFAULT_BOX.height),
    depth: String(DEFAULT_BOX.depth),
    thickness: String(DEFAULT_BOX.thickness),
    tab: String(DEFAULT_BOX.tab),
  });
  const [view, setView] = useState('3d');
  const [color, setColor] = useState(SWATCHES[0]); // Default natural wood
  const [explode, setExplode] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const box = useMemo(() => buildBox(form, withLid), [form, withLid]);
  const layout = useMemo(() => layoutPanels(box.panels), [box]);
  const polylines = useMemo(() => layoutPolylines(layout), [layout]);
  const { dims } = box;

  const baseName = withLid ? 'laser-cut-box-with-lid' : 'laser-cut-box';
  const stamp = `${dims.width}x${dims.height}x${dims.depth}-t${dims.thickness}mm`;

  const exportSvg = () =>
    downloadText(
      polylinesToSvg(polylines, layout.width, layout.height),
      `${baseName}-${stamp}.svg`,
      'image/svg+xml'
    );
  const exportDxf = () =>
    downloadText(polylinesToDxf(polylines, layout.height), `${baseName}-${stamp}.dxf`, 'application/dxf');

  const title = withLid ? 'Laser Cut Box Generator With Lid' : 'Laser Cut Box Generator';
  const subtitle = withLid
    ? 'Finger-jointed box with fitted lid. Tweak the dimensions, preview live in 3D, and download laser cut SVG or DXF.'
    : 'Finger-jointed open box. Tweak the dimensions, preview live in 3D, and download laser cut SVG or DXF.';

  const handleResetDefaults = () => {
    setForm({
      width: String(DEFAULT_BOX.width),
      height: String(DEFAULT_BOX.height),
      depth: String(DEFAULT_BOX.depth),
      thickness: String(DEFAULT_BOX.thickness),
      tab: String(DEFAULT_BOX.tab),
    });
    setExplode(0);
    setResetKey((k) => k + 1);
  };

  return (
    <ToolShell title={title} subtitle={subtitle} crumb={withLid ? 'Box Generator With Lid' : 'Box Generator'}>
      <div className="tool-layout">
        {/* SETTINGS PANEL (Desktop: Left column, Mobile: Second / Bottom) */}
        <aside className="tool-panel">
          <div className="tool-panel-header">
            <div className="tool-panel-title-group">
              <span className="tool-panel-icon">⚙️</span>
              <h2 className="tool-panel-title">Box Settings</h2>
            </div>
            <button
              type="button"
              className="tool-reset-link"
              onClick={handleResetDefaults}
              title="Reset all fields to defaults"
            >
              Reset
            </button>
          </div>

          {/* 3 Box Dimensions (W, H, D) in compact responsive grid */}
          <div className="tool-dimensions-section">
            <div className="tool-section-label">Dimensions (Outer)</div>
            <div className="tool-dimensions-grid">
              <NumberField id="bw" label="Width (W)" value={form.width} onChange={set('width')} min={20} />
              <NumberField id="bh" label="Height (H)" value={form.height} onChange={set('height')} min={20} />
              <NumberField id="bd" label="Depth (D)" value={form.depth} onChange={set('depth')} min={20} />
            </div>
          </div>

          {/* Material & Finger Joint Settings */}
          <div className="tool-params-section">
            <div className="tool-section-label">Material &amp; Finger Joints</div>
            <div className="tool-params-grid">
              <NumberField
                id="bt"
                label="Thickness"
                value={form.thickness}
                onChange={set('thickness')}
                min={0.5}
                max={20}
                step={0.1}
              />
              <NumberField id="btab" label="Tab Size" value={form.tab} onChange={set('tab')} min={5} />
            </div>

            <div className="tool-slider-box">
              <div className="tool-slider-info">
                <span>Tab Width Slider</span>
                <strong className="slider-live-val">{Math.round(parseFloat(form.tab) || 5)} mm</strong>
              </div>
              <input
                className="tool-range"
                type="range"
                min={5}
                max={60}
                value={Math.min(60, Math.max(5, parseFloat(form.tab) || 5))}
                onChange={(e) => set('tab')(e.target.value)}
                aria-label="Tab size slider"
              />
            </div>
          </div>

          {/* Metadata Badges */}
          <div className="tool-meta">
            <div className="tool-meta-card">
              <span className="meta-label">Units</span>
              <strong className="meta-val">mm</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Parts</span>
              <strong className="meta-val">{box.panels.length} panels</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Cut Sheet</span>
              <strong className="meta-val">{Math.ceil(layout.width)} × {Math.ceil(layout.height)} mm</strong>
            </div>
          </div>

          {/* Action Download Buttons */}
          <DownloadButtons onSvg={exportSvg} onDxf={exportDxf} />

          <p className="tool-hint">
            <span className="hint-icon">✓</span> Red lines indicate cut paths. 100% scale vector output ready for LightBurn, LaserGRBL, and CNC.
          </p>
        </aside>

        {/* 3D / 2D PREVIEW CARD (Desktop: Right column, Mobile: FIRST on top!) */}
        <section className="tool-preview-card">
          <div className="tool-tabs-bar">
            {/* View Mode Switcher */}
            <div className="tool-view-switch" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={view === '3d'}
                className={`tool-view-tab ${view === '3d' ? 'active' : ''}`}
                onClick={() => setView('3d')}
              >
                <span className="tab-icon">📦</span> 3D View
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === '2d'}
                className={`tool-view-tab ${view === '2d' ? 'active' : ''}`}
                onClick={() => setView('2d')}
              >
                <span className="tab-icon">📐</span> 2D Cut Layout
              </button>
            </div>

            {/* 3D Extra Controls: Explode & Reset */}
            {view === '3d' && (
              <div className="tool-tab-extras">
                <label className="tool-explode-control">
                  <span className="explode-text">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={explode}
                    onChange={(e) => setExplode(parseFloat(e.target.value))}
                    aria-label="Explode parts slider"
                  />
                  <span className="explode-val-badge">{Math.round(explode * 100)}%</span>
                </label>
                <button
                  type="button"
                  className="tool-reset-view-btn"
                  onClick={() => setResetKey((k) => k + 1)}
                  title="Reset 3D camera to default view"
                >
                  <span className="btn-icon">↺</span> Reset view
                </button>
              </div>
            )}
          </div>

          {/* Main Visual Stage */}
          <div className={`tool-stage ${view === '2d' ? 'tool-stage-2d' : ''}`}>
            {view === '3d' ? (
              <>
                <Box3DViewer box={box} color={color} explode={explode} resetKey={resetKey} />
                <div className="tool-stage-hint">
                  <span className="touch-icon">↔</span> Drag to rotate 360° · Pinch / Scroll to zoom
                </div>
              </>
            ) : (
              <svg
                className="tool-2d-svg"
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Flat cutting layout"
              >
                {polylines.map((pl) => {
                  const panel = layout.placed.find((q) => q.id === pl.id);
                  if (!panel) return null;
                  return (
                    <g key={pl.id}>
                      <path
                        d={pl.points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + ' Z'}
                        fill="#ffffff"
                        stroke="#e11d48"
                        strokeWidth={Math.max(1, Math.max(layout.width, layout.height) / 550)}
                        strokeLinejoin="round"
                      />
                      <text
                        x={panel.ox + panel.w / 2}
                        y={panel.oy + panel.h / 2}
                        fontSize={Math.max(12, Math.min(panel.w, panel.h) / 8)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#475569"
                        fontFamily="Poppins, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
                        fontWeight="600"
                        letterSpacing="0.3px"
                      >
                        {pl.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Material & Colour Finish Palette */}
          <div className="tool-swatches-wrapper">
            <div className="tool-swatches-header">
              <span className="swatches-title">Material Finish &amp; Color</span>
              <span className="swatches-count">Tap to preview</span>
            </div>
            <div className="tool-swatches-scroll" role="radiogroup" aria-label="Material colour (3D preview only)">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`Colour ${c}`}
                  className={`tool-swatch-chip ${color === c ? 'active' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                >
                  {color === c && <span className="swatch-check">✓</span>}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </ToolShell>
  );
};

export default BoxGeneratorTool;
