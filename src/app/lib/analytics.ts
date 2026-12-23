export const preferenceKey = 'circular.analytics.v1';
const events = [
  'catalog_view',
  'search_submit',
  'filter_apply',
  'filter_result',
  'search_zero_results',
  'search_recovery',
  'product_view',
  'offer_click',
  'whatsapp_redirect',
  'seller_start',
] as const;
type EventName = (typeof events)[number];

export function analyticsAllowed() {
  try {
    return window.localStorage.getItem(preferenceKey) === 'yes';
  } catch {
    return false;
  }
}

export function measure(event: EventName) {
  if (!analyticsAllowed() || !events.includes(event)) return;
  const target = window as Window & { dataLayer?: object[] };
  (target.dataLayer ??= []).push({
    event,
    viewport: window.matchMedia('(max-width: 767px)').matches
      ? 'mobile'
      : 'desktop',
  });
}

let recovering = false;
export function recordResults(empty: boolean) {
  if (!analyticsAllowed()) {
    recovering = false;
    return;
  }
  if (empty) measure('search_zero_results');
  else if (recovering) measure('search_recovery');
  recovering = empty;
}
