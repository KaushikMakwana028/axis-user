import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import ImageTracer from 'imagetracerjs';
import Header from '../components/Header';
import Footer from '../components/Footer';
import {
  PRICING_CONFIG,
  formatInr,
  formatPerImage,
} from '../config/pricing';
import { polylinesToDxf, downloadText } from '../tools/exporters';
import '../styles/photoCad.css';

const PUBLIC_ASSET = (file) => `${process.env.PUBLIC_URL || ''}/photocad/${file}`;

const SITE_CONFIG = {
  brandName: 'AXIS',
  email: 'support@axisvectors.com',
};

const UNIT_FACTOR_MM = { mm: 1, cm: 10, in: 25.4 };

const HERO_SAMPLES = [
  {
    id: 'golden-retriever',
    label: 'Golden Retriever with Owner',
    thumb: PUBLIC_ASSET('golden-retriever-owner-de10-original-thumb.webp'),
    src: PUBLIC_ASSET('golden-retriever-owner-de10-original-thumb.webp'),
  },
  {
    id: 'infill-house',
    label: 'Contemporary Urban Infill House Facade',
    thumb: PUBLIC_ASSET('contemporary-urban-infill-house-d81c-original-thumb.webp'),
    src: PUBLIC_ASSET('contemporary-urban-infill-house-d81c-original-thumb.webp'),
  },
  {
    id: 'fiat-spider',
    label: 'Fiat 124 Spider Classic Convertible',
    thumb: PUBLIC_ASSET('fiat-124-spider-convertible-14a5-original-thumb.webp'),
    src: PUBLIC_ASSET('fiat-124-spider-convertible-14a5-original-thumb.webp'),
  },
];

const COMPATIBLE_TOOLS = [
  { name: 'Fusion 360', svg: PUBLIC_ASSET('fusion360.svg'), showLabel: true },
  { name: 'Illustrator', svg: PUBLIC_ASSET('illustrator.svg'), showLabel: true },
  { name: 'AutoCAD', svg: PUBLIC_ASSET('autocad.svg'), showLabel: false, tall: true },
  { name: 'Rhino', svg: PUBLIC_ASSET('rhinoceros.svg'), showLabel: true },
  { name: 'SketchUp', svg: PUBLIC_ASSET('sketchup.svg'), showLabel: true },
  { name: 'CorelDRAW', svg: PUBLIC_ASSET('coreldraw.svg'), showLabel: true },
  { name: 'LightBurn', svg: PUBLIC_ASSET('lightburn.svg'), showLabel: true },
  { name: 'Inkscape', svg: PUBLIC_ASSET('inkscape.svg'), showLabel: true },
  { name: 'Cricut', svg: PUBLIC_ASSET('cricut.svg'), showLabel: true },
  { name: 'Glowforge', svg: PUBLIC_ASSET('glowforge.svg'), showLabel: false, tall: true },
];

const SHOWCASE_ROWS = [
  {
    id: 'architecture',
    aspect: '1.5 / 1',
    maxWidth: '680px',
    beforeImg: PUBLIC_ASSET('modern-office-atrium-interior-4b42-original.webp'),
    afterImg: PUBLIC_ASSET('modern-office-atrium-interior-4b42-vector.webp'),
    alt: 'Modern Office Building Atrium Interior',
    copy: 'From a building photo to CAD-ready linework — facades, interiors and plans.',
    ctaLabel: 'for Architecture',
  },
  {
    id: 'industrial-design',
    aspect: '1 / 1',
    maxWidth: '520px',
    beforeImg: PUBLIC_ASSET('sony-mirrorless-camera-b65f-original.webp'),
    afterImg: PUBLIC_ASSET('sony-mirrorless-camera-b65f-vector.webp'),
    alt: 'Sony Mirrorless Camera',
    copy: 'Turn product shots into clean vectors for spec sheets, packaging and CAD reference.',
    ctaLabel: 'for Industrial Design',
  },
  {
    id: 'patents',
    aspect: '1 / 1',
    maxWidth: '520px',
    beforeImg: PUBLIC_ASSET('massage-gun-exploded-view-bbdb-original.webp'),
    afterImg: PUBLIC_ASSET('massage-gun-exploded-view-bbdb-vector.webp'),
    alt: 'Massage Gun Exploded View',
    copy: 'Exploded views, cutaways and figured drawings for patent filings and design rights — processed confidentially.',
    ctaLabel: 'for Patents and Design Rights',
    isPatent: true,
  },
  {
    id: 'fashion',
    aspect: '0.78534 / 1',
    maxWidth: '460px',
    beforeImg: PUBLIC_ASSET('oversized-hooded-jacket-fashion-28a5-original.webp'),
    afterImg: PUBLIC_ASSET('oversized-hooded-jacket-fashion-28a5-vector.webp'),
    alt: 'Oversized Hooded Jacket Fashion',
    copy: 'Runway shots and product photos become flat sketches for tech packs and decks.',
    ctaLabel: 'for Fashion Design',
  },
  {
    id: 'fabrication',
    aspect: '0.75 / 1',
    maxWidth: '440px',
    beforeImg: PUBLIC_ASSET('arctic-animals-puzzle-9822-original.webp'),
    afterImg: PUBLIC_ASSET('arctic-animals-puzzle-9822-vector.webp'),
    alt: 'Arctic Animals Wooden Puzzle',
    copy: 'From a project photo to a vector — ready for laser cutting, CNC or CAM.',
    ctaLabel: 'for Digital Fabrication',
  },
  {
    id: 'artifacts',
    aspect: '0.92219 / 1',
    maxWidth: '500px',
    beforeImg: PUBLIC_ASSET('mesoamerican-ceramic-deity-figure-ec13-original.webp'),
    afterImg: PUBLIC_ASSET('mesoamerican-ceramic-deity-figure-ec13-vector.webp'),
    alt: 'Mesoamerican Ceramic Deity Figure',
    copy: 'Publication-ready line drawings of artifacts, reliefs and decorative arts.',
    ctaLabel: 'for Cultural Artifacts',
    flipX: true,
  },
  {
    id: 'illustration',
    aspect: '1 / 1',
    maxWidth: '520px',
    beforeImg: PUBLIC_ASSET('curly-hair-beard-man-profile-08e7-original.webp'),
    afterImg: PUBLIC_ASSET('curly-hair-beard-man-profile-08e7-vector.webp'),
    alt: 'Curly Haired Bearded Man Portrait',
    copy: 'Portraits, scenes and crowds — every photo as clean vector line art.',
    ctaLabel: 'for Illustration',
    flipX: true,
  },
];

const TESTIMONIALS = [
  {
    initials: 'SM',
    avatarTone: 'amber',
    quote:
      '“I cut three patterns last weekend. It was amazing to see my sketches transformed into vector drawings I could edit and finalise for manufacture. Thank you to the team at AXIS for answering all my questions!”',
    name: 'Susanne McQueen',
    role: 'Fashion Designer · Cambridge, UK',
  },
  {
    initials: 'DH',
    avatarTone: 'orange',
    quote:
      '“We use AXIS PhotoCAD for as-found facade surveys. Line work imports into AutoCAD on the right scale and I clean it up like any other reference drawing. Saves us at least an hour per elevation we produce.”',
    name: 'David Hall',
    role: 'Architect · London, UK',
  },
  {
    initials: 'EO',
    avatarTone: 'rose',
    quote:
      '“I sell custom dog silhouettes on Etsy. Production used to mean 30+ minutes of pen-tool work per order — now it is just the time it takes me to upload a photo. My listings doubled.”',
    name: "Emily O'Rourke",
    role: 'Etsy seller · Austin, TX',
  },
];

const GALLERY_ITEMS = [
  {
    id: 'tennis',
    title: 'Jannik Sinner Tennis Action Composite',
    vectorImg: PUBLIC_ASSET('jannik-sinner-tennis-composite-3bca-vector.webp'),
    photoImg: PUBLIC_ASSET('jannik-sinner-tennis-composite-3bca-original-thumb.webp'),
  },
  {
    id: 'stacked-house',
    title: 'Red Stacked House Tokyo Facade',
    vectorImg: PUBLIC_ASSET('stacked-house-tokyo-facade-3090-vector.webp'),
    photoImg: PUBLIC_ASSET('stacked-house-tokyo-facade-3090-original-thumb.webp'),
  },
  {
    id: 'sneaker',
    title: 'Vetements x Reebok Instapump Fury',
    vectorImg: PUBLIC_ASSET('vetements-reebok-instapump-fury-9ebd-vector.webp'),
    photoImg: PUBLIC_ASSET('vetements-reebok-instapump-fury-9ebd-original-thumb.webp'),
  },
  {
    id: 'biodiversity',
    title: 'Biodiversity Species Diagram',
    vectorImg: PUBLIC_ASSET('biodiversity-species-diagram-df56-vector.webp'),
    photoImg: PUBLIC_ASSET('biodiversity-species-diagram-df56-original-thumb.webp'),
  },
  {
    id: 'amsterdam',
    title: 'Amsterdam City Map Netherlands',
    vectorImg: PUBLIC_ASSET('amsterdam-city-map-5e30-vector.webp'),
    photoImg: PUBLIC_ASSET('amsterdam-city-map-5e30-original-thumb.webp'),
  },
  {
    id: 'anatomy',
    title: 'Human Head Sagittal Section Anatomy',
    vectorImg: PUBLIC_ASSET('human-head-sagittal-section-16af-vector.webp'),
    photoImg: PUBLIC_ASSET('human-head-sagittal-section-16af-original-thumb.webp'),
  },
  {
    id: 'calligraphy',
    title: 'Decorative Calligraphy Letterforms Grid',
    vectorImg: PUBLIC_ASSET('calligraphy-letterforms-grid-ab30-vector.webp'),
    photoImg: PUBLIC_ASSET('calligraphy-letterforms-grid-ab30-original-thumb.webp'),
  },
  {
    id: 'lamps',
    title: 'Retro Table Lamp Collection',
    vectorImg: PUBLIC_ASSET('retro-table-lamp-collection-4589-vector.webp'),
    photoImg: PUBLIC_ASSET('retro-table-lamp-collection-4589-original-thumb.webp'),
  },
];

const FAQ_ITEMS = [
  {
    q: 'What file formats can I download?',
    a: 'You can instantly download clean, scalable SVG and AutoCAD R12 DXF vector files right from your browser—and paid workspace plans also support DWG and print-ready PDF sheets.',
  },
  {
    q: 'What machines and software are the files compatible with?',
    a: 'Exported DXF and SVG files are compatible with Fusion 360, AutoCAD, LightBurn, LaserGRBL, Rhino, SketchUp, CorelDRAW, Adobe Illustrator, Inkscape, Cricut Design Space, and Glowforge.',
  },
  {
    q: 'How is this different from auto-tracing tools?',
    a: 'Instead of muddy color blobs, our edge-tuned ImageTracer pipeline extracts crisp structural outlines—separating facade details, contours, and mechanical geometry into clean CAD vector linework.',
  },
  {
    q: 'Can I set the real size and add dimensions?',
    a: 'Yes. Enter your target output width below the preview and switch units between mm, cm, and inches anytime—your SVG viewport and DXF coordinates export at that exact physical scale.',
  },
  {
    q: 'Will I get the same result if I convert the same photo twice?',
    a: 'Yes. Client-side ImageTracer tracing runs deterministically in your browser, so identical image and Detail settings always produce identical vector paths.',
  },
  {
    q: "What if my image is rejected or doesn't convert well?",
    a: 'In the instant browser workbench, adjust the Detail slider (20%–95%) live before downloading SVG or DXF. On paid plans, any failed job is refunded automatically.',
  },
  {
    q: 'Can I use the files commercially?',
    a: 'Yes. Every vector file you trace from your photos is yours to use commercially—whether for client CAD drawings, Etsy laser-cut items, signs, or CNC fabrication.',
  },
  {
    q: 'Do I need an account to try it?',
    a: 'No signup or card is required to test the live photo-to-CAD converter right on this page. Upload any photo or click a sample below to preview and download SVG or DXF immediately.',
  },
  {
    q: 'Is team and volume billing available?',
    a: 'Yes. Choose from Pay-as-you-go credit packs that never expire, Monthly or Yearly Hobby/Pro subscriptions, or reach out for custom volume and confidential Stealth workflows.',
  },
];

// Sobel luminance edge detection bitmap for clean CAD Line Art ImageTracer tracing
function buildEdgeImageData(srcData, detail) {
  const { width, height, data } = srcData;
  const lum = new Float32Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    lum[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  const out = new ImageData(width, height);
  const threshold = Math.max(18, 92 - detail * 0.72);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const idx = y * width + x;
      const gx =
        -lum[idx - width - 1] +
        lum[idx - width + 1] -
        2 * lum[idx - 1] +
        2 * lum[idx + 1] -
        lum[idx + width - 1] +
        lum[idx + width + 1];
      const gy =
        -lum[idx - width - 1] -
        2 * lum[idx - width] -
        lum[idx - width + 1] +
        lum[idx + width - 1] +
        2 * lum[idx + width] +
        lum[idx + width + 1];
      const mag = Math.sqrt(gx * gx + gy * gy);
      const isEdge = mag > threshold;
      const val = isEdge ? 15 : 255;
      const outIdx = idx * 4;
      out.data[outIdx] = val;
      out.data[outIdx + 1] = isEdge ? 23 : 255;
      out.data[outIdx + 2] = isEdge ? 42 : 255;
      out.data[outIdx + 3] = 255;
    }
  }
  return out;
}

function buildVectorOutputs(tracedata, mode, targetWidthMm) {
  const srcW = tracedata.width;
  const srcH = tracedata.height;
  const scaleToMm = targetWidthMm / Math.max(1, srcW);
  const outW = targetWidthMm;
  const outH = srcH * scaleToMm;

  const svgPaths = [];
  const dxfPolylines = [];

  tracedata.layers.forEach((layer, lIdx) => {
    const color = tracedata.palette[lIdx] || { r: 15, g: 23, b: 42 };
    if (mode === 'cad' && color.r > 200 && color.g > 200 && color.b > 200) {
      return;
    }

    layer.forEach((smp, pIdx) => {
      if (smp.isholepath || !smp.segments || smp.segments.length === 0) return;
      const dParts = [];
      const polyPts = [];

      smp.segments.forEach((seg, sIdx) => {
        if (sIdx === 0) {
          dParts.push(`M ${seg.x1.toFixed(2)} ${seg.y1.toFixed(2)}`);
          polyPts.push([seg.x1 * scaleToMm, seg.y1 * scaleToMm]);
        }

        if (Object.prototype.hasOwnProperty.call(seg, 'x3')) {
          dParts.push(
            `Q ${seg.x2.toFixed(2)} ${seg.y2.toFixed(2)} ${seg.x3.toFixed(2)} ${seg.y3.toFixed(2)}`
          );
          for (let step = 1; step <= 4; step += 1) {
            const t = step / 4;
            const mt = 1 - t;
            const px = mt * mt * seg.x1 + 2 * mt * t * seg.x2 + t * t * seg.x3;
            const py = mt * mt * seg.y1 + 2 * mt * t * seg.y2 + t * t * seg.y3;
            polyPts.push([px * scaleToMm, py * scaleToMm]);
          }
        } else {
          dParts.push(`L ${seg.x2.toFixed(2)} ${seg.y2.toFixed(2)}`);
          polyPts.push([seg.x2 * scaleToMm, seg.y2 * scaleToMm]);
        }
      });

      dParts.push('Z');
      const dStr = dParts.join(' ');

      if (mode === 'cad') {
        svgPaths.push(
          `<path d="${dStr}" fill="#0f172a" stroke="#0f172a" stroke-width="0.6" stroke-linejoin="round" />`
        );
      } else {
        const fill = `rgb(${color.r},${color.g},${color.b})`;
        svgPaths.push(
          `<path d="${dStr}" fill="${fill}" stroke="${fill}" stroke-width="0.6" stroke-linejoin="round" />`
        );
      }

      if (polyPts.length >= 2) {
        dxfPolylines.push({ id: `layer-${lIdx}-${pIdx}`, points: polyPts });
      }
    });
  });

  const previewSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${srcW} ${srcH}" preserveAspectRatio="xMidYMid meet">${svgPaths.join('')}</svg>`;
  const exportSvg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${outW.toFixed(2)}mm" height="${outH.toFixed(2)}mm" viewBox="0 0 ${srcW} ${srcH}">\n${svgPaths.join('\n')}\n</svg>\n`;

  return {
    previewSvg,
    exportSvg,
    dxfPolylines,
    outW,
    outH,
    pathCount: dxfPolylines.length,
  };
}

function traceImageUrlWithEngine(src, mode = 'cad', detailLevel = 65, targetWidthMm = 200) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxSide = 560;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(20, Math.round(img.width * scale));
        const h = Math.max(20, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const rawData = ctx.getImageData(0, 0, w, h);
        const ltres = detailLevel >= 75 ? 0.5 : detailLevel >= 45 ? 1 : 2;
        const qtres = ltres;
        const pathomit = detailLevel >= 75 ? 4 : detailLevel >= 45 ? 8 : 16;

        let tracedata;
        if (mode === 'cad') {
          const edgeImg = buildEdgeImageData(rawData, detailLevel);
          tracedata = ImageTracer.imagedataToTracedata(edgeImg, {
            colorsampling: 0,
            numberofcolors: 2,
            pal: [
              { r: 15, g: 23, b: 42, a: 255 },
              { r: 255, g: 255, b: 255, a: 255 },
            ],
            ltres,
            qtres,
            pathomit,
            rightangleenhance: true,
            blurradius: 0,
          });
        } else {
          const colorCount = detailLevel >= 75 ? 16 : detailLevel >= 45 ? 10 : 6;
          tracedata = ImageTracer.imagedataToTracedata(rawData, {
            colorsampling: 2,
            numberofcolors: colorCount,
            ltres,
            qtres,
            pathomit,
            rightangleenhance: true,
            blurradius: 0,
          });
        }

        resolve(buildVectorOutputs(tracedata, mode, targetWidthMm));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

// Shared Before/After comparison slider for Hero (live SVG + image), 7 Showcases, and Try-Before-You-Buy
function CompareSlider({
  beforeImg,
  afterImg = null,
  afterSvg = null,
  alt,
  aspectRatio = '4 / 3',
  initialSplit = 50,
  isLoading = false,
  isPatent = false,
  flipX = false,
  className = '',
  value: controlledValue,
  onChange: onControlledChange,
}) {
  const [internalSplit, setInternalSplit] = useState(initialSplit);
  const split = controlledValue !== undefined ? controlledValue : internalSplit;
  const setSplit = (val) => {
    if (onControlledChange) onControlledChange(val);
    else setInternalSplit(val);
  };

  return (
    <div
      className={`pc-compare-card ${className}`}
      style={{ aspectRatio }}
      aria-label={`Before and after comparison for ${alt}`}
    >
      {/* Left / Background: Original Photo */}
      <div className="pc-compare-layer pc-compare-before">
        {beforeImg && (
          <img
            src={beforeImg}
            alt={alt}
            className={flipX ? 'pc-flip-x' : ''}
            draggable={false}
          />
        )}
      </div>

      {/* Right Clipped Layer (matches photocad.ai inset clip from split% to right edge) */}
      <div
        className="pc-compare-layer pc-compare-after"
        style={{ clipPath: `inset(-1px 0px -1px ${split}%)` }}
      >
        {afterSvg ? (
          <div className="pc-compare-after-svg" dangerouslySetInnerHTML={{ __html: afterSvg }} />
        ) : (
          afterImg && (
            <img
              src={afterImg}
              alt={`${alt} vector line drawing`}
              className={flipX ? 'pc-flip-x' : ''}
              draggable={false}
            />
          )
        )}

        {isPatent && (
          <>
            <svg
              className="pc-patent-leaders"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line x1="65" y1="11" x2="65" y2="27" stroke="#1a1a1a" strokeWidth="0.22" />
              <line x1="88.98" y1="8.22" x2="81" y2="17" stroke="#1a1a1a" strokeWidth="0.22" />
              <line x1="32.4" y1="63.2" x2="50" y2="50" stroke="#1a1a1a" strokeWidth="0.22" />
              <line x1="89.68" y1="76.09" x2="75" y2="64" stroke="#1a1a1a" strokeWidth="0.22" />
            </svg>
            <div className="pc-patent-callouts" aria-hidden="true">
              <span className="pc-patent-callout" style={{ left: '65%', top: '8%' }}>
                302
              </span>
              <span className="pc-patent-callout" style={{ left: '91%', top: '6%' }}>
                304
              </span>
              <span className="pc-patent-callout" style={{ left: '30%', top: '65%' }}>
                306
              </span>
              <span className="pc-patent-callout" style={{ left: '92%', top: '78%' }}>
                308
              </span>
              <span className="pc-patent-callout is-fig" style={{ left: '50%', top: '96%' }}>
                FIG. 1
              </span>
            </div>
          </>
        )}
      </div>

      {/* Divider + Handle (<>) */}
      <div className="pc-compare-divider" style={{ left: `${split}%` }} />
      <div className="pc-compare-handle" style={{ left: `${split}%` }} aria-hidden="true">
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
        className="pc-compare-range"
        aria-label={`Drag to compare ${alt}`}
      />

      {isLoading && (
        <div className="pc-tracing-overlay" aria-live="polite">
          <span className="pc-spinner" />
          <span>Tracing vectors with ImageTracer...</span>
        </div>
      )}
    </div>
  );
}

const HERO_DEFAULT_BEFORE = PUBLIC_ASSET('nyc-lower-manhattan-shopfronts-a4eb-original.webp');
const HERO_DEFAULT_VECTOR = PUBLIC_ASSET('nyc-lower-manhattan-shopfronts-a4eb-vector.webp');
const JEEP_BEFORE = PUBLIC_ASSET('jeep-wrangler-tj-front-a1ef-original.webp');
const JEEP_VECTOR = PUBLIC_ASSET('jeep-wrangler-tj-front-a1ef-vector.webp');

const PhotoCAD = () => {
  const user = useSelector((state) => state.auth.user);

  const [activeSampleId, setActiveSampleId] = useState('nyc-shopfronts');
  const [sourceSrc, setSourceSrc] = useState(HERO_DEFAULT_BEFORE);
  const [sourceName, setSourceName] = useState('nyc-lower-manhattan-shopfronts');
  const [splitPercent, setSplitPercent] = useState(50);

  // Use crisp vector image on initial hero load until user uploads/clicks sample or edits ImageTracer settings
  const [useLiveTracerOnHero, setUseLiveTracerOnHero] = useState(false);

  const [detailLevel, setDetailLevel] = useState(65);
  const [widthInput, setWidthInput] = useState('200');
  const [unit, setUnit] = useState('mm');

  const [isTracing, setIsTracing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [traceError, setTraceError] = useState('');
  const [traceResult, setTraceResult] = useState(null);
  const [statusNote, setStatusNote] = useState('');

  const [showUrlModal, setShowUrlModal] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const [openFaq, setOpenFaq] = useState(-1);
  const [billing, setBilling] = useState('yearly');
  const [paygCredits, setPaygCredits] = useState(PRICING_CONFIG.payAsYouGo[0].credits);

  const fileInputRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Convert Photos to CAD Drawings — DXF, DWG & SVG | ${SITE_CONFIG.brandName}`;
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const targetWidthMm = useMemo(() => {
    const val = parseFloat(widthInput);
    const factor = UNIT_FACTOR_MM[unit] || 1;
    return Number.isFinite(val) && val > 0 ? val * factor : 200;
  }, [widthInput, unit]);

  // Live ImageTracer JS tracing for active hero image (always computes SVG + DXF for instant download!)
  const runTrace = useCallback(() => {
    if (!sourceSrc) return;
    setIsTracing(true);
    setTraceError('');

    traceImageUrlWithEngine(sourceSrc, 'cad', detailLevel, targetWidthMm)
      .then((out) => {
        setTraceResult(out);
      })
      .catch(() => {
        setTraceError(
          'Could not trace this URL due to remote server restrictions. Please save the image locally and upload it.'
        );
      })
      .finally(() => {
        setIsTracing(false);
      });
  }, [sourceSrc, detailLevel, targetWidthMm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runTrace();
    }, 60);
    return () => clearTimeout(timer);
  }, [runTrace]);

  const loadPhotoIntoConverter = (imgSrc, id, label) => {
    setActiveSampleId(id);
    setSourceName((label || id || 'drawing').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    setSourceSrc(imgSrc);
    setUseLiveTracerOnHero(true);
    setTraceError('');
    setStatusNote('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadedFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setTraceError('Please upload an image file (JPG, PNG, WebP, SVG, or BMP).');
      return;
    }
    const base = file.name.replace(/\.[^.]+$/, '') || 'vector-drawing';
    setActiveSampleId('');
    setSourceName(base);
    setUseLiveTracerOnHero(true);
    setTraceError('');
    setStatusNote('');

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target && ev.target.result) {
        setSourceSrc(String(ev.target.result));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadUrlSubmit = (e) => {
    e.preventDefault();
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setActiveSampleId('');
    setSourceName('url-image');
    setUseLiveTracerOnHero(true);
    setTraceError('');
    setSourceSrc(trimmed);
    setShowUrlModal(false);
    setImageUrlInput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnitSwitch = (nextUnit) => {
    if (nextUnit === unit) return;
    const prevMm = targetWidthMm;
    const nextFactor = UNIT_FACTOR_MM[nextUnit] || 1;
    const converted = parseFloat((prevMm / nextFactor).toFixed(nextUnit === 'mm' ? 1 : 2));
    setWidthInput(String(converted));
    setUnit(nextUnit);
  };

  const handleExportSvg = () => {
    if (!traceResult) return;
    downloadText(traceResult.exportSvg, `${sourceName}-cad.svg`, 'image/svg+xml');
  };

  const handleExportDxf = () => {
    if (!traceResult) return;
    const dxf = polylinesToDxf(traceResult.dxfPolylines, traceResult.outH);
    downloadText(dxf, `${sourceName}-cad.dxf`, 'application/dxf');
  };

  // Real browser-traced download of the Jeep Wrangler TJ Front View for "Try before you buy"
  const handleSampleFormatDownload = async (format) => {
    try {
      const sampleTraced = await traceImageUrlWithEngine(JEEP_BEFORE, 'cad', 68, targetWidthMm);
      if (format === 'DXF') {
        const dxf = polylinesToDxf(sampleTraced.dxfPolylines, sampleTraced.outH);
        downloadText(dxf, 'jeep-wrangler-tj-front.dxf', 'application/dxf');
        setStatusNote('Downloaded Jeep Wrangler TJ sample DXF.');
      } else if (format === 'SVG') {
        downloadText(sampleTraced.exportSvg, 'jeep-wrangler-tj-front.svg', 'image/svg+xml');
        setStatusNote('Downloaded Jeep Wrangler TJ sample SVG.');
      } else if (format === 'DWG') {
        const dxf = polylinesToDxf(sampleTraced.dxfPolylines, sampleTraced.outH);
        downloadText(dxf, 'jeep-wrangler-tj-front-autocad.dxf', 'application/dxf');
        setStatusNote('Downloaded AutoCAD-compatible DXF (supported directly by DWG software).');
      } else {
        const printableHtml = `<!DOCTYPE html><html><head><title>Jeep Wrangler TJ Front — AXIS PhotoCAD Sample</title></head><body style="margin:24px;font-family:sans-serif;text-align:center;"><h3>Jeep Wrangler TJ Front — CAD Vector</h3>${sampleTraced.exportSvg}<script>window.print();</script></body></html>`;
        const win = window.open('', '_blank', 'width=820,height=640');
        if (win) {
          win.document.write(printableHtml);
          win.document.close();
        } else {
          downloadText(sampleTraced.exportSvg, 'jeep-wrangler-tj-front.svg', 'image/svg+xml');
        }
        setStatusNote('Opened printable PDF/vector preview.');
      }
    } catch (err) {
      setStatusNote('Could not export sample right now.');
    }
  };

  const {
    currencySymbol,
    freeTrialCredits,
    yearlyBadgeText,
    payAsYouGo,
    plans,
    otherPlans,
  } = PRICING_CONFIG;
  const selectedPayg = payAsYouGo.find((p) => p.credits === Number(paygCredits)) || payAsYouGo[0];
  const isYearly = billing === 'yearly';

  const renderUploadBox = () => (
    <div className="pc-upload-stack">
      <div
        className={`pc-upload-card ${isDraggingFile ? 'is-dragover' : ''}`}
        role="region"
        aria-label="Upload image to convert to CAD"
      >
        <p className="pc-free-to-try">Free to Try</p>
        <button
          type="button"
          className="pc-btn pc-btn-primary pc-upload-main-btn pc-pulse-glow"
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
        >
          Upload Image
        </button>

        {showUrlModal ? (
          <form onSubmit={handleLoadUrlSubmit} className="pc-url-inline-form">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Paste image URL..."
              className="pc-url-input"
              required
            />
            <button type="submit" className="pc-btn pc-btn-primary pc-btn-sm">
              Load
            </button>
            <button
              type="button"
              className="pc-url-cancel"
              onClick={() => setShowUrlModal(false)}
            >
              Cancel
            </button>
          </form>
        ) : (
          <div>
            <p className="pc-upload-drop-hint">or drop a file anywhere</p>
            <p className="pc-upload-formats">
              JPG, PNG, WebP, HEIC, AVIF, TIFF, PDF or{' '}
              <button
                type="button"
                className="pc-url-trigger"
                onClick={() => setShowUrlModal(true)}
              >
                URL
              </button>
            </p>
            {user ? (
              <p className="pc-auth-inline-status">
                Signed in as <strong>{user.name}</strong>
              </p>
            ) : (
              <p className="pc-auth-inline-links">
                <Link to="/login" state={{ from: '/photo-cad' }} className="pc-url-trigger">
                  Sign in
                </Link>
                {' · '}
                <Link to="/register" state={{ from: '/photo-cad' }} className="pc-url-trigger">
                  Register free
                </Link>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="pc-samples-wrap">
        <p className="pc-samples-label">
          No photo?
          <br />
          Try one of these:
        </p>
        <div className="pc-samples-row">
          {HERO_SAMPLES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`pc-sample-thumb ${activeSampleId === s.id ? 'active' : ''}`}
              onClick={() => loadPhotoIntoConverter(s.src, s.id, s.label)}
              title={s.label}
              aria-label={`Try ${s.label}`}
            >
              <img src={s.thumb} alt={s.label} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-container">
      <Header />

      <main
        className="pc-page"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setIsDraggingFile(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          const f = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
          if (f) handleUploadedFile(f);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f) handleUploadedFile(f);
            e.target.value = '';
          }}
        />

        {/* 1. Hero — NYC Lower Manhattan Before/After + Floating Upload Card + Sample Thumbnails */}
        <section id="top" className={`pc-hero ${isDraggingFile ? 'is-dragging' : ''}`}>
          <div className="pc-container pc-container-wide">
            <h1 className="pc-hero-title-mobile">
              Convert Photos to <span>CAD-Ready</span> Vector Drawings
            </h1>

            <div className="pc-hero-grid">
              <div className="pc-hero-left">
                <div className="pc-compare-shell">
                  <CompareSlider
                    beforeImg={sourceSrc}
                    afterImg={useLiveTracerOnHero ? null : HERO_DEFAULT_VECTOR}
                    afterSvg={
                      useLiveTracerOnHero && traceResult ? traceResult.previewSvg : null
                    }
                    alt={sourceName}
                    aspectRatio="4 / 3"
                    isLoading={isTracing && useLiveTracerOnHero}
                    value={splitPercent}
                    onChange={setSplitPercent}
                  />
                  {traceError && (
                    <p role="alert" className="pc-trace-alert">
                      {traceError}
                    </p>
                  )}
                </div>

                <h2 className="pc-hero-sub-lead">
                  Create editable, scalable <strong>DXF, DWG &amp; SVG</strong>
                  <br className="pc-desktop-br" /> drawings from any image
                </h2>
              </div>

              <div className="pc-hero-right">
                <h1 className="pc-hero-title">
                  <span>Convert Photos</span>
                  <span>
                    to <mark>CAD-Ready</mark>
                  </span>
                  <span>Vector Drawings</span>
                </h1>

                {renderUploadBox()}
              </div>
            </div>

            {/* Live ImageTracer JS Controls & SVG / DXF Export Bar */}
            <div className="pc-workbench-bar" aria-label="Vector tracing controls and export">
              <div className="pc-wb-controls">
                <div className="pc-wb-group">
                  <label htmlFor="pc-detail-range" className="pc-wb-label">
                    Detail ({detailLevel}%)
                  </label>
                  <input
                    id="pc-detail-range"
                    type="range"
                    min={20}
                    max={95}
                    step={5}
                    value={detailLevel}
                    onChange={(e) => {
                      setDetailLevel(Number(e.target.value));
                      setUseLiveTracerOnHero(true);
                    }}
                    className="pc-wb-range"
                  />
                </div>

                <div className="pc-wb-group">
                  <label htmlFor="pc-width-input" className="pc-wb-label">
                    Output Width ({unit})
                  </label>
                  <div className="pc-wb-scale-row">
                    <input
                      id="pc-width-input"
                      type="number"
                      min={1}
                      step={unit === 'mm' ? 5 : 0.5}
                      value={widthInput}
                      onChange={(e) => setWidthInput(e.target.value)}
                      className="pc-wb-input"
                    />
                    <div className="pc-wb-pills" role="group" aria-label="Output measurement unit">
                      {['mm', 'cm', 'in'].map((u) => (
                        <button
                          key={u}
                          type="button"
                          className={`pc-wb-pill ${unit === u ? 'active' : ''}`}
                          onClick={() => handleUnitSwitch(u)}
                        >
                          {u === 'in' ? 'inches' : u}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pc-wb-exports">
                {traceResult && (
                  <span className="pc-wb-stats">
                    {traceResult.pathCount.toLocaleString()} paths &middot;{' '}
                    {(traceResult.outW / (UNIT_FACTOR_MM[unit] || 1)).toFixed(unit === 'mm' ? 0 : 2)}
                    {' × '}
                    {(traceResult.outH / (UNIT_FACTOR_MM[unit] || 1)).toFixed(unit === 'mm' ? 0 : 2)}{' '}
                    {unit}
                  </span>
                )}
                <button
                  type="button"
                  className="pc-btn pc-btn-primary"
                  onClick={handleExportSvg}
                  disabled={!traceResult || isTracing}
                >
                  Download SVG
                </button>
                <button
                  type="button"
                  className="pc-btn pc-btn-secondary"
                  onClick={handleExportDxf}
                  disabled={!traceResult || isTracing}
                >
                  Download DXF
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. "Works with the tools you already use" — Real Tool SVG Logos */}
        <section className="pc-tools-strip" aria-label="Compatible CAD and laser software">
          <div className="pc-container">
            <p className="pc-tools-heading">Works with the tools you already use</p>
            <div className="pc-tools-row">
              {COMPATIBLE_TOOLS.map((tool) => (
                <div key={tool.name} className="pc-tool-brand">
                  <img
                    src={tool.svg}
                    alt={tool.name}
                    className={`pc-tool-logo ${tool.tall ? 'is-tall' : ''}`}
                  />
                  {tool.showLabel && <span className="pc-tool-name">{tool.name}</span>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. "Create CAD drawings of anything, in a minute" — 7 Real Alternating Showcases */}
        <section id="use-cases" className="pc-section pc-showcase-section">
          <div className="pc-container pc-container-wide">
            <div className="pc-section-header">
              <h2 className="pc-section-title pc-title-lg">
                Create CAD drawings of anything, in a minute
              </h2>
              <p className="pc-section-subtitle">
                From patent drawings to pet portraits. From facades to fridge magnets.
              </p>
            </div>

            <div className="pc-showcase-list">
              {SHOWCASE_ROWS.map((row, idx) => {
                const isReversed = idx % 2 === 1;
                return (
                  <div
                    key={row.id}
                    className={`pc-showcase-row ${isReversed ? 'is-reversed' : ''}`}
                  >
                    <div className="pc-showcase-media" style={{ maxWidth: row.maxWidth }}>
                      <CompareSlider
                        beforeImg={row.beforeImg}
                        afterImg={row.afterImg}
                        alt={row.alt}
                        aspectRatio={row.aspect}
                        isPatent={Boolean(row.isPatent)}
                        flipX={Boolean(row.flipX)}
                        className="pc-showcase-slider"
                      />
                    </div>

                    <div className="pc-showcase-copy">
                      <p className="pc-showcase-text">{row.copy}</p>
                      <button
                        type="button"
                        className="pc-showcase-link"
                        onClick={() => loadPhotoIntoConverter(row.beforeImg, row.id, row.alt)}
                      >
                        <span>{row.ctaLabel}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pc-showcase-more">
              <a href="#gallery" className="pc-showcase-link">
                <span>See more examples</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </section>

        {/* 4. Testimonials ("They love us. You will too.") with Organic Curved Backdrop */}
        <section className="pc-section pc-testimonials-section">
          <svg
            viewBox="0 0 1440 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="pc-testimonials-wave"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 60C180 40 450 80 680 45C950 20 1150 70 1440 50V580H0Z"
              fill="#f9f8f6"
            />
          </svg>

          <div className="pc-container">
            <div className="pc-section-header">
              <h2 className="pc-section-title pc-title-lg">
                They love us. You will too.
              </h2>
            </div>

            <div className="pc-testimonials-grid">
              {TESTIMONIALS.map((t) => (
                <figure key={t.name} className="pc-testimonial-card">
                  <blockquote className="pc-testimonial-quote">{t.quote}</blockquote>
                  <figcaption className="pc-testimonial-author">
                    <div className={`pc-testimonial-avatar tone-${t.avatarTone}`} aria-hidden="true">
                      {t.initials}
                    </div>
                    <div>
                      <p className="pc-testimonial-name">{t.name}</p>
                      <p className="pc-testimonial-role">{t.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Free Vector Files Gallery (8 Real Vector/Photo Cards + Highlight CTA Card) */}
        <section id="gallery" className="pc-section pc-gallery-section">
          <div className="pc-container">
            <div className="pc-gallery-header">
              <h2 className="pc-section-title pc-title-lg">Free vector files. Ready to use.</h2>
              <p className="pc-section-subtitle">
                Browse 200+ free DXF, DWG, SVG and PDF drawings — hover to preview original photo or
                click any card to trace &amp; export.
              </p>
            </div>

            <div className="pc-gallery-grid">
              {GALLERY_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pc-gallery-card"
                  onClick={() => loadPhotoIntoConverter(item.photoImg, item.id, item.title)}
                >
                  <div className="pc-gallery-preview">
                    <div className="pc-gallery-vector">
                      <img src={item.vectorImg} alt={`${item.title} vector line drawing`} />
                    </div>
                    <div className="pc-gallery-photo">
                      <img src={item.photoImg} alt="" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="pc-gallery-caption">
                    <span>{item.title}</span>
                  </div>
                </button>
              ))}

              {user ? (
                <a href="#top" className="pc-gallery-cta-card">
                  <h3>Welcome, {user.name.split(' ')[0]}</h3>
                  <p>Convert any image free in your browser</p>
                  <span>
                    Start converting <span aria-hidden="true">→</span>
                  </span>
                </a>
              ) : (
                <Link
                  to="/register"
                  state={{ from: '/photo-cad' }}
                  className="pc-gallery-cta-card"
                >
                  <h3>Sign up free</h3>
                  <p>Create your account &amp; convert photos</p>
                  <span>
                    Create account <span aria-hidden="true">→</span>
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 6. Pricing Section (Pay as you go / Hobby / Pro + Try it free + Other ways in INR) */}
        <section id="pricing" className="pc-section pc-section-alt">
          <div className="pc-container">
            <div className="pc-section-header">
              <span className="pc-eyebrow">Simple, Flexible Pricing</span>
              <h2 className="pc-section-title pc-title-lg">Simple pricing. Start free.</h2>
              <p className="pc-section-subtitle">
                One credit, one drawing. <strong>You own every drawing you create</strong> — compare
                pay-as-you-go, monthly, or yearly plans.
              </p>
            </div>

            <div className="pc-billing-wrap">
              <div className="pc-billing-toggle" role="group" aria-label="Billing interval">
                <button
                  type="button"
                  className={`pc-billing-btn ${!isYearly ? 'active' : ''}`}
                  onClick={() => setBilling('monthly')}
                  aria-pressed={!isYearly}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={`pc-billing-btn ${isYearly ? 'active' : ''}`}
                  onClick={() => setBilling('yearly')}
                  aria-pressed={isYearly}
                >
                  <span>Yearly</span>
                  <span className="pc-yearly-free-pill">{yearlyBadgeText}</span>
                </button>
              </div>
            </div>

            <div className="pc-pricing-grid">
              {/* Pay as you go */}
              <article className="pc-price-card">
                <div className="pc-price-card-head">
                  <div>
                    <h3 className="pc-plan-name">Pay as you go</h3>
                    <p className="pc-plan-tagline">Pay once, use anytime</p>
                  </div>
                  <span className="pc-plan-head-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="9" cy="14" r="5" />
                      <circle cx="15" cy="10" r="5" />
                    </svg>
                  </span>
                </div>

                <label htmlFor="payg-credit-select" className="sr-only">
                  Select Pay as you go credits
                </label>
                <select
                  id="payg-credit-select"
                  className="pc-payg-select"
                  value={selectedPayg.credits}
                  onChange={(e) => setPaygCredits(Number(e.target.value))}
                >
                  {payAsYouGo.map((pack) => (
                    <option key={pack.credits} value={pack.credits}>
                      {pack.credits} credits — {formatInr(pack.price, currencySymbol)}
                    </option>
                  ))}
                </select>

                <div className="pc-price-row">
                  <span className="pc-price-amount">
                    {formatInr(selectedPayg.price, currencySymbol)}
                  </span>
                </div>
                <p className="pc-plan-billed-note">
                  {formatPerImage(selectedPayg.price, selectedPayg.credits, currencySymbol)}
                </p>

                {user ? (
                  <a href="#top" className="pc-btn pc-btn-primary pc-price-cta">
                    Convert Now
                  </a>
                ) : (
                  <Link
                    to="/register"
                    state={{ from: '/photo-cad' }}
                    className="pc-btn pc-btn-primary pc-price-cta"
                  >
                    Buy now
                  </Link>
                )}

                <ul className="pc-plan-features">
                  <li className="pc-plan-feature-item">
                    <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                    <span>Buy what you need, when you need it — credits never expire</span>
                  </li>
                  <li className="pc-plan-feature-item">
                    <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                    <span>You own every drawing you create</span>
                  </li>
                  <li className="pc-plan-feature-item">
                    <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                    <span>DXF, DWG, SVG and PDF export</span>
                  </li>
                  <li className="pc-plan-feature-item">
                    <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                    <span>Access to 200+ CAD files</span>
                  </li>
                </ul>
              </article>

              {/* Hobby */}
              <article className="pc-price-card">
                <div className="pc-price-card-head">
                  <div>
                    <h3 className="pc-plan-name">{plans.hobby.name}</h3>
                    <p className="pc-plan-tagline">{plans.hobby.tagline}</p>
                  </div>
                  <span className="pc-plan-head-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 19l7-7 3 3-7 7-3-3z" />
                      <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                    </svg>
                  </span>
                </div>

                <p className="pc-plan-credits">
                  {plans.hobby.creditsPerMonth} credits <span>/ month</span>
                </p>

                <div className="pc-price-row">
                  <span className="pc-price-amount">
                    {formatInr(
                      isYearly ? plans.hobby.yearlyMonthlyPrice : plans.hobby.monthlyPrice,
                      currencySymbol
                    )}
                  </span>
                  {isYearly && (
                    <span className="pc-price-strike">
                      {formatInr(plans.hobby.monthlyPrice, currencySymbol)}
                    </span>
                  )}
                  <span className="pc-price-unit">/ month</span>
                </div>
                <p className="pc-plan-billed-note">
                  {isYearly
                    ? `${formatInr(plans.hobby.yearlyTotalPrice, currencySymbol)} billed yearly`
                    : '\u00A0'}
                </p>

                {user ? (
                  <a href="#top" className="pc-btn pc-btn-primary pc-price-cta">
                    Start Converting
                  </a>
                ) : (
                  <Link
                    to="/register"
                    state={{ from: '/photo-cad' }}
                    className="pc-btn pc-btn-primary pc-price-cta"
                  >
                    {plans.hobby.ctaLabel || 'Subscribe'}
                  </Link>
                )}

                <ul className="pc-plan-features">
                  {plans.hobby.features.map((feat, idx) => (
                    <li key={feat} className="pc-plan-feature-item">
                      <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                      <span>
                        {idx === 0
                          ? `Under ${formatInr(isYearly ? 60 : 70, currencySymbol)} per drawing`
                          : feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>

              {/* Pro */}
              <article className="pc-price-card recommended">
                {plans.pro.recommended && <span className="pc-plan-badge">Recommended</span>}

                <div className="pc-price-card-head">
                  <div>
                    <h3 className="pc-plan-name">{plans.pro.name}</h3>
                    <p className="pc-plan-tagline">{plans.pro.tagline}</p>
                  </div>
                  <span className="pc-plan-head-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                    </svg>
                  </span>
                </div>

                <p className="pc-plan-credits">
                  {plans.pro.creditsPerMonth} credits <span>/ month</span>
                </p>

                <div className="pc-price-row">
                  <span className="pc-price-amount">
                    {formatInr(
                      isYearly ? plans.pro.yearlyMonthlyPrice : plans.pro.monthlyPrice,
                      currencySymbol
                    )}
                  </span>
                  {isYearly && (
                    <span className="pc-price-strike">
                      {formatInr(plans.pro.monthlyPrice, currencySymbol)}
                    </span>
                  )}
                  <span className="pc-price-unit">/ month</span>
                </div>
                <p className="pc-plan-billed-note">
                  {isYearly
                    ? `${formatInr(plans.pro.yearlyTotalPrice, currencySymbol)} billed yearly`
                    : '\u00A0'}
                </p>

                {user ? (
                  <a href="#top" className="pc-btn pc-btn-primary pc-price-cta">
                    Start Converting
                  </a>
                ) : (
                  <Link
                    to="/register"
                    state={{ from: '/photo-cad' }}
                    className="pc-btn pc-btn-primary pc-price-cta"
                  >
                    {plans.pro.ctaLabel || 'Subscribe'}
                  </Link>
                )}

                <p className="pc-plan-also">{plans.pro.featuresPrefix}</p>
                <ul className="pc-plan-features">
                  {plans.pro.features.map((feat) => {
                    const colonIdx = typeof feat === 'string' ? feat.indexOf(':') : -1;
                    return (
                      <li key={feat} className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>
                          {colonIdx > 0 ? (
                            <>
                              <span className="pc-feat-accent">{feat.slice(0, colonIdx + 1)}</span>
                              {feat.slice(colonIdx + 1)}
                            </>
                          ) : (
                            feat
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            </div>

            {/* Try It For Free Card */}
            <div className="pc-try-free-card">
              <div>
                <h3 className="pc-try-free-title">
                  <strong>Convert {freeTrialCredits} photos free</strong> — plus explore sample CAD
                  vectors in your browser
                </h3>
                <p className="pc-try-free-sub">No credit card required. Instant SVG &amp; DXF preview.</p>
                <div className="pc-try-free-list">
                  <span>✓ Preview drawings before spending</span>
                  <span>✓ Access 200+ free gallery drawings</span>
                  <span>✓ Real-world mm / cm / inches scale</span>
                </div>
              </div>
              {user ? (
                <a href="#top" className="pc-btn pc-btn-gold">
                  Open Live Converter
                </a>
              ) : (
                <Link
                  to="/register"
                  state={{ from: '/photo-cad' }}
                  className="pc-btn pc-btn-gold"
                >
                  Create free account
                </Link>
              )}
            </div>

            {/* Other ways to use */}
            <div className="pc-other-ways">
              <p className="pc-other-title">Other ways to use {SITE_CONFIG.brandName}</p>
              <div className="pc-other-grid">
                <article className="pc-price-card">
                  <div>
                    <div className="pc-price-card-head">
                      <div>
                        <h4 className="pc-plan-name">Team &amp; Studio</h4>
                        <p className="pc-plan-tagline">For fabrication &amp; CAD shops</p>
                      </div>
                      <span className="pc-plan-head-icon" aria-hidden="true">⚡</span>
                    </div>
                    <p className="pc-plan-credits">
                      {otherPlans.apiFreeCredits} free conversions <span>to start</span>
                    </p>
                    <p className="pc-plan-price-sm">Usage-based</p>
                    <p className="pc-plan-billed-note">
                      from {formatInr(otherPlans.apiPerImageFrom, currencySymbol)}/conversion, packs
                      from {formatInr(otherPlans.apiPackStartFrom, currencySymbol)}
                    </p>
                    <a href={`mailto:${SITE_CONFIG.email}`} className="pc-btn pc-btn-primary pc-price-cta">
                      Request Team Access
                    </a>
                    <ul className="pc-plan-features">
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>Shared DXF, DWG &amp; SVG workspace</span>
                      </li>
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>Prepaid packs, no subscription</span>
                      </li>
                    </ul>
                  </div>
                </article>

                <article className="pc-price-card">
                  <div>
                    <div className="pc-price-card-head">
                      <div>
                        <h4 className="pc-plan-name">Enterprise</h4>
                        <p className="pc-plan-tagline">For high volumes &amp; teams</p>
                      </div>
                      <span className="pc-plan-head-icon" aria-hidden="true">🏢</span>
                    </div>
                    <p className="pc-plan-credits">
                      Volume <span>beyond Pro plan</span>
                    </p>
                    <p className="pc-plan-price-sm">Custom</p>
                    <p className="pc-plan-billed-note">Built around your workflow</p>
                    <a href={`mailto:${SITE_CONFIG.email}`} className="pc-btn pc-btn-primary pc-price-cta">
                      Let&apos;s talk
                    </a>
                    <ul className="pc-plan-features">
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>Committed-volume pricing &amp; invoicing</span>
                      </li>
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>Priority batch support &amp; SLAs</span>
                      </li>
                    </ul>
                  </div>
                </article>

                <article className="pc-price-card dark-card">
                  <div>
                    <div className="pc-price-card-head">
                      <div>
                        <h4 className="pc-plan-name">Stealth</h4>
                        <p className="pc-stealth-tag">For confidential work</p>
                      </div>
                      <span className="pc-plan-head-icon" aria-hidden="true">🛡️</span>
                    </div>
                    <p className="pc-plan-credits">
                      20 or 50 credits, <span>one-off</span>
                    </p>
                    <p className="pc-plan-price-sm">
                      From {formatInr(otherPlans.stealthPriceFrom, currencySymbol)}
                    </p>
                    <p className="pc-plan-billed-note">
                      or {formatInr(otherPlans.stealthMonthlyPrice, currencySymbol)} for{' '}
                      {otherPlans.stealthMonthlyCredits} credits monthly
                    </p>
                    <a href={`mailto:${SITE_CONFIG.email}`} className="pc-btn pc-btn-primary pc-price-cta">
                      Contact for Stealth
                    </a>
                    <ul className="pc-plan-features">
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>No training on your confidential files</span>
                      </li>
                      <li className="pc-plan-feature-item">
                        <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                        <span>Mutual NDA &amp; automatic cleanup</span>
                      </li>
                    </ul>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* 7. "Try before you buy" — Real Jeep Wrangler TJ Comparison + Downloads */}
        <section className="pc-section pc-sample-buy-section">
          <div className="pc-container">
            <div className="pc-sample-buy-grid">
              <div className="pc-sample-buy-copy">
                <h2 className="pc-section-title pc-title-lg">Try before you buy</h2>
                <p className="pc-section-subtitle pc-left-sub">
                  Download this {SITE_CONFIG.brandName} sample drawing and open in your software to
                  see the linework.
                </p>

                <div className="pc-sample-format-btns">
                  {['DXF', 'DWG', 'SVG', 'PDF'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className="pc-btn pc-btn-primary pc-sample-dl-pill"
                      onClick={() => handleSampleFormatDownload(fmt)}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>{fmt}</span>
                    </button>
                  ))}
                </div>

                {statusNote && <p className="pc-sample-status-note">{statusNote}</p>}

                <p className="pc-sample-subnote">
                  And create your own drawing for free before spending.
                </p>

                <div className="pc-sample-buy-cta-wrap">
                  <button
                    type="button"
                    className="pc-btn pc-btn-gold pc-sample-convert-btn"
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  >
                    <span>Convert your photo</span>
                    <span aria-hidden="true">→</span>
                  </button>
                  <p className="pc-no-signup-hint">No signup or card required</p>
                </div>
              </div>

              <div className="pc-sample-buy-visual">
                <CompareSlider
                  beforeImg={JEEP_BEFORE}
                  afterImg={JEEP_VECTOR}
                  alt="Jeep Wrangler TJ Front View"
                  aspectRatio="1.10919 / 1"
                  className="pc-sample-buy-slider"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 8. FAQ Accordion + Bottom Upload CTA Card */}
        <section id="faq" className="pc-section pc-faq-bottom-section">
          <div className="pc-container">
            <div className="pc-faq-wrap">
              <h2 className="pc-section-title pc-title-lg pc-center">
                Frequently asked questions
              </h2>

              <div className="pc-faq-list">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  const panelId = `pc-faq-panel-${idx}`;
                  const btnId = `pc-faq-btn-${idx}`;

                  return (
                    <div key={item.q} className={`pc-faq-item ${isOpen ? 'open' : ''}`}>
                      <h3 className="pc-faq-heading">
                        <button
                          type="button"
                          id={btnId}
                          className="pc-faq-trigger"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        >
                          <span>{item.q}</span>
                          <span className="pc-faq-chevron" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                        </button>
                      </h3>
                      {isOpen && (
                        <div id={panelId} role="region" aria-labelledby={btnId} className="pc-faq-panel">
                          <p>{item.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pc-bottom-upload-cta">
              <h2 className="pc-section-title pc-title-lg pc-center">
                Upload a photo.
                <br />
                Make a CAD drawing. Free.
              </h2>

              <div className="pc-bottom-upload-wrap">{renderUploadBox()}</div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PhotoCAD;
