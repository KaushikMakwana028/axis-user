import React, { useMemo, useState } from 'react';
import ToolShell from './ToolShell';
import { NumberField, CheckField, DownloadButtons } from './ToolFields';
import { buildRuler, DEFAULT_RULER } from '../../tools/rulerGeometry';
import { polylinesToSvg, polylinesToDxf, downloadText } from '../../tools/exporters';

const RulerGeneratorTool = () => {
  const [width, setWidth] = useState(String(DEFAULT_RULER.width));
  const [height, setHeight] = useState(String(DEFAULT_RULER.height));
  const [mm, setMm] = useState(DEFAULT_RULER.mm);
  const [inch, setInch] = useState(DEFAULT_RULER.inch);

  const ruler = useMemo(() => buildRuler({ width, height, mm, inch }), [width, height, mm, inch]);
  const extra = { lines: ruler.lines, texts: ruler.texts, rect: { w: ruler.width, h: ruler.height } };
  const name = `laser-cut-ruler-${ruler.width}x${ruler.height}mm`;

  const exportSvg = () =>
    downloadText(polylinesToSvg([], ruler.width, ruler.height, extra), `${name}.svg`, 'image/svg+xml');
  const exportDxf = () =>
    downloadText(polylinesToDxf([], ruler.height, extra), `${name}.dxf`, 'application/dxf');

  const pad = Math.max(ruler.width, ruler.height) * 0.02;

  const handleResetDefaults = () => {
    setWidth(String(DEFAULT_RULER.width));
    setHeight(String(DEFAULT_RULER.height));
    setMm(DEFAULT_RULER.mm);
    setInch(DEFAULT_RULER.inch);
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

          <div className="tool-dimensions-section">
            <div className="tool-section-label">Dimensions</div>
            <div className="tool-params-grid">
              <NumberField id="rw" label="Total Length" value={width} onChange={setWidth} min={40} />
              <NumberField id="rh" label="Ruler Height" value={height} onChange={setHeight} min={15} />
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
              <strong className="meta-val">mm &amp; Inch</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Metric Scale</span>
              <strong className="meta-val">{Math.floor((ruler.width - 18) / 10)} cm</strong>
            </div>
            <div className="tool-meta-card">
              <span className="meta-label">Format</span>
              <strong className="meta-val">Engrave &amp; Cut</strong>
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
          </div>

          <div className="tool-stage tool-stage-light">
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
        </section>
      </div>
    </ToolShell>
  );
};

export default RulerGeneratorTool;
