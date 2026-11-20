import React from 'react';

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
