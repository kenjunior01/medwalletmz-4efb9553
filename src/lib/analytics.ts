declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialized = false;

export function initGoogleAnalytics(): void {
  if (initialized || typeof window === 'undefined') return;
  const measurementId = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY'] as string | undefined;
  if (!measurementId) return;

  initialized = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params -- gtag.js requires the Arguments object
    window.dataLayer?.push(arguments);
  }
  window.gtag = gtag;
  gtag('set', 'developer_id.dZjgwMW', true);
  gtag('js', new Date());
  gtag('config', measurementId);
}

export function trackGaEvent(eventName: string, params?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', eventName, params ?? {});
}