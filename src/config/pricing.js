// FINAL DISPLAY PRICES ONLY (INR ₹, matching PhotoCAD.ai real India pricing).
// Edit any price here — per-drawing rates and yearly totals update automatically.

export const PRICING_CONFIG = {
  currencySymbol: '₹',
  freeTrialCredits: 3,
  yearlyBadgeText: '2 months free',

  // Card 1: Pay as you go (dropdown options inside card)
  payAsYouGo: [
    { credits: 3, price: 349 },
    { credits: 10, price: 999 },
    { credits: 25, price: 2299 },
    { credits: 50, price: 4299 },
  ],

  // Card 2 & Card 3: Monthly / Yearly Subscriptions
  plans: {
    hobby: {
      name: 'Hobby',
      tagline: 'For regular projects',
      creditsPerMonth: 15,
      monthlyPrice: 999,
      yearlyMonthlyPrice: 825,
      yearlyTotalPrice: 9900,
      ctaLabel: 'Subscribe',
      recommended: false,
      features: [
        'Under ₹70 per drawing',
        'You own every drawing you create',
        'DXF, DWG, SVG and PDF export',
        'Unlimited access to 200+ CAD files',
        'Redownload your drawings any time',
      ],
    },
    pro: {
      name: 'Pro',
      tagline: "For drawings you'll issue",
      creditsPerMonth: 50,
      monthlyPrice: 3199,
      yearlyMonthlyPrice: 2600,
      yearlyTotalPrice: 31200,
      ctaLabel: 'Subscribe',
      recommended: true,
      featuresPrefix: 'Everything in Hobby, plus:',
      features: [
        'Size: set real-world scale and geolocation (GeoTIFF/world file)',
        'Edit: set line weight & style, trim and delete lines',
        'Layout: place and scale drawing on standard (ISO/ARCH/ANSI) sheets',
      ],
    },
  },

  // Bottom "Other ways to use" cards
  otherPlans: {
    apiFreeCredits: 5,
    apiPerImageFrom: 55,
    apiPackStartFrom: 2325,
    stealthPriceFrom: 4999,
    stealthMonthlyCredits: 120,
    stealthMonthlyPrice: 16999,
  },
};

export function formatInr(amount, symbol = PRICING_CONFIG.currencySymbol) {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    const formatted = Number.isInteger(amount)
      ? amount.toLocaleString('en-IN')
      : amount.toFixed(2);
    return `${symbol}${formatted}`;
  }
  return `${symbol}${amount}`;
}

export function formatPerImage(price, credits, symbol = PRICING_CONFIG.currencySymbol) {
  if (typeof price === 'number' && Number.isFinite(price) && credits > 0) {
    return `${symbol}${(price / credits).toFixed(2)} per drawing`;
  }
  return '';
}
