const CATEGORY_BANNER_MAP = {
  technical: '/images/banners/technical.svg',
  cultural: '/images/banners/cultural.svg',
  workshops: '/images/banners/workshops.svg',
  workshop: '/images/banners/workshops.svg',
  competitions: '/images/banners/competitions.svg',
  competition: '/images/banners/competitions.svg'
};

export function getFallbackBannerUrl(category) {
  const key = String(category || '').toLowerCase().trim();
  return CATEGORY_BANNER_MAP[key] || '/images/banners/default.svg';
}

export function resolveBannerUrl(banner, category) {
  const value = String(banner || '').trim();
  if (!value) return getFallbackBannerUrl(category);
  if (value.startsWith('data:image/') || value.startsWith('/')) {
    return value;
  }
  if (/^https?:\/\//i.test(value)) {
    const cat = String(category || 'default').toLowerCase().trim() || 'default';
    return `/api/media/banner?url=${encodeURIComponent(value)}&category=${encodeURIComponent(cat)}`;
  }
  return getFallbackBannerUrl(category);
}
