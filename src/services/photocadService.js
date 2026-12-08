import axiosInstance from '../api/axiosInstance';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const PHOTOCAD_FORMATS = [
  { key: 'svg', label: 'SVG', ext: 'svg' },
  { key: 'dxf', label: 'DXF', ext: 'dxf' },
  { key: 'dwg', label: 'DWG', ext: 'dwg' },
  { key: 'pdf', label: 'PDF', ext: 'pdf' },
  { key: 'geometry', label: 'JSON', ext: 'json' },
];

export const photocadService = {
  /**
   * Public: fetch active credit plans and safe PhotoCAD config
   */
  getCreditPlans: async () => {
    return await axiosInstance.get('/get_credit_plans');
  },

  /**
   * Auth: fetch user dashboard summary, purchases, ledger, and plans
   */
  getDashboard: async () => {
    return await axiosInstance.get('/photocad_dashboard');
  },

  /**
   * Auth: purchase / activate a credit plan
   */
  purchasePlan: async (planId, paymentRef = '') => {
    return await axiosInstance.post('/photocad_purchase_plan', {
      plan_id: planId,
      payment_ref: paymentRef || undefined,
    });
  },

  /**
   * Auth: start a PhotoCAD conversion via backend multipart proxy
   */
  startConversion: async ({ file, detailed = true, removeBackground = false, page = null, sample = '' }) => {
    const formData = new FormData();
    if (file) {
      formData.append('image_file', file);
    }
    formData.append('detailed', detailed ? 'true' : 'false');
    formData.append('remove_background', removeBackground ? 'true' : 'false');
    if (page) {
      formData.append('page', String(page));
    }
    if (sample) {
      formData.append('sample', sample);
    }

    return await axiosInstance.post('/photocad_convert', formData, {
      timeout: 60000,
    });
  },

  /**
   * Auth: single status check
   */
  getStatus: async (conversionId) => {
    return await axiosInstance.get('/photocad_status', {
      params: { conversion_id: conversionId },
    });
  },

  /**
   * Auth: poll conversion status until complete or failed
   */
  waitForConversion: async (conversionId, { signal, intervalMs = 4000, timeoutMs = 4 * 60 * 1000, onTick } = {}) => {
    const started = Date.now();

    while (true) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (Date.now() - started > timeoutMs) {
        throw new Error('Conversion timed out while waiting. Please check your Dashboard history in a moment.');
      }

      const res = await axiosInstance.get('/photocad_status', {
        params: { conversion_id: conversionId },
        signal,
      });

      if (res && res.status && res.data?.conversion) {
        const conv = res.data.conversion;
        if (onTick) onTick(res.data);
        if (conv.status !== 'processing') {
          return res.data;
        }
      }

      await sleep(intervalMs);
    }
  },

  /**
   * Auth: paginated conversion history
   */
  getHistory: async (params = {}) => {
    return await axiosInstance.get('/photocad_history', { params });
  },

  /**
   * Auth: download conversion output file as Blob (using Bearer token)
   */
  downloadFile: async (conversionId, format, options = {}) => {
    const params = {
      conversion_id: conversionId,
      format,
    };
    Object.entries(options).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params[k] = v;
      }
    });

    const blob = await axiosInstance.get('/photocad_download', {
      params,
      responseType: 'blob',
      timeout: 60000,
    });
    return blob;
  },

  /**
   * Auth: delete a conversion from history
   */
  deleteConversion: async (conversionId) => {
    return await axiosInstance.post('/photocad_delete', {
      conversion_id: conversionId,
    });
  },

  saveBlob: (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  },

  slugify: (text) => {
    return (
      String(text || 'drawing')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'drawing'
    );
  },
};

export default photocadService;
