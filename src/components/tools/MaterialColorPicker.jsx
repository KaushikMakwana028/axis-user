import React, { useEffect, useRef, useState } from 'react';

export const MATERIAL_SWATCHES = [
  { hex: '#d6ccb1', label: 'Natural Birch' },
  { hex: '#c5833f', label: 'Warm Cherry' },
  { hex: '#7c6862', label: 'Dark Walnut' },
  { hex: '#f8d5c4', label: 'Light Maple' },
  { hex: '#eff2f2', label: 'Frosted White' },
  { hex: '#131417', label: 'Matte Black' },
  { hex: '#25608a', label: 'Ocean Blue' },
  { hex: '#cb304a', label: 'Crimson' },
];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const normalizeHex = (val) => {
  const raw = String(val || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return (
      '#' +
      raw
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return '#' + raw.toLowerCase();
  }
  return null;
};

const hexToHsv = (hex) => {
  const norm = normalizeHex(hex) || '#d6ccb1';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
};

const hsvToHex = (h, s, v) => {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const vv = clamp(v, 0, 100) / 100;
  const c = vv * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vv - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

const MaterialColorPicker = ({ color, onChange, pickerOpen, onTogglePicker }) => {
  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const [hexInput, setHexInput] = useState(color);
  const svBoxRef = useRef(null);
  const draggingRef = useRef(false);

  const isPreset = MATERIAL_SWATCHES.some((sw) => sw.hex.toLowerCase() === color.toLowerCase());
  const selectedPreset = MATERIAL_SWATCHES.find((sw) => sw.hex.toLowerCase() === color.toLowerCase());

  // Sync internal HSV & hex input when color changes externally (e.g., preset click or Reset)
  useEffect(() => {
    setHexInput(color);
    const currentFromHsv = hsvToHex(hsv.h, hsv.s, hsv.v);
    if (currentFromHsv.toLowerCase() !== color.toLowerCase()) {
      setHsv(hexToHsv(color));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color]);

  const updateSvFromPointer = (clientX, clientY) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
    const nextHsv = { h: hsv.h, s, v };
    setHsv(nextHsv);
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    setHexInput(nextHex);
    onChange(nextHex);
  };

  const handleSvPointerDown = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e) => {
    if (!draggingRef.current) return;
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerUp = () => {
    draggingRef.current = false;
  };

  const handleHueChange = (e) => {
    const h = parseFloat(e.target.value);
    const nextHsv = { ...hsv, h };
    setHsv(nextHsv);
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    setHexInput(nextHex);
    onChange(nextHex);
  };

  const handleHexInputChange = (e) => {
    const raw = e.target.value;
    setHexInput(raw);
    const valid = normalizeHex(raw);
    if (valid) {
      setHsv(hexToHsv(valid));
      onChange(valid);
    }
  };

  const pureHueColor = `hsl(${Math.round(hsv.h)}, 100%, 50%)`;

  return (
    <div className="tool-swatches-wrapper">
      <div className="tool-swatches-header">
        <span className="swatches-title">
          Material Finish &amp; Color
          {selectedPreset ? (
            <span className="swatch-active-name"> · {selectedPreset.label}</span>
          ) : (
            <span className="swatch-active-name"> · Custom ({color.toUpperCase()})</span>
          )}
        </span>
        <span className="swatches-count">Tap or pick custom</span>
      </div>

      <div className="tool-swatches-row" role="radiogroup" aria-label="Material colour (3D preview only)">
        {MATERIAL_SWATCHES.map((sw) => {
          const active = color.toLowerCase() === sw.hex.toLowerCase();
          const isLight = sw.hex.toLowerCase() === '#eff2f2' || sw.hex.toLowerCase() === '#f8d5c4' || sw.hex.toLowerCase() === '#d6ccb1';
          return (
            <button
              key={sw.hex}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={sw.label}
              title={sw.label}
              className={`tool-swatch-chip ${active ? 'active' : ''}`}
              style={{ backgroundColor: sw.hex }}
              onClick={() => onChange(sw.hex)}
            >
              {active && (
                <span className={`swatch-check ${isLight ? 'dark-check' : ''}`}>✓</span>
              )}
            </button>
          );
        })}

        {/* Multi-color custom picker trigger */}
        <button
          type="button"
          className={`tool-swatch-chip tool-swatch-custom ${!isPreset || pickerOpen ? 'active' : ''}`}
          onClick={onTogglePicker}
          aria-expanded={pickerOpen}
          aria-label="Custom multi-color picker"
          title="Pick any custom color"
        >
          <span
            className="custom-swatch-inner"
            style={!isPreset ? { backgroundColor: color } : undefined}
          >
            {!isPreset ? '✓' : '+'}
          </span>
        </button>
      </div>

      {pickerOpen && (
        <div className="tool-color-picker-popover" role="dialog" aria-label="Custom color picker">
          <div
            ref={svBoxRef}
            className="cp-sv-area"
            style={{ backgroundColor: pureHueColor }}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            onPointerUp={handleSvPointerUp}
            onPointerCancel={handleSvPointerUp}
          >
            <div className="cp-sv-white" />
            <div className="cp-sv-black" />
            <div
              className="cp-sv-thumb"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: color,
              }}
            />
          </div>

          <div className="cp-controls-row">
            <span className="cp-preview-dot" style={{ backgroundColor: color }} />
            <div className="cp-hue-wrap">
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={Math.round(hsv.h)}
                onChange={handleHueChange}
                className="cp-hue-slider"
                aria-label="Hue"
              />
            </div>
          </div>

          <div className="cp-footer-row">
            <label className="cp-hex-label">
              <span>HEX</span>
              <input
                type="text"
                value={hexInput}
                onChange={handleHexInputChange}
                maxLength={7}
                spellCheck={false}
                className="cp-hex-input"
                aria-label="Hex color code"
              />
            </label>
            <button type="button" className="cp-done-btn" onClick={onTogglePicker}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialColorPicker;
