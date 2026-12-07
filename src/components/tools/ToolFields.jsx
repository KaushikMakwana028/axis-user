import React from 'react';

export const UNIT_OPTIONS = {
  mm: { key: 'mm', label: 'mm', title: 'Millimeters', toMm: 1, decimals: 1, step: 1, thicknessStep: 0.1 },
  cm: { key: 'cm', label: 'cm', title: 'Centimeters', toMm: 10, decimals: 2, step: 0.1, thicknessStep: 0.05 },
  in: { key: 'in', label: 'in', title: 'Inches', toMm: 25.4, decimals: 2, step: 0.1, thicknessStep: 0.01 },
};

export const trimUnitNumber = (num, decimals = 2) => {
  if (!Number.isFinite(num)) return '';
  return String(parseFloat(num.toFixed(decimals)));
};

export const toMm = (val, unit = 'mm') => {
  const n = parseFloat(val);
  const factor = (UNIT_OPTIONS[unit] || UNIT_OPTIONS.mm).toMm;
  return Number.isFinite(n) ? n * factor : NaN;
};

export const fromMm = (mmVal, unit = 'mm') => {
  const meta = UNIT_OPTIONS[unit] || UNIT_OPTIONS.mm;
  return trimUnitNumber(mmVal / meta.toMm, meta.decimals);
};

export const convertUnitString = (val, fromUnit, toUnit) => {
  if (fromUnit === toUnit) return val;
  const mm = toMm(val, fromUnit);
  if (!Number.isFinite(mm)) return val;
  return fromMm(mm, toUnit);
};

export const UnitSwitcher = ({ unit, onChange }) => (
  <div className="tool-unit-section">
    <span className="tool-unit-label">Units</span>
    <div className="tool-unit-switch" role="group" aria-label="Measurement unit">
      {Object.values(UNIT_OPTIONS).map((u) => (
        <button
          key={u.key}
          type="button"
          className={`tool-unit-btn ${unit === u.key ? 'active' : ''}`}
          onClick={() => onChange(u.key)}
          aria-pressed={unit === u.key}
          title={u.title}
        >
          {u.label === 'in' ? 'inches' : u.label}
        </button>
      ))}
    </div>
  </div>
);

export const NumberField = ({ id, label, value, onChange, unit = 'mm', min, max, step = 1 }) => (
  <div className="tool-field">
    <label htmlFor={id} className="tool-field-label">
      {label}
    </label>
    <div className="tool-input-wrap">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value)}
        className="tool-number-input"
      />
      {unit && <span className="tool-input-unit">{unit}</span>}
    </div>
  </div>
);

export const CheckField = ({ id, label, checked, onChange }) => (
  <label className={`tool-check ${checked ? 'checked' : ''}`} htmlFor={id}>
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="tool-check-box" aria-hidden="true" />
    <span className="tool-check-text">{label}</span>
  </label>
);

export const DownloadButtons = ({ onSvg, onDxf }) => (
  <div className="tool-download-row">
    <button type="button" className="tool-download-btn tool-download-svg" onClick={onSvg}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      <span className="btn-text">Download SVG</span>
      <span className="download-badge">Vector</span>
    </button>
    <button type="button" className="tool-download-btn tool-download-dxf" onClick={onDxf}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      <span className="btn-text">Download DXF</span>
      <span className="download-badge">CAD / CNC</span>
    </button>
  </div>
);
