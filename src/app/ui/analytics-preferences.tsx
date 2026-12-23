'use client';

import { GoogleTagManager } from '@next/third-parties/google';
import { useEffect, useSyncExternalStore } from 'react';
import { analyticsAllowed, measure, preferenceKey } from '../lib/analytics';

function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener('analytics-change', notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener('analytics-change', notify);
  };
}

export default function AnalyticsPreferences() {
  const enabled = useSyncExternalStore(
    subscribe,
    analyticsAllowed,
    () => false
  );
  useEffect(() => {
    if (!enabled) return;
    function onClick(event: MouseEvent) {
      const link =
        event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.origin !== location.origin) return;
      const url = new URL(link.href);
      if (
        url.pathname === '/me/product/add' ||
        url.searchParams.get('next') === '/me/product/add'
      )
        measure('seller_start');
    }
    function revoke(event: StorageEvent) {
      if (
        (event.key === preferenceKey || event.key === null) &&
        !analyticsAllowed()
      )
        location.reload();
    }
    document.addEventListener('click', onClick, true);
    window.addEventListener('storage', revoke);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('storage', revoke);
    };
  }, [enabled]);

  return (
    <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          checked={enabled}
          onChange={() => {
            try {
              localStorage.setItem(preferenceKey, enabled ? 'no' : 'yes');
              if (enabled) location.reload();
              else window.dispatchEvent(new Event('analytics-change'));
            } catch {
              window.alert('Tu navegador no pudo guardar esta preferencia.');
            }
          }}
        />
        Permitir estadísticas de uso con Google Tag Manager (opcional)
      </label>
      {enabled && process.env.NODE_ENV === 'production' && (
        <GoogleTagManager gtmId="GTM-P8TK9FBN" />
      )}
    </div>
  );
}
