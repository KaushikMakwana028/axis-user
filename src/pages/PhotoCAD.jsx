import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import ImageTracer from 'imagetracerjs';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ParticleStage from '../components/ParticleStage';
import photocadService, { PHOTOCAD_FORMATS } from '../services/photocadService';
import { fetchCurrentUser, setUserCredits } from '../redux/authSlice';
import { formatInr, formatPerImage } from '../config/pricing';
import { polylinesToDxf, downloadText } from '../tools/exporters';
import { showError, showSuccess, showToast, showWarning } from '../utils/alerts';
import '../styles/photoCad.css';

const PUBLIC_ASSET = (file) => `${process.env.PUBLIC_URL || ''}/photocad/${file}`;

const SITE_CONFIG = {
  brandName: 'AXIS',
  email: 'support@axisvectors.com',
};

const ALLOWED_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'tif', 'gif', 'heic', 'heif', 'svg', 'pdf'];

const HERO_SAMPLES = [
  {
    id: 'golden-retriever',
    sampleKey: 'dog',
    label: 'Golden Retriever with Owner',
    thumb: PUBLIC_ASSET('golden-retriever-owner-de10-original-thumb.webp'),
    src: PUBLIC_ASSET('golden-retriever-owner-de10-original-thumb.webp'),
  },
  {
    id: 'infill-house',
    sampleKey: 'building',
    label: 'Contemporary Urban Infill House Facade',
    thumb: PUBLIC_ASSET('contemporary-urban-infill-house-d81c-original-thumb.webp'),
    src: PUBLIC_ASSET('contemporary-urban-infill-house-d81c-original-thumb.webp'),
  },
  {
    id: 'fiat-spider',
    sampleKey: 'car',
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
    a: 'Every PhotoCAD conversion includes clean, scalable DXF, DWG, SVG, PDF, and Geometry JSON outputs—all stored in your Dashboard history for unlimited re-downloads.',
  },
  {
    q: 'How do credits work?',
    a: 'Each conversion uses 1 credit. If a conversion fails for any reason, your credit is automatically refunded. Your remaining credits and full transaction history are always visible in your Dashboard.',
  },
  {
    q: 'What machines and software are the files compatible with?',
    a: 'Exported DXF, DWG, SVG, and PDF files work seamlessly with Fusion 360, AutoCAD, LightBurn, LaserGRBL, Rhino, SketchUp, CorelDRAW, Adobe Illustrator, Inkscape, Cricut Design Space, and Glowforge.',
  },
  {
    q: 'Can I set the real physical size and units?',
    a: 'Yes! Before downloading from the converter or your Dashboard history, you can set a custom longest edge in mm, cm, inches, m, or ft, and choose AutoCAD R2000 or R12 for DXF.',
  },
  {
    q: 'Do I need an account to use PhotoCAD?',
    a: 'Browsing our entire CAD vector catalog, categories, and Box/Ruler generators is completely free without login. For AI PhotoCAD conversions and saving your conversion history, simply sign in or create a free account.',
  },
];

function CompareSlider({
  beforeImg,
  afterImg = null,
  alt,
  aspectRatio = '4 / 3',
  initialSplit = 50,
  isPatent = false,
  flipX = false,
  className = '',
}) {
  const [split, setSplit] = useState(initialSplit);

  return (
    <div
      className={`pc-compare-card ${className}`}
      style={{ aspectRatio }}
      aria-label={`Before and after comparison for ${alt}`}
    >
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

      <div
        className="pc-compare-layer pc-compare-after"
        style={{ clipPath: `inset(-1px 0px -1px ${split}%)` }}
      >
        {afterImg && (
          <img
            src={afterImg}
            alt={`${alt} vector line drawing`}
            className={flipX ? 'pc-flip-x' : ''}
            draggable={false}
          />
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
              <span className="pc-patent-callout" style={{ left: '65%', top: '8%' }}>302</span>
              <span className="pc-patent-callout" style={{ left: '91%', top: '6%' }}>304</span>
              <span className="pc-patent-callout" style={{ left: '30%', top: '65%' }}>306</span>
              <span className="pc-patent-callout" style={{ left: '92%', top: '78%' }}>308</span>
              <span className="pc-patent-callout is-fig" style={{ left: '50%', top: '96%' }}>FIG. 1</span>
            </div>
          </>
        )}
      </div>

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
    </div>
  );
}

// Local sample download helper for Jeep "Try before you buy" showcase
function traceJeepSampleForDemo(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = 480;
      const h = Math.round((img.height / img.width) * w);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const raw = ctx.getImageData(0, 0, w, h);
      const traced = ImageTracer.imagedataToTracedata(raw, {
        colorsampling: 2,
        numberofcolors: 4,
        ltres: 1,
        qtres: 1,
        pathomit: 8,
      });
      const scaleToMm = 300 / w;
      const outW = 300;
      const outH = h * scaleToMm;
      const paths = [];
      const dxfPolylines = [];
      traced.layers.forEach((layer, lIdx) => {
        const col = traced.palette[lIdx] || { r: 15, g: 23, b: 42 };
        if (col.r > 210 && col.g > 210 && col.b > 210) return;
        layer.forEach((smp, pIdx) => {
          if (smp.isholepath || !smp.segments?.length) return;
          const d = [];
          const pts = [];
          smp.segments.forEach((s, idx) => {
            if (idx === 0) {
              d.push(`M ${s.x1.toFixed(2)} ${s.y1.toFixed(2)}`);
              pts.push([s.x1 * scaleToMm, s.y1 * scaleToMm]);
            }
            if (Object.prototype.hasOwnProperty.call(s, 'x3')) {
              d.push(`Q ${s.x2.toFixed(2)} ${s.y2.toFixed(2)} ${s.x3.toFixed(2)} ${s.y3.toFixed(2)}`);
              pts.push([s.x3 * scaleToMm, s.y3 * scaleToMm]);
            } else {
              d.push(`L ${s.x2.toFixed(2)} ${s.y2.toFixed(2)}`);
              pts.push([s.x2 * scaleToMm, s.y2 * scaleToMm]);
            }
          });
          d.push('Z');
          paths.push(`<path d="${d.join(' ')}" fill="none" stroke="#0f172a" stroke-width="0.8" />`);
          if (pts.length >= 2) dxfPolylines.push({ id: `l-${lIdx}-${pIdx}`, points: pts });
        });
      });
      const exportSvg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${outW}mm" height="${outH.toFixed(2)}mm" viewBox="0 0 ${w} ${h}">\n${paths.join('\n')}\n</svg>\n`;
      resolve({ exportSvg, dxfPolylines, outH });
    };
    img.onerror = reject;
    img.src = src;
  });
}

const HERO_DEFAULT_BEFORE = PUBLIC_ASSET('nyc-lower-manhattan-shopfronts-a4eb-original.webp');
const HERO_DEFAULT_VECTOR = PUBLIC_ASSET('nyc-lower-manhattan-shopfronts-a4eb-vector.webp');
const JEEP_BEFORE = PUBLIC_ASSET('jeep-wrangler-tj-front-a1ef-original.webp');
const JEEP_VECTOR = PUBLIC_ASSET('jeep-wrangler-tj-front-a1ef-vector.webp');

const PhotoCAD = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);

  // Plans & backend config
  const [plans, setPlans] = useState([]);
  const [pcConfig, setPcConfig] = useState({
    is_enabled: true,
    sandbox_mode: false,
    sandbox_sample: 'car',
    default_signup_credits: 0,
    max_file_size_mb: 4,
  });
  const [purchasingPlanId, setPurchasingPlanId] = useState(null);

  // Converter state
  const [selectedFile, setSelectedFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [activeSample, setActiveSample] = useState('');
  const [detailed, setDetailed] = useState(true);
  const [removeBackground, setRemoveBackground] = useState(false);
  const [pdfPage, setPdfPage] = useState('1');

  const [phase, setPhase] = useState('idle'); // idle | converting | done
  const [stageStatus, setStageStatus] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [conversionResult, setConversionResult] = useState(null);
  const [downloadFormat, setDownloadFormat] = useState('svg');
  const [exportLongest, setExportLongest] = useState('');
  const [exportUnits, setExportUnits] = useState('mm');
  const [dxfVersion, setDxfVersion] = useState('r2000');
  const [downloading, setDownloading] = useState(false);

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [openFaq, setOpenFaq] = useState(-1);

  const fileInputRef = useRef(null);
  const stageRef = useRef(null);
  const abortRef = useRef(null);
  const previewBlobUrlRef = useRef(null);

  const clearPreviewBlob = useCallback(() => {
    if (previewBlobUrlRef.current) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = `Convert Photos to CAD Drawings — DXF, DWG & SVG | ${SITE_CONFIG.brandName}`;
  }, []);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
    photocadService
      .getCreditPlans()
      .then((res) => {
        if (res?.status && res?.data) {
          setPlans(res.data.plans || []);
          if (res.data.config) setPcConfig(res.data.config);
        }
      })
      .catch(() => {});
  }, [dispatch, token]);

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
      clearPreviewBlob();
    },
    [clearPreviewBlob]
  );

  const requireLogin = (fromPath = '/convert') => {
    if (user && token) return true;
    navigate('/login', { state: { from: fromPath } });
    return false;
  };

  const handleSelectedFile = (file) => {
    if (!file) return;

    if (!requireLogin()) return;

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      showError(`Unsupported format (.${ext}). Allowed: JPG, PNG, WebP, AVIF, TIFF, GIF, HEIC, SVG, PDF.`);
      return;
    }
    const maxMb = pcConfig.max_file_size_mb || 4;
    if (file.size > maxMb * 1024 * 1024) {
      showError(`File must be under ${maxMb} MB.`);
      return;
    }

    clearPreviewBlob();
    setActiveSample('');
    setSelectedFile(file);
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(URL.createObjectURL(file));
    setConversionResult(null);
    setPhase('idle');
    setStageStatus('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePickSample = async (sampleObj) => {
    clearPreviewBlob();
    try {
      const resp = await fetch(sampleObj.src);
      const blob = await resp.blob();
      const file = new File([blob], `${sampleObj.id}.webp`, { type: blob.type || 'image/webp' });
      setActiveSample(sampleObj.sampleKey || 'car');
      setSelectedFile(file);
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      setPhotoUrl(URL.createObjectURL(file));
      setConversionResult(null);
      setPhase('idle');
      setStageStatus('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showError('Could not load sample image. Please upload an image from your computer.');
    }
  };

  const handleStartConversion = async () => {
    if (!requireLogin()) return;

    if (!pcConfig.is_enabled) {
      showWarning('PhotoCAD conversion service is currently paused.', 'Service Paused');
      return;
    }
    if ((user?.credits ?? 0) < 1) {
      showWarning('You have 0 credits left. Please choose a credit plan below or visit your Dashboard.', 'Out of Credits');
      return;
    }
    if (!selectedFile && !pcConfig.sandbox_mode) {
      showWarning('Please upload an image first.', 'No Image Selected');
      return;
    }

    setConversionResult(null);
    setPhase('converting');

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (stageRef.current) {
      stageRef.current.reset();
      stageRef.current.start();
    }

    try {
      const isPdf = selectedFile && selectedFile.name.toLowerCase().endsWith('.pdf');
      const startRes = await photocadService.startConversion({
        file: selectedFile,
        detailed,
        removeBackground,
        page: isPdf ? Number(pdfPage) || 1 : null,
        sample: pcConfig.sandbox_mode ? activeSample || pcConfig.sandbox_sample || 'car' : '',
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
        throw new Error(conv?.error_message || 'Conversion failed (your 1 credit has been refunded).');
      }

      setConversionResult(conv);
      showToast('success', 'Vector conversion complete and saved to your Dashboard history!');

      // Load authenticated preview blob into ParticleStage
      try {
        const previewBlob = await photocadService.downloadFile(conv.id, 'preview');
        clearPreviewBlob();
        previewBlobUrlRef.current = URL.createObjectURL(previewBlob);
        if (stageRef.current) {
          await stageRef.current.setTarget(previewBlobUrlRef.current);
        } else {
          setPhase('done');
        }
      } catch {
        if (stageRef.current) stageRef.current.reset();
        setPhase('done');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (stageRef.current) stageRef.current.reset();
      showError(err.message || 'Conversion failed.', 'Conversion Failed');
      setPhase('idle');
    }
  };

  const handleDownloadResult = async () => {
    if (!conversionResult) return;
    const fmt = PHOTOCAD_FORMATS.find((f) => f.key === downloadFormat) || PHOTOCAD_FORMATS[0];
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
      const blob = await photocadService.downloadFile(conversionResult.id, fmt.key, opts);
      const fname = `${photocadService.slugify(conversionResult.title)}.${fmt.ext}`;
      photocadService.saveBlob(blob, fname);
      showToast('success', `Downloaded ${fname}`);
    } catch (err) {
      showError(err.message || 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleResetConverter = () => {
    if (abortRef.current) abortRef.current.abort();
    if (stageRef.current) stageRef.current.reset();
    clearPreviewBlob();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setSelectedFile(null);
    setPhotoUrl(null);
    setActiveSample('');
    setConversionResult(null);
    setPhase('idle');
    setStageStatus('');
  };

  const handlePurchasePlan = async (plan) => {
    if (!requireLogin('/photo-cad')) return;
    setPurchasingPlanId(plan.id);
    try {
      const res = await photocadService.purchasePlan(plan.id);
      if (res?.status) {
        showSuccess('Plan Activated!', res.message || 'Credits added to your account.');
        if (typeof res.data?.credits_remaining === 'number') {
          dispatch(setUserCredits(res.data.credits_remaining));
        }
      }
    } catch (err) {
      showError(err.message || 'Could not activate plan.');
    } finally {
      setPurchasingPlanId(null);
    }
  };

  const handleSampleFormatDownload = async (format) => {
    try {
      const sampleTraced = await traceJeepSampleForDemo(JEEP_BEFORE);
      if (format === 'DXF') {
        const dxf = polylinesToDxf(sampleTraced.dxfPolylines, sampleTraced.outH);
        downloadText(dxf, 'jeep-wrangler-tj-front.dxf', 'application/dxf');
        showToast('success', 'Downloaded Jeep Wrangler TJ sample DXF.');
      } else if (format === 'SVG') {
        downloadText(sampleTraced.exportSvg, 'jeep-wrangler-tj-front.svg', 'image/svg+xml');
        showToast('success', 'Downloaded Jeep Wrangler TJ sample SVG.');
      } else if (format === 'DWG') {
        const dxf = polylinesToDxf(sampleTraced.dxfPolylines, sampleTraced.outH);
        downloadText(dxf, 'jeep-wrangler-tj-front-autocad.dxf', 'application/dxf');
        showToast('success', 'Downloaded AutoCAD-compatible DXF.');
      } else {
        const html = `<!DOCTYPE html><html><head><title>Jeep Wrangler TJ Front</title></head><body style="margin:24px;font-family:sans-serif;text-align:center;"><h3>Jeep Wrangler TJ Front — CAD Vector</h3>${sampleTraced.exportSvg}<script>window.print();</script></body></html>`;
        const win = window.open('', '_blank', 'width=820,height=640');
        if (win) {
          win.document.write(html);
          win.document.close();
        } else {
          downloadText(sampleTraced.exportSvg, 'jeep-wrangler-tj-front.svg', 'image/svg+xml');
        }
        showToast('info', 'Opened printable PDF/vector preview.');
      }
    } catch {
      showError('Could not export sample right now.');
    }
  };

  const renderUploadBox = () => (
    <div className="pc-upload-stack">
      <div
        className={`pc-upload-card ${isDraggingFile ? 'is-dragover' : ''}`}
        role="region"
        aria-label="Upload image to convert to CAD"
      >
        <p className="pc-free-to-try">
          {user
            ? `${user.credits ?? 0} Credits Available`
            : pcConfig.default_signup_credits > 0
              ? `${pcConfig.default_signup_credits} Free Credits on Signup`
              : 'Real PhotoCAD AI Credits'}
        </p>
        <button
          type="button"
          className="pc-btn pc-btn-primary pc-upload-main-btn pc-pulse-glow"
          onClick={() => {
            if (!requireLogin()) return;
            navigate('/convert');
          }}
        >
          {user ? 'Convert Image' : 'Sign In to Convert'}
        </button>

        <p className="pc-upload-drop-hint">or drop a file anywhere (up to {pcConfig.max_file_size_mb || 4} MB)</p>
        <p className="pc-upload-formats">JPG, PNG, WebP, HEIC, AVIF, TIFF, SVG, PDF</p>

        {user ? (
          <p className="pc-auth-inline-status">
            Signed in as <strong>{user.name}</strong> ·{' '}
            <Link to="/convert" className="pc-url-trigger">
              Open Converter
            </Link>
            {' · '}
            <Link to="/dashboard" className="pc-url-trigger">
              Dashboard &amp; History
            </Link>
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
              className={`pc-sample-thumb ${activeSample === s.sampleKey ? 'active' : ''}`}
              onClick={() => handlePickSample(s)}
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

  const converting = phase === 'converting';
  const outOfCredits = user && (user.credits ?? 0) < 1;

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
          if (f) handleSelectedFile(f);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.svg,.heic,.heif,.tiff,.tif,.avif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f) handleSelectedFile(f);
            e.target.value = '';
          }}
        />

        {/* 1. Hero — PhotoCAD AI Workbench */}
        <section id="top" className={`pc-hero ${isDraggingFile ? 'is-dragging' : ''}`}>
          <div className="pc-container pc-container-wide">
            <h1 className="pc-hero-title-mobile">
              Convert Photos to <span>CAD-Ready</span> Vector Drawings
            </h1>

            <div className="pc-hero-grid">
              <div className="pc-hero-left">
                {selectedFile && photoUrl ? (
                  <>
                    <div className="pc-stage-shell">
                      <ParticleStage
                        ref={stageRef}
                        photoUrl={photoUrl}
                        onStatus={setStageStatus}
                        onDone={() => setPhase('done')}
                      />
                      {converting && stageStatus && (
                        <div className="pc-stage-pill">
                          <span className="pc-stage-dot" />
                          <span>{stageStatus} ({elapsed}s)</span>
                        </div>
                      )}
                      {phase === 'done' && (
                        <div className="pc-stage-pill ok">✓ Vector CAD Ready</div>
                      )}
                    </div>

                    {/* Real PhotoCAD Conversion Controls */}
                    <div className="pc-ai-panel">
                      <div className="pc-ai-panel-head">
                        <div>
                          <strong style={{ color: '#0f172a' }}>{selectedFile.name}</strong>
                          {pcConfig.sandbox_mode && (
                            <span style={{ marginLeft: '8px', fontSize: '12px', color: '#0284c7', fontWeight: 700 }}>
                              (Sandbox Test Mode)
                            </span>
                          )}
                        </div>
                        <Link to="/dashboard" className="pc-credit-pill">
                          ⚡ {user?.credits ?? 0} credits left
                        </Link>
                      </div>

                      {phase !== 'done' ? (
                        <>
                          <div className="pc-ai-toggles">
                            <label className="pc-ai-toggle">
                              <input
                                type="checkbox"
                                checked={detailed}
                                onChange={(e) => setDetailed(e.target.checked)}
                                disabled={converting}
                              />
                              <span>Maximum detail</span>
                            </label>
                            <label className="pc-ai-toggle">
                              <input
                                type="checkbox"
                                checked={removeBackground}
                                onChange={(e) => setRemoveBackground(e.target.checked)}
                                disabled={converting}
                              />
                              <span>Remove background</span>
                            </label>
                            {selectedFile.name.toLowerCase().endsWith('.pdf') && (
                              <label className="pc-ai-toggle">
                                <span>PDF Page:</span>
                                <input
                                  type="number"
                                  min="1"
                                  value={pdfPage}
                                  onChange={(e) => setPdfPage(e.target.value)}
                                  style={{ width: '64px', padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                                  disabled={converting}
                                />
                              </label>
                            )}
                          </div>

                          <div className="pc-ai-actions">
                            <button
                              type="button"
                              className="pc-btn pc-btn-secondary"
                              onClick={() => fileInputRef.current && fileInputRef.current.click()}
                              disabled={converting}
                            >
                              Replace Photo
                            </button>
                            <button
                              type="button"
                              className="pc-btn pc-btn-primary"
                              onClick={handleStartConversion}
                              disabled={converting || (user && outOfCredits)}
                            >
                              {!user ? 'Sign In to Convert' : converting ? `Converting (${elapsed}s)…` : 'Convert to CAD (1 Credit)'}
                            </button>
                            <button
                              type="button"
                              className="pc-btn pc-btn-secondary"
                              onClick={handleResetConverter}
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        conversionResult && (
                          <>
                            <div style={{ fontSize: '13.5px', color: '#475569', marginBottom: '10px' }}>
                              <strong>{conversionResult.title}</strong>
                              {conversionResult.width_mm && (
                                <span>
                                  {' '}· {Math.round(conversionResult.width_mm)} × {Math.round(conversionResult.height_mm)} mm default
                                </span>
                              )}
                            </div>

                            {/* Export Sizing Options */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', fontSize: '13px', marginBottom: '10px' }}>
                              <label>
                                Longest:{' '}
                                <input
                                  type="number"
                                  min="1"
                                  placeholder="Default (300)"
                                  value={exportLongest}
                                  onChange={(e) => setExportLongest(e.target.value)}
                                  style={{ width: '110px', padding: '5px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                                />
                              </label>
                              <select
                                value={exportUnits}
                                onChange={(e) => setExportUnits(e.target.value)}
                                style={{ padding: '5px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                              >
                                <option value="mm">mm</option>
                                <option value="cm">cm</option>
                                <option value="in">inches</option>
                              </select>
                              {downloadFormat === 'dxf' && (
                                <select
                                  value={dxfVersion}
                                  onChange={(e) => setDxfVersion(e.target.value)}
                                  style={{ padding: '5px 8px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                                >
                                  <option value="r2000">DXF R2000</option>
                                  <option value="r12">DXF R12</option>
                                </select>
                              )}
                            </div>

                            <div className="pc-ai-formats" role="radiogroup" aria-label="Download format">
                              {PHOTOCAD_FORMATS.map((f) => (
                                <button
                                  key={f.key}
                                  type="button"
                                  className={`pc-format-chip ${downloadFormat === f.key ? 'active' : ''}`}
                                  onClick={() => setDownloadFormat(f.key)}
                                >
                                  {f.label}
                                </button>
                              ))}
                            </div>

                            <div className="pc-ai-actions" style={{ marginTop: '14px' }}>
                              <button
                                type="button"
                                className="pc-btn pc-btn-primary"
                                onClick={handleDownloadResult}
                                disabled={downloading}
                              >
                                {downloading ? 'Downloading…' : `Download ${downloadFormat.toUpperCase()}`}
                              </button>
                              <button
                                type="button"
                                className="pc-btn pc-btn-secondary"
                                onClick={handleResetConverter}
                              >
                                Convert Another
                              </button>
                              <Link to="/dashboard" className="pc-btn pc-btn-secondary">
                                View in Dashboard
                              </Link>
                            </div>
                          </>
                        )
                      )}

                      {outOfCredits && (
                        <div className="pc-ai-alert error">
                          You&apos;re out of credits.{' '}
                          <a href="#pricing" style={{ color: 'inherit', textDecoration: 'underline' }}>
                            Choose a credit plan below
                          </a>{' '}
                          or visit your Dashboard to top up.
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="pc-compare-shell">
                    <CompareSlider
                      beforeImg={HERO_DEFAULT_BEFORE}
                      afterImg={HERO_DEFAULT_VECTOR}
                      alt="NYC Lower Manhattan Shopfronts"
                      aspectRatio="4 / 3"
                    />
                  </div>
                )}

                <h2 className="pc-hero-sub-lead">
                  Create editable, scalable <strong>DXF, DWG, SVG &amp; PDF</strong>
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
          </div>
        </section>

        {/* 2. Compatible Software Logos */}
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

        {/* 3. Alternating Showcases */}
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
                        onClick={() => handlePickSample({ id: row.id, sampleKey: 'building', src: row.beforeImg })}
                      >
                        <span>{row.ctaLabel}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Testimonials */}
        <section className="pc-section pc-testimonials-section">
          <svg
            viewBox="0 0 1440 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="pc-testimonials-wave"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 60C180 40 450 80 680 45C950 20 1150 70 1440 50V580H0Z" fill="#f9f8f6" />
          </svg>

          <div className="pc-container">
            <div className="pc-section-header">
              <h2 className="pc-section-title pc-title-lg">They love us. You will too.</h2>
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

        {/* 5. Free Vector Gallery */}
        <section id="gallery" className="pc-section pc-gallery-section">
          <div className="pc-container">
            <div className="pc-gallery-header">
              <h2 className="pc-section-title pc-title-lg">Vector examples. Built to cut.</h2>
              <p className="pc-section-subtitle">
                Hover to preview the original photo or click any example to test it in the PhotoCAD converter.
              </p>
            </div>

            <div className="pc-gallery-grid">
              {GALLERY_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pc-gallery-card"
                  onClick={() => handlePickSample({ id: item.id, sampleKey: 'car', src: item.photoImg })}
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
                <Link to="/dashboard" className="pc-gallery-cta-card">
                  <h3>Welcome, {user.name.split(' ')[0]}</h3>
                  <p>You have {user.credits ?? 0} credits ready</p>
                  <span>
                    Open Dashboard <span aria-hidden="true">→</span>
                  </span>
                </Link>
              ) : (
                <Link
                  to="/register"
                  state={{ from: '/photo-cad' }}
                  className="pc-gallery-cta-card"
                >
                  <h3>Sign up free</h3>
                  <p>{pcConfig.default_signup_credits > 0 ? `Get ${pcConfig.default_signup_credits} free credits on signup` : 'Save & manage your CAD conversions'}</p>
                  <span>
                    Create account <span aria-hidden="true">→</span>
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 6. Dynamic Credit Plans from Backend DB */}
        <section id="pricing" className="pc-section pc-section-alt">
          <div className="pc-container">
            <div className="pc-section-header">
              <span className="pc-eyebrow">Simple, Flexible Credit Plans</span>
              <h2 className="pc-section-title pc-title-lg">Simple, transparent pricing.</h2>
              <p className="pc-section-subtitle">
                1 credit = 1 AI CAD conversion. <strong>Failed jobs refund automatically</strong> — and all drawings stay saved in your Dashboard.
              </p>
            </div>

            <div className="pc-pricing-grid">
              {plans.map((plan) => {
                const sym = plan.currency === 'INR' ? '₹' : `${plan.currency} `;
                return (
                  <article
                    key={plan.id}
                    className={`pc-price-card ${plan.is_popular ? 'recommended' : ''}`}
                  >
                    {plan.is_popular && <span className="pc-plan-badge">Recommended</span>}

                    <div className="pc-price-card-head">
                      <div>
                        <h3 className="pc-plan-name">{plan.name}</h3>
                        <p className="pc-plan-tagline">{plan.tagline}</p>
                      </div>
                    </div>

                    <p className="pc-plan-credits">
                      {plan.credits} credits{' '}
                      <span>
                        {plan.billing_cycle === 'one_time'
                          ? '· Never expires'
                          : `/ ${plan.billing_cycle === 'yearly' ? 'year' : 'month'}`}
                      </span>
                    </p>

                    <div className="pc-price-row">
                      <span className="pc-price-amount">{formatInr(plan.price, sym)}</span>
                    </div>
                    <p className="pc-plan-billed-note">
                      {formatPerImage(plan.price, plan.credits, sym)}
                    </p>

                    {user ? (
                      <button
                        type="button"
                        className="pc-btn pc-btn-primary pc-price-cta"
                        disabled={purchasingPlanId === plan.id}
                        onClick={() => handlePurchasePlan(plan)}
                      >
                        {purchasingPlanId === plan.id ? 'Activating…' : `Get ${plan.credits} Credits`}
                      </button>
                    ) : (
                      <Link
                        to="/register"
                        state={{ from: '/photo-cad' }}
                        className="pc-btn pc-btn-primary pc-price-cta"
                      >
                        Sign up to Get Plan
                      </Link>
                    )}

                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                      <ul className="pc-plan-features">
                        {plan.features.map((feat, i) => (
                          <li key={i} className="pc-plan-feature-item">
                            <span className="pc-plan-feature-check" aria-hidden="true">✓</span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="pc-try-free-card">
              <div>
                <h3 className="pc-try-free-title">
                  {pcConfig.default_signup_credits > 0 ? (
                    <><strong>Start with {pcConfig.default_signup_credits} free credits</strong> — no card required</>
                  ) : (
                    <><strong>Ready for precision CAD vectors?</strong> — create your account</>
                  )}
                </h3>
                <p className="pc-try-free-sub">
                  All your converted DXF, DWG, SVG, PDF &amp; Geometry files stay saved in your Dashboard.
                </p>
              </div>
              {user ? (
                <Link to="/dashboard" className="pc-btn pc-btn-gold">
                  Open Dashboard
                </Link>
              ) : (
                <Link to="/register" state={{ from: '/photo-cad' }} className="pc-btn pc-btn-gold">
                  Create free account
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 7. Try before you buy */}
        <section className="pc-section pc-sample-buy-section">
          <div className="pc-container">
            <div className="pc-sample-buy-grid">
              <div className="pc-sample-buy-copy">
                <h2 className="pc-section-title pc-title-lg">Try before you buy</h2>
                <p className="pc-section-subtitle pc-left-sub">
                  Download this {SITE_CONFIG.brandName} sample drawing and open in your CAD software to inspect the linework.
                </p>

                <div className="pc-sample-format-btns">
                  {['DXF', 'DWG', 'SVG', 'PDF'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className="pc-btn pc-btn-primary pc-sample-dl-pill"
                      onClick={() => handleSampleFormatDownload(fmt)}
                    >
                      <span>↓ {fmt}</span>
                    </button>
                  ))}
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

        {/* 8. FAQ */}
        <section id="faq" className="pc-section pc-faq-bottom-section">
          <div className="pc-container">
            <div className="pc-faq-wrap">
              <h2 className="pc-section-title pc-title-lg pc-center">Frequently asked questions</h2>
              <div className="pc-faq-list">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className={`pc-faq-item ${isOpen ? 'open' : ''}`}>
                      <h3 className="pc-faq-heading">
                        <button
                          type="button"
                          className="pc-faq-trigger"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        >
                          <span>{item.q}</span>
                          <span className="pc-faq-chevron" aria-hidden="true">▾</span>
                        </button>
                      </h3>
                      {isOpen && (
                        <div className="pc-faq-panel">
                          <p>{item.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PhotoCAD;
