import React, { useEffect, useMemo, useRef, useState } from 'react';
import ToolShell from './ToolShell';
import {
  NumberField,
  CheckField,
  DownloadButtons,
  UnitSwitcher,
  UNIT_OPTIONS,
  convertUnitString,
  toMm,
  fromMm,
} from './ToolFields';
import { buildRuler, DEFAULT_RULER } from '../../tools/rulerGeometry';
import { polylinesToSvg, polylinesToDxf, downloadText } from '../../tools/exporters';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 8;
const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

const RulerGeneratorTool = () => {
  const [unit, setUnit] = useState('mm');
  const [width, setWidth] = useState(String(DEFAULT_RULER.width));
  const [height, setHeight] = useState(String(DEFAULT_RULER.height));
  const [mm, setMm] = useState(DEFAULT_RULER.mm);
  const [inch, setInch] = useState(DEFAULT_RULER.inch);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });

  const stageRef = useRef(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null);

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === unit) return;
    setWidth((prev) => convertUnitString(prev, unit, nextUnit));
    setHeight((prev) => convertUnitString(prev, unit, nextUnit));
    setUnit(nextUnit);
  };

  const ruler = useMemo(
    () =>
      buildRuler({
        width: toMm(width, unit),
        height: toMm(height, unit),
        mm,
        inch,
      }),
    [width, height, mm, inch, unit]
  );

  const unitMeta = UNIT_OPTIONS[unit] || UNIT_OPTIONS.mm;
  const minW = parseFloat(fromMm(40, unit));
  const minH = parseFloat(fromMm(15, unit));

  const extra = { lines: ruler.lines, texts: ruler.texts, rect: { w: ruler.width, h: ruler.height } };
  const name = `laser-cut-ruler-${fromMm(ruler.width, unit)}x${fromMm(ruler.height, unit)}${unit}`;

  const exportSvg = () =>
    downloadText(polylinesToSvg([], ruler.width, ruler.height, extra), `${name}.svg`, 'image/svg+xml');
  const exportDxf = () =>
    downloadText(polylinesToDxf([], ruler.height, extra), `${name}.dxf`, 'application/dxf');

  const pad = Math.max(ruler.width, ruler.height) * 0.02;

  const resetZoom = () => setView({ zoom: 1, x: 0, y: 0 });

  const zoomBy = (factor) => {
    setView((prev) => {
      const nextZoom = clampZoom(prev.zoom * factor);
      const ratio = nextZoom / prev.zoom;
      return {
        zoom: nextZoom,
        x: prev.x * ratio,
        y: prev.y * ratio,
      };
    });
  };

  const handleResetDefaults = () => {
    setWidth(fromMm(DEFAULT_RULER.width, unit));
    setHeight(fromMm(DEFAULT_RULER.height, unit));
    setMm(DEFAULT_RULER.mm);
    setInch(DEFAULT_RULER.inch);
    resetZoom();
  };

  // Mouse wheel / trackpad pinch-zoom centered at cursor
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setView((prev) => {
        const nextZoom = clampZoom(prev.zoom * factor);
        const ratio = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          x: cx - (cx - prev.x) * ratio,
          y: cy - (cy - prev.y) * ratio,
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const startGestureFromPointers = () => {
    const pts = Array.from(pointersRef.current.values());
    const cur = viewRef.current;
    if (pts.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: pts[0].x,
        startY: pts[0].y,
        originX: cur.x,
        originY: cur.y,
      };
    } else if (pts.length >= 2 && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const mx = (pts[0].x + pts[1].x) / 2 - (rect.left + rect.width / 2);
      const my = (pts[0].y + pts[1].y) / 2 - (rect.top + rect.height / 2);
      gestureRef.current = {
        mode: 'pinch',
        d0: Math.max(10, Math.hypot(dx, dy)),
        mx0: mx,
        my0: my,
        startZoom: cur.zoom,
        originX: cur.x,
        originY: cur.y,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    startGestureFromPointers();
  };

  const handlePointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gestureRef.current;
    if (!g) return;

    const pts = Array.from(pointersRef.current.values());
    if (g.mode === 'pan' && pts.length === 1) {
      setView((prev) => ({
        ...prev,
        x: g.originX + (pts[0].x - g.startX),
        y: g.originY + (pts[0].y - g.startY),
      }));
    } else if (g.mode === 'pinch' && pts.length >= 2 && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const d1 = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const mx1 = (pts[0].x + pts[1].x) / 2 - (rect.left + rect.width / 2);
      const my1 = (pts[0].y + pts[1].y) / 2 - (rect.top + rect.height / 2);
      const nextZoom = clampZoom(g.startZoom * (d1 / g.d0));
      const ratio = nextZoom / g.startZoom;
      setView({
        zoom: nextZoom,
        x: mx1 - (g.mx0 - g.originX) * ratio,
        y: my1 - (g.my0 - g.originY) * ratio,
      });
    }
  };

  const handlePointerUpOrCancel = (e) => {
    pointersRef.current.delete(e.pointerId);
    startGestureFromPointers();
  };

  return (
    <ToolShell
      title="Laser Cut Ruler Generator"
      subtitle="Generate precision metric &amp; imperial rulers at any size and download cut-ready SVG or DXF for laser engraving and cutting."
      crumb="Ruler Generator"
    >
      <div className="tool-layout">
        {/* SETTINGS PANEL (Desktop: Left column, Mobile: Second / Bottom) */}
        <aside className="tool-panel">
          <div className="tool-panel-header">
            <div className="tool-panel-title-group">
              <span className="tool-panel-icon">📏</span>
              <h2 className="tool-panel-title">Ruler Settings</h2>
            </div>
            <button
              type="button"
              className="tool-reset-link"
              onClick={handleResetDefaults}
              title="Reset fields to defaults"
            >
              Reset
            </button>
          </div>

          <UnitSwitcher unit={unit} onChange={handleUnitChange} />

          <div className="tool-dimensions-section">
            <div className="tool-section-label">Dimensions</div>
            <div className="tool-params-grid">
              <NumberField
                id="rw"
                label="Total Length"
                value={width}
                onChange={setWidth}
                unit={unit}
                min={minW}
                step={unitMeta.step}
              />
              <NumberField
                id="rh"
                label="Ruler Height"
                value={height}
                onChange={setHeight}
                unit={unit}
                min={minH}
                step={unitMeta.step}
              />
            </div>
          </div>

          <div className="tool-params-section">
            <div className="tool-section-label">Scale &amp; Tick Units</div>
            <div className="tool-checks-grid">
              <CheckField id="rmm" label="Millimetre (mm) Ticks" checked={mm} onChange={setMm} />
              <CheckField id="rin" label="Inch (Imperial) Scale" checked={inch} onChange={setInch} />
            </div>
          </div>

          <div className="tool-meta">
            <div className="tool-meta-card">
              <span className="meta-label">Units</span>
              <strong className="meta-val">{unit === 'in' ? 'inches' : unit}</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Metric Scale</span>
              <strong className="meta-val">{Math.floor((ruler.width - 18) / 10)} cm</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Size</span>
              <strong className="meta-val">
                {fromMm(ruler.width, unit)} × {fromMm(ruler.height, unit)} {unit}
              </strong>
            </div>
          </div>

          <DownloadButtons onSvg={exportSvg} onDxf={exportDxf} />

          <p className="tool-hint">
            <span className="hint-icon">✓</span> Red outer border is the cut path. Black interior lines and numbers are calibrated engraving vectors.
          </p>
        </aside>

        {/* PREVIEW CARD (Desktop: Right column, Mobile: FIRST on top!) */}
        <section className="tool-preview-card">
          <div className="tool-tabs-bar">
            <div className="tool-view-switch">
              <span className="tool-view-tab active">
                <span className="tab-icon">📏</span> Live Laser Cut &amp; Engrave Layout
              </span>
            </div>

            <div className="tool-tab-extras ruler-zoom-controls">
              <div className="ruler-zoom-group" role="group" aria-label="Zoom controls">
                <button
                  type="button"
                  className="ruler-zoom-btn"
                  onClick={() => zoomBy(1 / 1.25)}
                  disabled={view.zoom <= MIN_ZOOM + 0.01}
                  aria-label="Zoom out"
                  title="Zoom out"
                >
                  −
                </button>
                <span className="ruler-zoom-badge">{Math.round(view.zoom * 100)}%</span>
                <button
                  type="button"
                  className="ruler-zoom-btn"
                  onClick={() => zoomBy(1.25)}
                  disabled={view.zoom >= MAX_ZOOM - 0.01}
                  aria-label="Zoom in"
                  title="Zoom in"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="tool-reset-view-btn"
                onClick={resetZoom}
                title="Reset zoom and position"
              >
                <span className="btn-icon">↺</span> Reset
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            className="tool-stage tool-stage-light ruler-pan-viewport"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onDoubleClick={resetZoom}
          >
            <div
              className="ruler-zoom-layer"
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
              }}
            >
              <svg
                className="tool-2d-svg"
                viewBox={`${-pad} ${-pad} ${ruler.width + pad * 2} ${ruler.height + pad * 2}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Ruler preview"
              >
                <rect
                  x="0"
                  y="0"
                  width={ruler.width}
                  height={ruler.height}
                  fill="#ffffff"
                  stroke="#e11d48"
                  strokeWidth={Math.max(0.6, ruler.width / 650)}
                  rx="2"
                />
                {ruler.lines.map((l, i) => (
                  <line
                    key={i}
                    x1={l.x1}
                    y1={l.y1}
                    x2={l.x2}
                    y2={l.y2}
                    stroke="#0f172a"
                    strokeWidth={Math.max(0.4, ruler.width / 850)}
                  />
                ))}
                {ruler.texts.map((t, i) => (
                  <text
                    key={i}
                    x={t.x}
                    y={t.y}
                    fontSize={t.size}
                    textAnchor={t.anchor}
                    fontWeight="700"
                    fontFamily="Poppins, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
                    fill="#0f172a"
                  >
                    {t.text}
                  </text>
                ))}
              </svg>
            </div>
            <div className="tool-stage-hint">
              <span className="touch-icon">🔍</span> Pinch / Scroll to zoom · Drag to pan
            </div>
          </div>
        </section>
      </div>
    </ToolShell>
  );
};

export default RulerGeneratorTool;
