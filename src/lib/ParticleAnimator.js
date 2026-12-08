// Photo -> particles -> vector line-art animation (Canvas 2D, no dependencies).

const TAU = Math.PI * 2;
const AREA = 480000;
const STEP = 3;
const CELL = 16;
const TURB = 38;
const DARK_THRESHOLD = 128;
const BEIGE = [184, 172, 156];

const T_INTACT = 0.6;
const T_DISS_END = 2.5;
const T_NOISE_END = 5.5;
const T_CONV_END = 7.5;
const T_END = 8.0;

const STATUS = [
  'Analyzing image...',
  'Designing the drawing...',
  'Tracing outlines...',
  'Finishing touches...',
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

function createNoise2D() {
  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  const perm = new Uint8Array(512);
  const perm8 = new Uint8Array(512);
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255];
    perm8[i] = perm[i] & 7;
  }
  const gx = [1, -1, 1, -1, 1, -1, 0, 0];
  const gy = [1, 1, -1, -1, 0, 0, 1, -1];

  return (xin, yin) => {
    let n0 = 0;
    let n1 = 0;
    let n2 = 0;
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const x0 = xin - (i - t);
    const y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;

    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 >= 0) {
      const g = perm8[ii + perm[jj]];
      t0 *= t0;
      n0 = t0 * t0 * (gx[g] * x0 + gy[g] * y0);
    }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 >= 0) {
      const g = perm8[ii + i1 + perm[jj + j1]];
      t1 *= t1;
      n1 = t1 * t1 * (gx[g] * x1 + gy[g] * y1);
    }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 >= 0) {
      const g = perm8[ii + 1 + perm[jj + 1]];
      t2 *= t2;
      n2 = t2 * t2 * (gx[g] * x2 + gy[g] * y2);
    }
    return 70 * (n0 + n1 + n2);
  };
}

export class ParticleAnimator {
  constructor(canvas, { onStatus, onDone } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStatus = onStatus;
    this.onDone = onDone;
    this.noise = createNoise2D();

    this.src = null;
    this.target = null;
    this.targetReady = false;
    this.n = 0;
    this.W = 0;
    this.H = 0;
    this.bw = 0;
    this.bh = 0;
    this.s = 1;

    this.tl = 0;
    this.rt = 0;
    this.running = false;
    this.raf = 0;
    this.lastStatus = null;

    this.ro = new ResizeObserver(() => {
      if (this._resizeBuffer()) this._render();
    });
    this.ro.observe(canvas);
  }

  setSource(img) {
    this._stop();
    const ar = (img.naturalWidth || 4) / (img.naturalHeight || 3);
    this.W = Math.round(Math.sqrt(AREA * ar));
    this.H = Math.round(this.W / ar);
    this.canvas.style.aspectRatio = `${this.W} / ${this.H}`;

    const off = document.createElement('canvas');
    off.width = this.W;
    off.height = this.H;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.fillStyle = '#fff';
    octx.fillRect(0, 0, this.W, this.H);
    octx.drawImage(img, 0, 0, this.W, this.H);
    const data = octx.getImageData(0, 0, this.W, this.H).data;

    this._buildParticles(data);
    this.src = img;
    this.bw = 0;
    this._resizeBuffer();
    this.reset();
  }

  _buildParticles(data) {
    const { W, H } = this;
    const cols = Math.floor(W / STEP);
    const rows = Math.floor(H / STEP);
    const ox = (W - cols * STEP) / 2;
    const oy = (H - rows * STEP) / 2;
    const n = cols * rows;
    this.n = n;

    const F = () => new Float32Array(n);
    this.hx = F();
    this.hy = F();
    this.ex = F();
    this.ey = F();
    this.sx = F();
    this.sy = F();
    this.tx = F();
    this.ty = F();
    this.delay = F();
    this.cd = F();
    this.grain = F();
    this.col = new Uint8Array(n * 3);
    this.hasT = new Uint8Array(n);
    this.cell = new Uint32Array(n);

    this.fieldW = Math.ceil(W / CELL) + 1;
    this.fieldH = Math.ceil(H / CELL) + 1;
    this.fieldX = new Float32Array(this.fieldW * this.fieldH);
    this.fieldY = new Float32Array(this.fieldW * this.fieldH);

    const cx = W / 2;
    const cy = H / 2;
    const halfMin = Math.min(W, H) / 2;
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const x = ox + (c + 0.5) * STEP;
        const y = oy + (r + 0.5) * STEP;
        this.hx[i] = x;
        this.hy[i] = y;

        const di = ((y | 0) * W + (x | 0)) * 4;
        this.col[i * 3] = data[di];
        this.col[i * 3 + 1] = data[di + 1];
        this.col[i * 3 + 2] = data[di + 2];

        const edge = clamp01(Math.min(x, W - x, y, H - y) / halfMin);
        this.delay[i] = 0.6 * edge + 0.4 * Math.random();

        let rx = x - cx;
        let ry = y - cy;
        const rl = Math.hypot(rx, ry) || 1;
        rx /= rl;
        ry /= rl;
        const ang = Math.random() * TAU;
        const vx = rx * 0.6 + Math.cos(ang) * 0.8;
        const vy = ry * 0.6 + Math.sin(ang) * 0.8;
        const dist = 25 + Math.random() * 80;
        this.ex[i] = x + vx * dist;
        this.ey[i] = y + vy * dist;

        this.sx[i] = Math.random() * W;
        this.sy[i] = Math.random() * H;
        this.cd[i] = Math.random();
        this.grain[i] = (Math.random() - 0.5) * 70;
        this.cell[i] =
          Math.min(this.fieldH - 1, (y / CELL) | 0) * this.fieldW +
          Math.min(this.fieldW - 1, (x / CELL) | 0);
      }
    }
  }

  setTarget(img) {
    if (!this.n) return;
    const { W, H, n } = this;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff';
    cx.fillRect(0, 0, W, H);

    const iw = img.naturalWidth || W;
    const ih = img.naturalHeight || H;
    const k = Math.min(W / iw, H / ih);
    const dw = iw * k;
    const dh = ih * k;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;
    cx.drawImage(img, dx, dy, dw, dh);
    const d = cx.getImageData(0, 0, W, H).data;

    let count = 0;
    for (let p = 0; p < W * H; p++) {
      const o = p * 4;
      if (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2] < DARK_THRESHOLD) count++;
    }
    const dark = new Int32Array(count);
    for (let p = 0, q = 0; p < W * H; p++) {
      const o = p * 4;
      if (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2] < DARK_THRESHOLD) dark[q++] = p;
    }
    for (let i = count - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const t = dark[i];
      dark[i] = dark[j];
      dark[j] = t;
    }

    this.hasT.fill(0);
    const use = Math.min(count, n);
    for (let i = 0; i < use; i++) {
      const p = dark[i];
      this.tx[i] = (p % W) + 0.5;
      this.ty[i] = ((p / W) | 0) + 0.5;
      this.hasT[i] = 1;
    }

    this.target = { img, dx, dy, dw, dh };
    this.targetReady = true;
  }

  _resizeBuffer() {
    if (!this.W) return false;
    const cssW = this.canvas.clientWidth;
    if (!cssW) return false;
    const dpr = window.devicePixelRatio || 1;
    const bw = Math.round(cssW * dpr);
    const bh = Math.round((bw * this.H) / this.W);
    if (bw === this.bw && bh === this.bh) return false;
    this.bw = bw;
    this.bh = bh;
    this.canvas.width = bw;
    this.canvas.height = bh;
    this.s = bw / this.W;
    this.imgData = this.ctx.createImageData(bw, bh);
    this.buf32 = new Uint32Array(this.imgData.data.buffer);
    return true;
  }

  start() {
    if (!this.src) return;
    this._stop();
    this.tl = 0;
    this.rt = 0;
    this.last = performance.now();
    this.running = true;
    this.raf = requestAnimationFrame(this._tick);
  }

  reset() {
    this._stop();
    this.tl = 0;
    this.rt = 0;
    this.target = null;
    this.targetReady = false;
    if (this.hasT) this.hasT.fill(0);
    this._emitStatus('');
    this._render();
  }

  destroy() {
    this._stop();
    this.ro.disconnect();
  }

  _stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  _emitStatus(text) {
    if (text !== this.lastStatus) {
      this.lastStatus = text;
      if (this.onStatus) this.onStatus(text);
    }
  }

  _statusText() {
    const tl = this.tl;
    if (tl < T_DISS_END) return STATUS[0];
    if (tl >= T_NOISE_END && !this.targetReady) {
      return Math.floor(this.rt / 3) % 2 === 0 ? STATUS[1] : STATUS[2];
    }
    if (tl < T_NOISE_END) return STATUS[1];
    if (tl < T_CONV_END) return STATUS[2];
    return STATUS[3];
  }

  _tick = (now) => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.rt += dt;

    let next = this.tl + dt;
    if (!this.targetReady) next = Math.min(next, T_NOISE_END);
    this.tl = Math.min(next, T_END);

    this._render();
    this._emitStatus(this._statusText());

    if (this.tl >= T_END) {
      this.running = false;
      this._emitStatus('Done');
      if (this.onDone) this.onDone();
      return;
    }
    this.raf = requestAnimationFrame(this._tick);
  };

  _updateField(tl) {
    const t = tl * 0.7;
    const { fieldW, fieldH, fieldX, fieldY, noise } = this;
    for (let gy = 0; gy < fieldH; gy++) {
      for (let gx = 0; gx < fieldW; gx++) {
        const k = gy * fieldW + gx;
        fieldX[k] = noise(gx * 0.22 + t, gy * 0.22);
        fieldY[k] = noise(gx * 0.22 + 31.7, gy * 0.22 + t);
      }
    }
  }

  _render() {
    const { ctx, bw, bh } = this;
    if (!this.src || !bw) return;
    const tl = this.tl;

    if (tl < 0.55) {
      ctx.globalAlpha = 1;
      ctx.drawImage(this.src, 0, 0, bw, bh);
      return;
    }

    const { W, H, n, s, buf32 } = this;
    const { hx, hy, ex, ey, sx, sy, tx, ty, delay, cd, grain, col, hasT, cell, fieldX, fieldY } = this;

    buf32.fill(0xffffffff);

    const td = (tl - T_INTACT) / (T_DISS_END - T_INTACT);
    const sizeL = STEP + (1.8 - STEP) * ease(clamp01((tl - T_INTACT) / 0.5));
    const sz = Math.max(1, Math.round(sizeL * s));
    const nr = ease(clamp01((tl - T_DISS_END) / 0.8));
    const kBeige = ease(clamp01((tl - T_DISS_END) / (T_NOISE_END - T_DISS_END))) * 0.75;
    const converging = tl > T_NOISE_END;
    const cT = clamp01((tl - T_NOISE_END) / (T_CONV_END - T_NOISE_END));
    const reseed = tl > T_DISS_END && tl <= T_NOISE_END;

    if (tl < T_DISS_END) this._updateField(tl);

    for (let i = 0; i < n; i++) {
      const hxi = hx[i];
      const hyi = hy[i];
      let x = hxi;
      let y = hyi;
      let r = col[i * 3];
      let g = col[i * 3 + 1];
      let b = col[i * 3 + 2];
      let fade = 0;

      if (td > 0) {
        const p = ease(clamp01((td - delay[i] * 0.55) / 0.45));
        if (p > 0) {
          const t = Math.sin(Math.PI * p) * TURB;
          const c = cell[i];
          x = hxi + (ex[i] - hxi) * p + fieldX[c] * t;
          y = hyi + (ey[i] - hyi) * p + fieldY[c] * t;
        }
      }

      if (nr > 0) {
        if (reseed && Math.random() < 0.08) {
          sx[i] = Math.random() * W;
          sy[i] = Math.random() * H;
        }
        const tgt = hasT[i] === 1;
        let pc = 0;
        if (converging) pc = ease(clamp01((cT - cd[i] * 0.4) / 0.6));
        const jm = 5 * (tgt ? 1 - pc : 1);
        const nx = x + (sx[i] + (Math.random() - 0.5) * 2 * jm - x) * nr;
        const ny = y + (sy[i] + (Math.random() - 0.5) * 2 * jm - y) * nr;

        const gr = grain[i] * kBeige;
        r = BEIGE[0] + (r - BEIGE[0]) * (1 - kBeige) + gr;
        g = BEIGE[1] + (g - BEIGE[1]) * (1 - kBeige) + gr;
        b = BEIGE[2] + (b - BEIGE[2]) * (1 - kBeige) + gr;

        if (converging) {
          if (tgt) {
            x = nx + (tx[i] - nx) * pc;
            y = ny + (ty[i] - ny) * pc;
            const inv = 1 - pc;
            r *= inv;
            g *= inv;
            b *= inv;
          } else {
            x = nx;
            y = ny;
            fade = pc;
          }
        } else {
          x = nx;
          y = ny;
        }
      }

      if (fade > 0) {
        r += (255 - r) * fade;
        g += (255 - g) * fade;
        b += (255 - b) * fade;
      }
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      b = b < 0 ? 0 : b > 255 ? 255 : b;
      const pix = (255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);

      const px = Math.floor(x * s);
      const py = Math.floor(y * s);
      const x0 = px < 0 ? 0 : px;
      const x1 = px + sz > bw ? bw : px + sz;
      if (x0 >= x1) continue;
      const y0 = py < 0 ? 0 : py;
      const y1 = py + sz > bh ? bh : py + sz;
      for (let yy = y0; yy < y1; yy++) {
        let o = yy * bw + x0;
        for (let xx = x0; xx < x1; xx++) buf32[o++] = pix;
      }
    }

    ctx.globalAlpha = 1;
    ctx.putImageData(this.imgData, 0, 0);

    const ia = 1 - clamp01((tl - 0.55) / 0.3);
    if (ia > 0) {
      ctx.globalAlpha = ia;
      ctx.drawImage(this.src, 0, 0, bw, bh);
      ctx.globalAlpha = 1;
    }

    if (tl > T_CONV_END && this.target) {
      const a = ease(clamp01((tl - T_CONV_END) / (T_END - T_CONV_END)));
      const t = this.target;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, bw, bh);
      ctx.drawImage(t.img, t.dx * s, t.dy * s, t.dw * s, t.dh * s);
      ctx.globalAlpha = 1;
    }
  }
}
