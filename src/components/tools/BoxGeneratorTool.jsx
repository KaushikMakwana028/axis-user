import React, { useMemo, useState } from 'react';
import ToolShell from './ToolShell';
import Box3DViewer from './Box3DViewer';
import MaterialColorPicker, { MATERIAL_SWATCHES } from './MaterialColorPicker';
import {
  NumberField,
  DownloadButtons,
  UnitSwitcher,
  UNIT_OPTIONS,
  convertUnitString,
  toMm,
  fromMm,
  trimUnitNumber,
} from './ToolFields';
import { buildBox, layoutPanels, layoutPolylines, DEFAULT_BOX } from '../../tools/boxGeometry';
import { polylinesToSvg, polylinesToDxf, downloadText } from '../../tools/exporters';

const BoxGeneratorTool = ({ withLid = false }) => {
  const [unit, setUnit] = useState('mm');
  const [form, setForm] = useState({
    width: String(DEFAULT_BOX.width),
    height: String(DEFAULT_BOX.height),
    depth: String(DEFAULT_BOX.depth),
    thickness: String(DEFAULT_BOX.thickness),
    tab: String(DEFAULT_BOX.tab),
  });
  const [view, setView] = useState('3d');
  const [color, setColor] = useState(MATERIAL_SWATCHES[0].hex);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [explode, setExplode] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === unit) return;
    setForm((prev) => ({
      width: convertUnitString(prev.width, unit, nextUnit),
      height: convertUnitString(prev.height, unit, nextUnit),
      depth: convertUnitString(prev.depth, unit, nextUnit),
      thickness: convertUnitString(prev.thickness, unit, nextUnit),
      tab: convertUnitString(prev.tab, unit, nextUnit),
    }));
    setUnit(nextUnit);
  };

  const formInMm = useMemo(
    () => ({
      width: toMm(form.width, unit),
      height: toMm(form.height, unit),
      depth: toMm(form.depth, unit),
      thickness: toMm(form.thickness, unit),
      tab: toMm(form.tab, unit),
    }),
    [form, unit]
  );

  const box = useMemo(() => buildBox(formInMm, withLid), [formInMm, withLid]);
  const layout = useMemo(() => layoutPanels(box.panels), [box]);
  const polylines = useMemo(() => layoutPolylines(layout), [layout]);
  const { dims } = box;

  const unitMeta = UNIT_OPTIONS[unit] || UNIT_OPTIONS.mm;
  const dimStep = unitMeta.step;
  const thickStep = unitMeta.thicknessStep;
  const minDim = parseFloat(fromMm(20, unit));
  const minThick = parseFloat(fromMm(0.5, unit));
  const maxThick = parseFloat(fromMm(20, unit));
  const minTab = parseFloat(fromMm(5, unit));
  const maxTab = parseFloat(fromMm(60, unit));

  const baseName = withLid ? 'laser-cut-box-with-lid' : 'laser-cut-box';
  const stamp = `${fromMm(dims.width, unit)}x${fromMm(dims.height, unit)}x${fromMm(dims.depth, unit)}-t${fromMm(dims.thickness, unit)}${unit}`;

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
      width: fromMm(DEFAULT_BOX.width, unit),
      height: fromMm(DEFAULT_BOX.height, unit),
      depth: fromMm(DEFAULT_BOX.depth, unit),
      thickness: fromMm(DEFAULT_BOX.thickness, unit),
      tab: fromMm(DEFAULT_BOX.tab, unit),
    });
    setColor(MATERIAL_SWATCHES[0].hex);
    setPickerOpen(false);
    setExplode(0);
    setView('3d');
    setResetKey((k) => k + 1);
  };

  const tabDisplay = trimUnitNumber(
    Number.isFinite(parseFloat(form.tab)) ? parseFloat(form.tab) : minTab,
    unitMeta.decimals
  );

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

          <UnitSwitcher unit={unit} onChange={handleUnitChange} />

          {/* 3 Box Dimensions (W, H, D) in compact responsive grid */}
          <div className="tool-dimensions-section">
            <div className="tool-section-label">Dimensions (Outer)</div>
            <div className="tool-dimensions-grid">
              <NumberField id="bw" label="Width (W)" value={form.width} onChange={set('width')} unit={unit} min={minDim} step={dimStep} />
              <NumberField id="bh" label="Height (H)" value={form.height} onChange={set('height')} unit={unit} min={minDim} step={dimStep} />
              <NumberField id="bd" label="Depth (D)" value={form.depth} onChange={set('depth')} unit={unit} min={minDim} step={dimStep} />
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
                unit={unit}
                min={minThick}
                max={maxThick}
                step={thickStep}
              />
              <NumberField id="btab" label="Tab Size" value={form.tab} onChange={set('tab')} unit={unit} min={minTab} step={dimStep} />
            </div>

            <div className="tool-slider-box">
              <div className="tool-slider-info">
                <span>Tab Width Slider</span>
                <strong className="slider-live-val">{tabDisplay} {unit}</strong>
              </div>
              <input
                className="tool-range"
                type="range"
                min={minTab}
                max={maxTab}
                step={unit === 'mm' ? 1 : 0.05}
                value={Math.min(maxTab, Math.max(minTab, parseFloat(form.tab) || minTab))}
                onChange={(e) => set('tab')(e.target.value)}
                aria-label="Tab size slider"
              />
            </div>
          </div>

          {/* Metadata Badges */}
          <div className="tool-meta">
            <div className="tool-meta-card">
              <span className="meta-label">Units</span>
              <strong className="meta-val">{unit === 'in' ? 'inches' : unit}</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Parts</span>
              <strong className="meta-val">{box.panels.length} panels</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Cut Sheet</span>
              <strong className="meta-val">
                {unit === 'mm'
                  ? `${Math.ceil(layout.width)} × ${Math.ceil(layout.height)} mm`
                  : `${fromMm(layout.width, unit)} × ${fromMm(layout.height, unit)} ${unit}`}
              </strong>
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
          <MaterialColorPicker
            color={color}
            onChange={setColor}
            pickerOpen={pickerOpen}
            onTogglePicker={() => setPickerOpen((o) => !o)}
          />
        </section>
      </div>
    </ToolShell>
  );
};

export default BoxGeneratorTool;
